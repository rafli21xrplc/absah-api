import type { CreatedApiKey } from '@absah/contracts';
import { schema, sensitive } from '@absah/db';
import { and, count, eq } from 'drizzle-orm';
import request from 'supertest';
import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb, withTenant } from '../src/shared/db';
import { buildTestApp, enableTotp, signIn, type Agent } from './harness';
import { expectRefusedLikeANewRequest, expectReplayed, expectShownOnce, keep, type Kept, type Send } from './replay-helpers';

const t = buildTestApp();
const invited: string[] = [];
afterAll(async () => {
  for (const email of invited) await getDb().db.delete(schema.user).where(eq(schema.user.email, email));
  await t.cleanup();
});

// A secret is shown once and is not kept; what is kept goes back only to someone who may still have it (ADR 0006).
let school: string;
let admin: Agent;
let adminId: string;
let parent: Agent;
let studentId: string;
let guardianId: string;

const post = (agent: Agent, path: string, body: object): Send => (key) => agent.post(`/api/v1${path}`).set('X-School-Id', school).set('Idempotency-Key', key).send(body);
const inSchool = <T>(fn: Parameters<typeof withTenant<T>>[1]) => withTenant({ schoolId: school, userId: null }, fn);
// Keys belong to the user who sent them; the test reads and edits them as the owner of the database.
const row = (key: string) => getDb().db.select().from(schema.idempotencyKeys).where(eq(schema.idempotencyKeys.key, key)).then((r) => r[0]);
const setRole = (role: 'admin' | 'kepsek') =>
  getDb().db.update(schema.memberships).set({ role }).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, adminId)));

async function person(name: string, role: 'admin' | 'orang_tua') {
  const u = await t.staff(name);
  await t.member(school, u.id, role);
  const agent = t.agent();
  await signIn(agent, u.email).expect(200);
  return { id: u.id, agent };
}

beforeAll(async () => {
  school = await t.school('smp', 'SMP Rahasia');
  const a = await person('Admin Rahasia', 'admin');
  adminId = a.id;
  admin = a.agent;
  await enableTotp(admin);
  const p = await person('Ibu Rahasia', 'orang_tua');
  parent = p.agent;
  await inSchool(async (tx) => {
    await tx.insert(schema.schoolCapabilities).values([
      { schoolId: school, key: 'platform.openApi', value: true },
      { schoolId: school, key: 'gate.enabled', value: true },
      { schoolId: school, key: 'card.holder', value: 'parent' },
    ]);
    const [year] = await tx.insert(schema.academicYears).values({ schoolId: school, name: '2026/2027', startsOn: '2026-07-01', endsOn: '2027-06-30', isActive: true }).returning();
    const [cls] = await tx.insert(schema.classes).values({ schoolId: school, academicYearId: year?.id ?? '', name: '8R', grade: 8 }).returning();
    const [student] = await tx.insert(schema.students).values({ schoolId: school, name: 'RINA' }).returning();
    studentId = student?.id ?? '';
    await tx.insert(schema.enrollments).values({ schoolId: school, studentId, classId: cls?.id ?? '', academicYearId: year?.id ?? '', startsOn: '2026-07-13' });
    const [guardian] = await tx.insert(schema.guardians).values({ schoolId: school, name: 'Ibu', userId: p.id }).returning();
    guardianId = guardian?.id ?? '';
    await tx.insert(schema.studentGuardians).values({ schoolId: school, studentId, guardianId, relation: 'ibu', isPrimary: true });
  });
});

const invitation = () => {
  const email = `rahasia-${uuidv7()}@test.local`;
  invited.push(email);
  return { name: 'Bu Rahasia', email, role: 'guru' };
};

describe.each([
  { name: 'API key', path: '/integrations/api-keys', body: () => ({ name: 'Kunci', scopes: ['attendance:read'] }), made: schema.apiKeys },
  { name: 'webhook secret', path: '/integrations/webhooks', body: () => ({ url: 'https://rahasia.example/in', events: ['leave.approved'] }), made: schema.webhookEndpoints },
  { name: 'invitation link', path: '/school/invitations', body: invitation, made: schema.invitations },
  { name: 'kiosk pairing code', path: '/gate/kiosks/pairings', body: () => ({}), made: schema.kioskPairings },
])('$name', ({ path, body, made }) => {
  let kept: Kept;
  const made_ = () => inSchool((tx) => tx.select({ n: count() }).from(made)).then((r) => r[0]?.n);
  beforeAll(async () => {
    await setRole('admin');
    kept = await keep(post(admin, path, body()));
  });

  it('is not kept, and a resend says it was shown once and makes nothing', async () => {
    expect((await row(kept.key))?.responseBody).toBeNull();
    const before = await made_();
    await expectShownOnce(kept);
    expect(await made_()).toBe(before);
  });

  it('is not returned from a row that still holds it', async () => {
    await getDb().db.update(schema.idempotencyKeys).set({ responseBody: sensitive(JSON.stringify(kept.first.body)) }).where(eq(schema.idempotencyKeys.key, kept.key));
    await expectShownOnce(kept);
  });

  it('is refused like a new request once the caller may not make it', async () => {
    await setRole('kepsek');
    await expectRefusedLikeANewRequest([kept], 403);
    await setRole('admin');
    await expectShownOnce(kept);
  });
});

describe('the open API key itself', () => {
  it('is still shown on the first answer', async () => {
    const res = await post(admin, '/integrations/api-keys', { name: 'Sekali', scopes: ['attendance:read'] })(uuidv7()).expect(201);
    expect((res.body as CreatedApiKey).key).toMatch(/^abk_/);
  });
});

describe('a resent kiosk pairing', () => {
  const pair = (pairingCode: string): Send => (key) => request(t.app).post('/api/v1/kiosk/pair').set('Idempotency-Key', key).send({ pairingCode, name: 'Gerbang', appVersion: '1.0.0' });

  async function paired() {
    const res = await post(admin, '/gate/kiosks/pairings', {})(uuidv7()).expect(200);
    const { pairingCode } = res.body as { pairingCode: string };
    const kept = await keep(pair(pairingCode));
    return { kept, kioskId: (kept.first.body as { kiosk: { id: string } }).kiosk.id };
  }

  it('gives the device token again while the code is valid and the kiosk works', async () => {
    await expectReplayed([(await paired()).kept]);
  });

  it('is refused like a new one once the kiosk is revoked', async () => {
    const { kept, kioskId } = await paired();
    await post(admin, `/gate/kiosks/${kioskId}/revoke`, {})(uuidv7()).expect(200);
    await expectRefusedLikeANewRequest([kept], 404);
  });

  it('is refused like a new one once the code has expired', async () => {
    const { kept, kioskId } = await paired();
    await inSchool((tx) => tx.update(schema.kioskPairings).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(schema.kioskPairings.kioskDeviceId, kioskId)));
    await expectRefusedLikeANewRequest([kept], 404);
  });
});

describe('a resent card binding', () => {
  let kept: Kept;
  beforeAll(async () => {
    kept = await keep(post(parent, '/cards/devices', { studentId, label: 'HP' }));
  });

  it('gives the keys again while the account holds the card', async () => {
    await expectReplayed([kept]);
  });

  it('is refused like a new one after the account lost the card', async () => {
    await inSchool((tx) => tx.delete(schema.studentGuardians).where(eq(schema.studentGuardians.guardianId, guardianId)));
    await expectRefusedLikeANewRequest([kept], 404);
  });
});
