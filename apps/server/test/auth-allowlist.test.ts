import { schema } from '@absah/db';
import { MeContextResponse } from '@absah/contracts';
import { eq } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb } from '../src/shared/db';
import { buildTestApp, enableTotp, PASSWORD, signIn, signInWithTotp, testPhone, type Agent } from './harness';

// SEC-04: only the login addresses the app calls are served, and a WhatsApp code does not stand in for 2FA.
const t = buildTestApp();
afterAll(() => t.cleanup());

const SERVED = ['/sign-in/email', '/sign-out', '/two-factor/enable', '/two-factor/verify-totp', '/phone-number/send-otp', '/phone-number/verify', '/reset-password'];

const userRow = async (id: string) => (await getDb().db.select().from(schema.user).where(eq(schema.user.id, id)))[0];
const signedIn = async (agent: Agent) => (await agent.get('/api/v1/me/context')).status === 200;
const sendCode = async (agent: Agent, phoneNumber: string) => {
  await agent.post('/api/auth/phone-number/send-otp').send({ phoneNumber }).expect(200);
  return t.messageSender.lastCodeFor(phoneNumber) ?? '';
};
const verify = (agent: Agent, body: object, path = '/api/auth/phone-number/verify') => agent.post(path).send(body);

async function staffSignedIn() {
  const s = await t.staff();
  const agent = t.agent();
  await signIn(agent, s.email).expect(200);
  return { ...s, agent };
}

describe('the seven login addresses', () => {
  it('serve email sign-in, 2FA, sign-out and a reset token', async () => {
    const { id, email, agent } = await staffSignedIn();
    const nextCode = await enableTotp(agent);
    await agent.post('/api/auth/sign-out').send({}).expect(200);
    expect(await signedIn(agent)).toBe(false);
    await signInWithTotp(agent, email, nextCode).then((res) => expect(res.status).toBe(200));
    expect(await signedIn(agent)).toBe(true);

    const token = uuidv7();
    await (await t.auth.$context).internalAdapter.createVerificationValue({ value: id, identifier: `reset-password:${token}`, expiresAt: new Date(Date.now() + 60_000) });
    await t.agent().post('/api/auth/reset-password').send({ token, newPassword: 'sandi-pilihan-sendiri-9' }).expect(200);
  });

  it('serve the WhatsApp code sign-in', async () => {
    const { phoneNumber } = await t.parent(testPhone());
    const agent = t.agent();
    await verify(agent, { phoneNumber, code: await sendCode(agent, phoneNumber) }).expect(200);
    MeContextResponse.parse((await agent.get('/api/v1/me/context').expect(200)).body);
  });
});

describe('every other address of the login library', () => {
  let agent: Agent;
  beforeAll(async () => {
    ({ agent } = await staffSignedIn());
  });

  it('answers 404 to a signed-in user', async () => {
    // Read from the library, so an address added by a plugin or an upgrade is covered without editing this test.
    const all = Object.values(t.auth.api as unknown as Record<string, { path?: string; options?: { method?: string | string[] } }>)
      .flatMap((e) => (e.path ? [e.options?.method ?? 'GET'].flat().map((method) => ({ method: method === '*' ? 'GET' : method, path: e.path ?? '' })) : []));
    const closed = all.filter((e) => !(e.method === 'POST' && SERVED.includes(e.path)));
    expect(closed.length).toBeGreaterThan(25);
    const served: string[] = [];
    for (const { method, path } of [...closed, ...SERVED.map((path) => ({ method: 'GET', path }))]) {
      const url = `/api/auth${path.replace(/:\w+/g, 'x')}`;
      const res = await (method === 'GET' ? agent.get(url) : agent.post(url).send({}));
      if (res.status !== 404 || (res.body as { code?: string }).code !== 'NOT_FOUND') served.push(`${method} ${path} ${res.status}`);
    }
    expect(served).toEqual([]);
    expect(await signedIn(agent)).toBe(true);
  });

  it('leaves the name and the number as they were', async () => {
    const s = await staffSignedIn();
    const phoneNumber = testPhone();
    await (await t.auth.$context).internalAdapter.updateUser(s.id, { phoneNumber });
    const before = await userRow(s.id);
    for (const body of [{ name: 'Nama Lain' }, { phoneNumber: null }]) {
      const res = await s.agent.post('/api/auth/update-user').send(body);
      expect.soft(res.status, JSON.stringify(body)).toBe(404);
    }
    expect((await userRow(s.id))?.name).toBe(before?.name);
    expect((await userRow(s.id))?.phoneNumber).toBe(phoneNumber);
  });

  it('keeps the authenticator of an account that has one', async () => {
    const s = await staffSignedIn();
    const nextCode = await enableTotp(s.agent);
    const secret = async () => (await getDb().db.select().from(schema.twoFactor).where(eq(schema.twoFactor.userId, s.id))).map((r) => r.secret);
    const before = await secret();
    await s.agent.post('/api/auth/two-factor/enable').send({ password: PASSWORD }).expect(400);
    expect(await secret()).toEqual(before);
    expect((await signInWithTotp(t.agent(), s.email, nextCode)).status).toBe(200);
  });
});

describe('a WhatsApp code', () => {
  it('does not sign in an account with 2FA', async () => {
    const s = await staffSignedIn();
    await enableTotp(s.agent);
    const phoneNumber = testPhone();
    await (await t.auth.$context).internalAdapter.updateUser(s.id, { phoneNumber });

    const parent = await t.parent(testPhone());
    await sendCode(t.agent(), parent.phoneNumber);
    const wrong = await verify(t.agent(), { phoneNumber: parent.phoneNumber, code: 'salah0' });

    const agent = t.agent();
    const code = await sendCode(agent, phoneNumber);
    const slashed = await verify(agent, { phoneNumber, code }, '/api/auth/phone-number/verify/');
    expect.soft(slashed.status).toBeGreaterThanOrEqual(400);
    const res = await verify(agent, { phoneNumber, code });
    expect({ status: res.status, body: res.body as unknown }).toEqual({ status: wrong.status, body: wrong.body as unknown });
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(await signedIn(agent)).toBe(false);
  });

  it.each([
    ['no code was asked for', false],
    ['a code is waiting', true],
  ])('answers the same for every account when %s', async (_name, asked) => {
    const guarded = await staffSignedIn();
    await enableTotp(guarded.agent);
    const phones = [testPhone(), (await t.parent(testPhone())).phoneNumber] as const;
    await (await t.auth.$context).internalAdapter.updateUser(guarded.id, { phoneNumber: phones[0] });

    const answers = [];
    for (const phoneNumber of phones) {
      if (asked) await sendCode(t.agent(), phoneNumber);
      const tries = [];
      for (let i = 0; i < 5; i++) {
        const res = await verify(t.agent(), { phoneNumber, code: 'salah0' });
        tries.push({ status: res.status, body: res.body as unknown });
      }
      answers.push(tries);
    }
    expect(answers[0]).toEqual(answers[1]);
  });

  it.each([
    ['no code was asked for', false],
    ['a code is waiting', true],
  ])('answers the same for every account when the code is missing or not text and %s', async (_name, asked) => {
    const guarded = await staffSignedIn();
    await enableTotp(guarded.agent);
    const phones = [testPhone(), (await t.parent(testPhone())).phoneNumber] as const;
    await (await t.auth.$context).internalAdapter.updateUser(guarded.id, { phoneNumber: phones[0] });

    for (const extra of [{}, { code: 123456 }, { code: null }]) {
      const answers = [];
      for (const phoneNumber of phones) {
        if (asked) await sendCode(t.agent(), phoneNumber);
        const res = await verify(t.agent(), { phoneNumber, ...extra });
        answers.push({ status: res.status, body: res.body as unknown });
      }
      expect.soft(answers[0], JSON.stringify(extra)).toEqual(answers[1]);
    }
  });

  it('leaves an empty code and a body that is not an object to the library', async () => {
    const guarded = await staffSignedIn();
    await enableTotp(guarded.agent);
    const phones = [testPhone(), (await t.parent(testPhone())).phoneNumber] as const;
    await (await t.auth.$context).internalAdapter.updateUser(guarded.id, { phoneNumber: phones[0] });

    const answers = [];
    for (const phoneNumber of phones) {
      await sendCode(t.agent(), phoneNumber);
      const res = await verify(t.agent(), { phoneNumber, code: '' });
      answers.push({ status: res.status, body: res.body as unknown });
    }
    expect(answers[0]).toEqual(answers[1]);

    for (const body of ['"teks"', '123', 'null']) {
      const res = await t.agent().post('/api/auth/phone-number/verify').set('Content-Type', 'application/json').send(body);
      expect.soft(res.status, body).toBe(400);
    }
  });

  it('does not change the number of the signed-in account', async () => {
    const s = await staffSignedIn();
    const phoneNumber = testPhone();
    await s.agent.post('/api/auth/phone-number/send-otp').send({ phoneNumber }).expect(200);
    // Nobody is sent a code for an unused number; the test reads the stored one.
    const [row] = await getDb().db.select().from(schema.verification).where(eq(schema.verification.identifier, `phone-number-otp-${phoneNumber}`));
    for (const updatePhoneNumber of [true, false]) {
      await verify(s.agent, { phoneNumber, code: row?.value.split(':')[0], updatePhoneNumber }).expect(400);
    }
    expect((await userRow(s.id))?.phoneNumber).toBeNull();
    await getDb().db.delete(schema.verification).where(eq(schema.verification.identifier, `phone-number-otp-${phoneNumber}`));
  });
});
