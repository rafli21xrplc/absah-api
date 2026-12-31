import { schema } from '@absah/db';
import { and, eq, inArray } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSchoolWithAdmin } from '../src/modules/platform';
import { issueInvitation } from '../src/modules/platform/infrastructure/invitation-repo';
import { setInitialPassword } from '../src/modules/platform/infrastructure/users';
import { getDb, withTenant } from '../src/shared/db';
import { buildTestApp, enableTotp, signIn, TEST_ORIGIN, testPhone, type Agent } from './harness';

const t = buildTestApp();
const invitedEmails: string[] = [];
const invitedPhones: string[] = [];
const extraSchools: string[] = [];

afterAll(async () => {
  const { db } = getDb();
  if (extraSchools.length) await db.delete(schema.schools).where(inArray(schema.schools.id, extraSchools));
  if (invitedEmails.length) await db.delete(schema.user).where(inArray(schema.user.email, invitedEmails));
  if (invitedPhones.length) await db.delete(schema.user).where(inArray(schema.user.phoneNumber, invitedPhones));
  await t.cleanup();
});

let school: string;
let admin: Agent;
let guru: Agent;

beforeAll(async () => {
  school = await t.school('smp', 'SMP Undangan');
  const a = await t.staff('Admin Undangan');
  await t.member(school, a.id, 'admin');
  admin = t.agent();
  await signIn(admin, a.email).expect(200);
  await enableTotp(admin);
  const g = await t.staff('Guru Undangan');
  await t.member(school, g.id, 'guru');
  guru = t.agent();
  await signIn(guru, g.email).expect(200);
});

const newEmail = () => {
  const email = `undangan-${uuidv7()}@test.local`;
  invitedEmails.push(email);
  return email;
};
const newPhone = () => {
  const phone = testPhone();
  invitedPhones.push(phone);
  return phone;
};
const invite = (body: object, agent = admin, idem = `inv-${uuidv7()}`) =>
  agent.post('/api/v1/school/invitations').set('X-School-Id', school).set('Idempotency-Key', idem).send(body);
const tokenOf = (res: { body: unknown }) => (res.body as { inviteUrl: string }).inviteUrl.split('#')[1] ?? '';
const preview = (token: string) => t.agent().post('/api/v1/invitations/preview').send({ token });
const accept = (body: object) => t.agent().post('/api/v1/invitations/accept').send(body);
const membership = (id: string) =>
  getDb().db.select().from(schema.memberships).where(eq(schema.memberships.id, id)).then((r) => r[0]);

describe('inviting staff by email', () => {
  it('creates an invited membership, a one-time link, an audit entry and an event', async () => {
    const email = newEmail();
    const res = await invite({ name: 'Pak Budi', email, role: 'wali_kelas' }).expect(201);
    const body = res.body as { membershipId: string; inviteUrl: string; expiresAt: string };
    expect(body.inviteUrl).toMatch(new RegExp(`^${TEST_ORIGIN}/undangan#${school}\\.[\\w-]{43}$`));
    expect(new Date(body.expiresAt).getTime()).toBeGreaterThan(Date.now() + 6 * 24 * 3600 * 1000);
    expect(await membership(body.membershipId)).toMatchObject({ status: 'invited', role: 'wali_kelas' });

    const { db } = getDb();
    const stored = await db.select().from(schema.invitations).where(eq(schema.invitations.membershipId, body.membershipId));
    expect(stored).toHaveLength(1);
    expect(stored[0]?.tokenHash).not.toContain(tokenOf(res).split('.')[1]); // only an HMAC is stored
    const [log] = await db
      .select()
      .from(schema.auditLogs)
      .where(and(eq(schema.auditLogs.schoolId, school), eq(schema.auditLogs.entityId, body.membershipId)));
    expect(log).toMatchObject({ action: 'membership.invited', after: { role: 'wali_kelas', channel: 'email' } });
    expect(JSON.stringify(log)).not.toContain(email);
    const events = await db.select().from(schema.outboxEvents).where(eq(schema.outboxEvents.schoolId, school));
    expect(events.some((e) => e.type === 'membership.invited')).toBe(true);
  });

  it('lets the invitee choose a password, then log in to the school', async () => {
    const email = newEmail();
    const res = await invite({ name: 'Bu Sari', email, role: 'guru' }).expect(201);
    const token = tokenOf(res);
    await signIn(t.agent(), email, 'kata-sandi-baru-123').expect(401); // no password yet

    expect((await preview(token).expect(200)).body).toEqual({
      schoolName: 'SMP Undangan',
      role: 'guru',
      name: 'Bu Sari',
      loginMethod: 'password',
      needsPassword: true,
    });
    const missing = await accept({ token }).expect(400);
    expect(missing.body).toMatchObject({ details: [{ path: 'password' }] });
    await accept({ token, password: 'pendek' }).expect(400);
    expect((await accept({ token, password: 'kata-sandi-baru-123' }).expect(200)).body).toEqual({
      schoolId: school,
      schoolName: 'SMP Undangan',
      loginMethod: 'password',
    });

    await accept({ token, password: 'kata-sandi-baru-123' }).expect(404); // single use
    await preview(token).expect(404);
    const invitee = t.agent();
    await signIn(invitee, email, 'kata-sandi-baru-123').expect(200);
    const ctx = await invitee.get('/api/v1/me/context').set('X-School-Id', school).expect(200);
    expect(ctx.body).toMatchObject({ active: { roles: ['guru'] } });
  });

  it('reuses an existing account, which signs in first and keeps its own password', async () => {
    const other = await t.staff('Guru Dua Sekolah');
    const res = await invite({ name: 'Nama Lain', email: other.email, role: 'piket' }).expect(201);
    const token = tokenOf(res);
    expect((await preview(token).expect(200)).body).toMatchObject({ name: 'Guru Dua Sekolah', needsPassword: false });
    const agent = t.agent();
    await signIn(agent, other.email).expect(200);
    await agent.post('/api/v1/invitations/accept').send({ token }).expect(200);
    await agent.get('/api/v1/me/context').set('X-School-Id', school).expect(200);
  });

  it('re-issuing a pending invitation invalidates the old link', async () => {
    const email = newEmail();
    const first = await invite({ name: 'Pak Dedi', email, role: 'guru' }).expect(201);
    const second = await invite({ name: 'Pak Dedi', email, role: 'guru' }).expect(201);
    expect((second.body as { membershipId: string }).membershipId).toBe((first.body as { membershipId: string }).membershipId);
    await preview(tokenOf(first)).expect(404);
    await preview(tokenOf(second)).expect(200);
  });

  it('refuses members who are already active or suspended in that role', async () => {
    const u = await t.staff('Sudah Anggota');
    await t.member(school, u.id, 'guru');
    await invite({ name: 'Xy', email: u.email, role: 'guru' }).expect(409);
    await t.member(school, u.id, 'piket', 'suspended');
    await invite({ name: 'Xy', email: u.email, role: 'piket' }).expect(409);
    await invite({ name: 'Xy', email: u.email, role: 'wakasek' }).expect(201); // other role is fine
  });
});

describe('inviting staff by WhatsApp', () => {
  it('accepts without a password, then logs in with an OTP', async () => {
    const phoneNumber = newPhone();
    const res = await invite({ name: 'Pak Satpam', phoneNumber, role: 'piket' }).expect(201);
    const token = tokenOf(res);
    expect((await preview(token).expect(200)).body).toMatchObject({ loginMethod: 'otp', needsPassword: false });
    await accept({ token, password: 'diabaikan-saja-123' }).expect(200);

    const agent = t.agent();
    await agent.post('/api/auth/phone-number/send-otp').send({ phoneNumber }).expect(200);
    const code = t.messageSender.lastCodeFor(phoneNumber);
    await agent.post('/api/auth/phone-number/verify').send({ phoneNumber, code }).expect(200);
    await agent.get('/api/v1/me/context').set('X-School-Id', school).expect(200);
  });
});

const mentionsEmail = expect.stringContaining('email') as unknown;

/** Admin and operator must use 2FA, which needs a password: an account that only has a number could never pass. */
describe('roles that require 2FA come with an email login', () => {
  const accountOf = async (phoneNumber: string) => (await getDb().db.select().from(schema.user).where(eq(schema.user.phoneNumber, phoneNumber)))[0];
  const rolesOf = async (userId: string) =>
    (await getDb().db.select().from(schema.memberships).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, userId)))).map((m) => `${m.role} ${m.status}`);

  /** An invitation as it could be sent before this rule. */
  async function sentEarlier(userId: string, role: 'admin' | 'operator') {
    const membershipId = await t.member(school, userId, role, 'invited');
    const sent = await withTenant({ schoolId: school, userId: null }, (tx) => issueInvitation(tx, { schoolId: school, membershipId, createdBy: null }));
    return { membershipId, token: sent.token };
  }

  it.each(['admin', 'operator'])('refuses inviting a %s by WhatsApp and creates nothing', async (role) => {
    const phoneNumber = newPhone();
    const res = await invite({ name: 'Bu Kepala', phoneNumber, role }).expect(400);
    expect(res.body).toMatchObject({ details: [{ path: 'phoneNumber', message: mentionsEmail }] });
    expect(await accountOf(phoneNumber)).toBeUndefined();
  });

  it('refuses giving the role to a staff account that only has a number', async () => {
    const phoneNumber = newPhone();
    const { id } = await t.parent(phoneNumber, 'Pak Piket');
    await t.member(school, id, 'piket');
    await invite({ name: 'Pak Piket', phoneNumber, role: 'operator' }).expect(400);
    const byPlaceholder = await invite({ name: 'Pak Piket', email: `${phoneNumber.slice(1)}@phone.absah.invalid`, role: 'admin' }).expect(400);
    expect(byPlaceholder.body).toMatchObject({ details: [{ path: 'email' }] });
    expect(await rolesOf(id)).toEqual(['piket active']);
  });

  it.each(['admin', 'operator'] as const)('does not let a %s invitation sent earlier to such an account be accepted', async (role) => {
    const { id } = await t.parent(newPhone(), 'Bu Lama');
    const { token, membershipId } = await sentEarlier(id, role);
    for (const res of [await preview(token).expect(409), await accept({ token }).expect(409)]) {
      expect(res.body).toMatchObject({ details: { reason: 'email_required' }, message: mentionsEmail });
    }
    expect(await membership(membershipId)).toMatchObject({ status: 'invited' });
  });

  it('still accepts an earlier invitation when the account signs in with email', async () => {
    const s = await t.staff('Bu Punya Email');
    const { token, membershipId } = await sentEarlier(s.id, 'operator');
    const agent = t.agent();
    await signIn(agent, s.email).expect(200);
    await agent.post('/api/v1/invitations/accept').send({ token }).expect(200);
    expect(await membership(membershipId)).toMatchObject({ status: 'active' });
  });
});

describe('validation, roles and idempotency', () => {
  it('needs exactly one of email and phone, and a staff role', async () => {
    await invite({ name: 'X Y', role: 'guru' }).expect(400);
    await invite({ name: 'X Y', email: newEmail(), phoneNumber: newPhone(), role: 'guru' }).expect(400);
    await invite({ name: 'X Y', email: newEmail(), role: 'orang_tua' }).expect(400);
    await invite({ name: 'X Y', phoneNumber: '081234567890', role: 'guru' }).expect(400);
  });

  it('is admin only', async () => {
    await invite({ name: 'X Y', email: newEmail(), role: 'guru' }, guru).expect(403);
  });

  it('does not show the link again for a retried request, and makes no second one', async () => {
    const idem = `inv-${uuidv7()}`;
    const body = { name: 'Bu Retry', email: newEmail(), role: 'guru' };
    const first = await invite(body, admin, idem).expect(201);
    const retry = await invite(body, admin, idem).expect(409);
    expect(retry.body).toMatchObject({ code: 'CONFLICT', details: { reason: 'shown_once' } });
    await preview(tokenOf(first)).expect(200);
  });

  it('answers 404 for malformed, unknown and expired tokens alike', async () => {
    await preview('x'.repeat(50)).expect(404);
    await preview(`${school}.${'A'.repeat(43)}`).expect(404);
    await preview(`${uuidv7()}.${'A'.repeat(43)}`).expect(404);
    const res = await invite({ name: 'Bu Lama', email: newEmail(), role: 'guru' }).expect(201);
    await getDb()
      .db.update(schema.invitations)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(schema.invitations.membershipId, (res.body as { membershipId: string }).membershipId));
    const expired = await accept({ token: tokenOf(res), password: 'kata-sandi-baru-123' }).expect(404);
    expect(expired.body).toMatchObject({ code: 'NOT_FOUND' });
  });
});

/** One email invited by two schools: a membership becomes active only for whoever can sign in to the account. */
describe('accepting with an account that already has a password', () => {
  const PASSWORD_ONE = 'sandi-pertama-123';
  const PASSWORD_TWO = 'sandi-kedua-12345';
  let otherSchool: string;
  let otherAdmin: Agent;

  beforeAll(async () => {
    otherSchool = await t.school('smp', 'SMP Undangan Kedua');
    const a = await t.staff('Admin Kedua');
    await t.member(otherSchool, a.id, 'admin');
    otherAdmin = t.agent();
    await signIn(otherAdmin, a.email).expect(200);
    await enableTotp(otherAdmin);
  });

  const inviteTo = async (schoolId: string, agent: Agent, email: string) => {
    const res = await agent.post('/api/v1/school/invitations').set('X-School-Id', schoolId).set('Idempotency-Key', `inv-${uuidv7()}`).send({ name: 'Bu Dua', email, role: 'guru' }).expect(201);
    return { token: tokenOf(res), membershipId: (res.body as { membershipId: string }).membershipId };
  };
  const credentials = async (email: string) =>
    getDb()
      .db.select({ id: schema.account.id })
      .from(schema.account)
      .innerJoin(schema.user, eq(schema.user.id, schema.account.userId))
      .where(and(eq(schema.user.email, email), eq(schema.account.providerId, 'credential')));

  /** The pending membership stays closed: refused without a session, and the account cannot use the school. */
  async function expectSignInFirst(pending: { token: string; membershipId: string }, email: string, schoolId: string) {
    const res = await accept({ token: pending.token }).expect(401);
    expect(res.body).toMatchObject({ code: 'UNAUTHENTICATED', message: 'Masuk dulu dengan email yang diundang, lalu buka lagi tautan undangan ini.' });
    await accept({ token: pending.token, password: PASSWORD_TWO }).expect(401);
    expect(await membership(pending.membershipId)).toMatchObject({ status: 'invited' });
    const agent = t.agent();
    await signIn(agent, email, PASSWORD_ONE).expect(200);
    await agent.get('/api/v1/me/context').set('X-School-Id', schoolId).expect(403);
  }

  it('asks to sign in when the password was chosen after both invitations', async () => {
    const email = newEmail();
    const pending = await inviteTo(school, admin, email);
    const elsewhere = await inviteTo(otherSchool, otherAdmin, email);
    await accept({ token: elsewhere.token, password: PASSWORD_ONE }).expect(200);
    await expectSignInFirst(pending, email, school);
  });

  it('asks to sign in when the password was chosen before this school invited', async () => {
    const email = newEmail();
    const elsewhere = await inviteTo(otherSchool, otherAdmin, email);
    await accept({ token: elsewhere.token, password: PASSWORD_ONE }).expect(200);
    await expectSignInFirst(await inviteTo(school, admin, email), email, school);
  });

  it('asks the same of the first admin of a new school, so the setup stays closed', async () => {
    const email = newEmail();
    const elsewhere = await inviteTo(otherSchool, otherAdmin, email);
    await accept({ token: elsewhere.token, password: PASSWORD_ONE }).expect(200);
    const created = await createSchoolWithAdmin(t.auth, { schoolName: 'SD Baru Kedua', level: 'sd', adminName: 'Bu Kepala', adminEmail: email }, TEST_ORIGIN);
    extraSchools.push(created.schoolId);
    const token = created.inviteUrl.split('#')[1] ?? '';
    await accept({ token }).expect(401);
    const agent = t.agent();
    await signIn(agent, email, PASSWORD_ONE).expect(200);
    await agent.get('/api/v1/school/setup').set('X-School-Id', created.schoolId).expect(403);
  });

  it('refuses another signed-in account and leaves the link for its owner', async () => {
    const owner = await t.staff('Pemilik Undangan');
    const pending = await inviteTo(school, admin, owner.email);
    const res = await guru.post('/api/v1/invitations/accept').send({ token: pending.token }).expect(403);
    expect(res.body).toMatchObject({ code: 'FORBIDDEN', message: 'Undangan ini untuk akun lain. Keluar, lalu masuk dengan email yang diundang.' });
    expect(await membership(pending.membershipId)).toMatchObject({ status: 'invited' });
    const agent = t.agent();
    await signIn(agent, owner.email).expect(200);
    await agent.post('/api/v1/invitations/accept').send({ token: pending.token }).expect(200);
    expect(await membership(pending.membershipId)).toMatchObject({ status: 'active' });
  });

  it('lets the invitee finish after the password was saved but the acceptance did not go through', async () => {
    const email = newEmail();
    const pending = await inviteTo(school, admin, email);
    const [row] = await getDb().db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, email));
    expect(await setInitialPassword(t.auth, row?.id ?? '', PASSWORD_ONE)).toBe(true);
    expect(await setInitialPassword(t.auth, row?.id ?? '', PASSWORD_TWO)).toBe(false);
    await accept({ token: pending.token, password: PASSWORD_ONE }).expect(401);
    const agent = t.agent();
    await signIn(agent, email, PASSWORD_ONE).expect(200);
    await agent.post('/api/v1/invitations/accept').send({ token: pending.token }).expect(200);
    expect(await membership(pending.membershipId)).toMatchObject({ status: 'active' });
  });

  it.each([
    ['two schools’ links', true],
    ['the same link twice', false],
  ])('keeps one password when %s are accepted at the same moment', async (_, twoSchools) => {
    for (let round = 0; round < 3; round += 1) {
      const email = newEmail();
      const first = await inviteTo(school, admin, email);
      const second = twoSchools ? await inviteTo(otherSchool, otherAdmin, email) : first;
      const results = await Promise.all([accept({ token: first.token, password: PASSWORD_ONE }), accept({ token: second.token, password: PASSWORD_TWO })]);
      expect(await credentials(email)).toHaveLength(1);
      expect(results.filter((r) => r.status === 200)).toHaveLength(1);
      // The other one is told to sign in; 404 when it came after the same link was used.
      for (const r of results.filter((x) => x.status !== 200)) expect([401, 404]).toContain(r.status);
      if (twoSchools) expect([await membership(first.membershipId), await membership(second.membershipId)].map((m) => m?.status).sort()).toEqual(['active', 'invited']);
    }
  });
});

describe('createSchoolWithAdmin (ops)', () => {
  it('creates the school and an admin invitation that leads to the setup wizard', async () => {
    const email = newEmail();
    const created = await createSchoolWithAdmin(t.auth, { schoolName: 'SD Ops Baru', level: 'sd', adminName: 'Bu Kepala', adminEmail: email }, TEST_ORIGIN);
    extraSchools.push(created.schoolId);
    const token = created.inviteUrl.split('#')[1] ?? '';
    expect((await preview(token).expect(200)).body).toMatchObject({ schoolName: 'SD Ops Baru', role: 'admin', needsPassword: true });
    await accept({ token, password: 'kata-sandi-admin-123' }).expect(200);

    const newAdmin = t.agent();
    await signIn(newAdmin, email, 'kata-sandi-admin-123').expect(200);
    await newAdmin.get('/api/v1/school/setup').set('X-School-Id', created.schoolId).expect(403); // TOTP first
    await enableTotp(newAdmin, 'kata-sandi-admin-123');
    const setup = await newAdmin.get('/api/v1/school/setup').set('X-School-Id', created.schoolId).expect(200);
    expect(setup.body).toMatchObject({ completedAt: null, profile: { name: 'SD Ops Baru', level: 'sd' } });
  });
});
