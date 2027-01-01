import { schema } from '@absah/db';
import { and, eq } from 'drizzle-orm';
import { execFile } from 'node:child_process';
import { Writable } from 'node:stream';
import { promisify } from 'node:util';
import { pino } from 'pino';
import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { findResetTarget, issuePasswordReset } from '../src/modules/platform';
import { createResetToken } from '../src/modules/platform/infrastructure/password-reset';
import { getDb } from '../src/shared/db';
import { buildTestApp, enableTotp, PASSWORD, signIn, TEST_ORIGIN, testPhone, TEST_ENCRYPTION_KEYS, type Agent } from './harness';

// AKUN-01: the operator's password reset link.
/** The command reads the server's configuration from the environment. */
const cliEnv = () => ({
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: process.env.TEST_DATABASE_URL,
  BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-0000',
  BETTER_AUTH_URL: TEST_ORIGIN,
  ENCRYPTION_KEYS: TEST_ENCRYPTION_KEYS,
  ENCRYPTION_ACTIVE_KEY_ID: 'test1',
  HASH_KEY: 'test-hash-key-test-hash-key-test-hash-key',
});
const logged: string[] = [];
const sink = new Writable({ write: (chunk, _enc, done) => (logged.push(String(chunk)), done()) });
const printed = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation((...args) => void logged.push(args.join(' '))));
const t = buildTestApp({ logger: pino({ level: 'trace' }, sink) });
const secrets: string[] = [];
const NEW_PASSWORD = 'sandi-pilihan-sendiri-9';

let school: string;
let other: string;

beforeAll(async () => {
  school = await t.school('sma', 'SMA Sandi');
  other = await t.school('smp', 'SMP Kedua');
});
afterAll(async () => {
  for (const spy of printed) spy.mockRestore();
  await t.cleanup();
});

const request = (email: string, schoolId = school) => ({ schoolId, email, requester: 'Ani, admin', reason: 'lupa sandi' });
const issue = async (email: string) => {
  const issued = await issuePasswordReset(t.auth, request(email), TEST_ORIGIN);
  const token = issued.link.split('#')[1] ?? '';
  secrets.push(token);
  return { ...issued, token };
};
const save = (token: string, newPassword = NEW_PASSWORD) => t.agent().post('/api/auth/reset-password').send({ token, newPassword });
const me = (agent: Agent) => agent.get('/api/v1/me/context');

async function staff(role: 'guru' | 'admin' = 'guru') {
  const s = await t.staff(`Staf ${uuidv7()}`);
  await t.member(school, s.id, role);
  return s;
}

/** Everything a reset could touch for one account. */
async function state(userId: string) {
  const { db } = getDb();
  return {
    accounts: await db.select().from(schema.account).where(eq(schema.account.userId, userId)),
    sessions: await db.select().from(schema.session).where(eq(schema.session.userId, userId)),
    pending: await db.select().from(schema.verification).where(eq(schema.verification.value, userId)),
    audits: await db.select().from(schema.auditLogs).where(and(eq(schema.auditLogs.entityId, userId), eq(schema.auditLogs.action, 'account.password_reset_issued'))),
  };
}

describe('operator password reset', () => {
  it('only shows the account and its schools until asked to apply', async () => {
    const s = await staff();
    await t.member(other, s.id, 'wali_kelas', 'suspended');
    await signIn(t.agent(), s.email).expect(200);
    const before = await state(s.id);
    const target = await findResetTarget(t.auth, { schoolId: school, email: s.email.toUpperCase() });
    expect(target.schools.map((x) => [x.schoolName, x.memberships])).toEqual(
      expect.arrayContaining([
        ['SMA Sandi', [{ role: 'guru', status: 'active' }]],
        ['SMP Kedua', [{ role: 'wali_kelas', status: 'suspended' }]],
      ]),
    );
    expect(await state(s.id)).toEqual(before);
  });

  it('stops the old password and every session, and audits each school', async () => {
    const s = await staff();
    await t.member(other, s.id, 'guru');
    const phone = t.agent();
    const laptop = t.agent();
    await signIn(phone, s.email).expect(200);
    await signIn(laptop, s.email).expect(200);

    const { link, expiresAt } = await issue(s.email);
    expect(link).toMatch(new RegExp(`^${TEST_ORIGIN}/sandi-baru#[\\w-]{43}$`));
    expect(expiresAt.getTime() - Date.now()).toBeGreaterThan(59 * 60 * 1000);
    expect(expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(60 * 60 * 1000);
    await signIn(t.agent(), s.email).expect(401);
    await me(phone).expect(401);
    await me(laptop).expect(401);

    const after = await state(s.id);
    expect(after.accounts).toHaveLength(1); // the login stays, so no invitation can set a "first" password
    expect(after.accounts[0]?.password).toBeTruthy();
    expect(after.pending).toHaveLength(1);
    expect(after.pending[0]?.identifier).not.toContain(link.split('#')[1]); // only a hash is stored
    const bySchool = new Map(after.audits.map((a) => [a.schoolId, a]));
    expect(bySchool.get(school)).toMatchObject({ actorUserId: null, after: { requester: 'Ani, admin', reason: 'lupa sandi', expiresAt: expiresAt.toISOString() } });
    expect(bySchool.get(other)?.after).toEqual({ expiresAt: expiresAt.toISOString() });
    expect(JSON.stringify(after.audits)).not.toMatch(new RegExp(`${s.email}|sandi-baru#`));
  });

  it('lets the link set a password once', async () => {
    const s = await staff();
    const { token } = await issue(s.email);
    await save(token, 'pendek').expect(400, /PASSWORD_TOO_SHORT/);
    await save(token).expect(200);
    await signIn(t.agent(), s.email, NEW_PASSWORD).expect(200);
    await signIn(t.agent(), s.email, PASSWORD).expect(401);
    // Still nobody can ask for a link over HTTP.
    await t.agent().post('/api/auth/request-password-reset').send({ email: s.email }).expect(404);
    await save(token, 'sandi-orang-lain-77').expect(400, /INVALID_TOKEN/);
    await signIn(t.agent(), s.email, NEW_PASSWORD).expect(200);
  });

  it('gives only one of two saves sent at once', async () => {
    const s = await staff();
    const { token } = await issue(s.email);
    const both = await Promise.all([save(token), save(token, 'sandi-kedua-12345')]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 400]);
  });

  it('leaves at most one live link after two commands run at once', async () => {
    for (let round = 0; round < 5; round++) {
      const s = await staff();
      const both = await Promise.all([issue(s.email), issue(s.email)]);
      expect((await state(s.id)).pending.length).toBeLessThanOrEqual(1);
      const saved = [];
      for (const [i, one] of both.entries()) saved.push((await save(one.token, `sandi-dari-tautan-${i}xx`)).status);
      expect(saved.filter((status) => status === 200).length).toBeLessThanOrEqual(1);
    }
  });

  it('replaces only the account’s own reset tokens', async () => {
    const s = await staff();
    const neighbour = await staff();
    const theirs = await issue(neighbour.email);
    const ctx = await t.auth.$context;
    const expiresAt = new Date(Date.now() + 60_000);
    const kept = [`trust-device-${uuidv7()}`, `2fa-${uuidv7()}`, `phone-number-reset-${uuidv7()}`];
    for (const identifier of kept) await ctx.internalAdapter.createVerificationValue({ value: s.id, identifier, expiresAt });
    const first = await createResetToken(t.auth, s.id, expiresAt);
    const second = await createResetToken(t.auth, s.id, expiresAt);
    const rows = (await state(s.id)).pending.map((r) => r.identifier);
    expect(rows).toEqual(expect.arrayContaining(kept));
    expect(rows).toHaveLength(kept.length + 1);
    await save(first).expect(400, /INVALID_TOKEN/);
    // What the table holds is not itself a link.
    const stored = rows.find((r) => !kept.includes(r)) ?? '';
    await save(stored.slice(stored.indexOf(':') + 1)).expect(400, /INVALID_TOKEN/);
    await save(second).expect(200);
    await save(theirs.token).expect(200);
  });

  it('refuses a link that was replaced or has expired', async () => {
    const s = await staff();
    const first = await issue(s.email);
    const second = await issue(s.email);
    await save(first.token).expect(400, /INVALID_TOKEN/);
    await getDb().db.update(schema.verification).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(schema.verification.value, s.id));
    await save(second.token).expect(400, /INVALID_TOKEN/);
    await signIn(t.agent(), s.email, NEW_PASSWORD).expect(401);
    await save('tautan-karangan').expect(400, /INVALID_TOKEN/);
  });

  it('does not accept the stored row name as a token', async () => {
    const s = await staff();
    await issue(s.email);
    const before = (await state(s.id)).accounts;
    const name = (await state(s.id)).pending[0]?.identifier ?? '';
    expect(name).toMatch(/^reset-password-sha256:/);
    for (const token of [name, name.slice(name.indexOf(':') + 1)]) await save(token).expect(400, /INVALID_TOKEN/);
    expect((await state(s.id)).accounts).toEqual(before);
  });

  it('keeps 2FA, also on a trusted device and for a sign-in already half done', async () => {
    const s = await staff('admin');
    const device = t.agent();
    await signIn(device, s.email).expect(200);
    const code = await enableTotp(device);
    await device.post('/api/auth/sign-out').send({}).expect(200);
    await signIn(device, s.email);
    await device.post('/api/auth/two-factor/verify-totp').send({ code: await code(), trustDevice: true }).expect(200);
    const half = t.agent();
    expect((await signIn(half, s.email).expect(200)).body).toMatchObject({ twoFactorRedirect: true });

    const { token } = await issue(s.email);
    await half.post('/api/auth/two-factor/verify-totp').send({ code: await code() }).expect(401);
    await save(token).expect(200);
    expect((await signIn(device, s.email, NEW_PASSWORD).expect(200)).body).toMatchObject({ twoFactorRedirect: true });
    await me(device).expect(401);
  });

  it('refuses everyone it is not for, and changes nothing', async () => {
    const elsewhere = await t.staff('Guru Sekolah Lain');
    await t.member(other, elsewhere.id, 'guru');
    const suspended = await t.staff('Guru Ditangguhkan');
    await t.member(school, suspended.id, 'guru', 'suspended');
    const invited = await t.staff('Guru Diundang');
    await t.member(school, invited.id, 'guru', 'invited');
    const parent = await t.parent(testPhone());
    await t.member(school, parent.id, 'orang_tua');
    const parentEmail = `${parent.phoneNumber.replace(/\D/g, '')}@phone.absah.invalid`;

    const unknown = 'Tidak ada anggota dengan email itu di sekolah ini.';
    for (const [userId, email, message] of [
      [null, `tidak-ada-${uuidv7()}@test.local`, unknown],
      [elsewhere.id, elsewhere.email, unknown],
      [suspended.id, suspended.email, 'Keanggotaan ini ditangguhkan.'],
      [invited.id, invited.email, 'Orang ini belum menerima undangan. Kirim ulang undangannya.'],
      [parent.id, parentEmail, 'Akun ini tidak punya login email dan kata sandi.'],
    ] as const) {
      const before = userId ? await state(userId) : null;
      await expect(issuePasswordReset(t.auth, request(email), TEST_ORIGIN)).rejects.toThrow(message);
      if (userId) expect(await state(userId)).toEqual(before);
    }
  });

  it('leaves no password, token or link in the logs', async () => {
    const s = await staff();
    const { token, link } = await issue(s.email);
    await t.agent().get(`/api/auth/reset-password/${token}?callbackURL=${encodeURIComponent(TEST_ORIGIN)}`);
    await save(token).expect(200);
    await save(token).expect(400);
    await signIn(t.agent(), s.email, NEW_PASSWORD).expect(200);
    const all = logged.join('\n');
    expect(all).toContain('/api/auth/reset-password/[token]');
    for (const secret of [...secrets, link, NEW_PASSWORD, PASSWORD]) expect(all).not.toContain(secret);
  });

  it('runs as the operator command: dry run first, the link on stdout only', async () => {
    const s = await staff();
    const run = (...extra: string[]) =>
      promisify(execFile)(process.execPath, ['--import', 'tsx', 'src/entrypoints/reset-password.ts', '--school', school, '--email', s.email, ...extra], { env: cliEnv() });

    const dry = await run();
    expect(dry.stdout).toContain('Belum ada yang diubah');
    expect(dry.stdout).not.toContain('sandi-baru');
    await signIn(t.agent(), s.email).expect(200);
    await expect(run('--apply')).rejects.toMatchObject({ code: 2 });

    const applied = await run('--requester', 'Ani, admin', '--reason', 'lupa sandi', '--apply');
    const token = /sandi-baru#([\w-]+)/.exec(applied.stdout)?.[1] ?? '';
    expect(applied.stderr).not.toContain(token);
    await save(token).expect(200);
  });
});
