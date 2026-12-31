import { MeContextResponse } from '@absah/contracts';
import { uuidv7 } from 'uuidv7';
import { afterAll, describe, it } from 'vitest';
import { buildTestApp, signIn, testPhone } from './harness';

// SEC-03: Better Auth endpoints the app does not offer are not served; their neighbours keep working.
const t = buildTestApp();
afterAll(() => t.cleanup());

const phone = async () => (await t.parent(testPhone())).phoneNumber;

describe('password reset routes the app does not offer', () => {
  it.each(['/request-password-reset', '/phone-number/request-password-reset', '/phone-number/reset-password'])('%s answers 404', async (path) => {
    const phoneNumber = await phone();
    const { email } = await t.staff();
    await t.agent().post(`/api/auth${path}`).send({ email, phoneNumber, otp: '000000', newPassword: 'kata-sandi-lain-123' }).expect(404);
    await t.agent().post(`/api/auth${path}/`).send({ email, phoneNumber }).expect(404);
  });

  it('leaves signing in with a WhatsApp code working', async () => {
    const phoneNumber = await phone();
    const agent = t.agent();
    await agent.post('/api/auth/phone-number/send-otp').send({ phoneNumber }).expect(200);
    await agent.post('/api/auth/phone-number/verify').send({ phoneNumber, code: t.messageSender.lastCodeFor(phoneNumber) }).expect(200);
    MeContextResponse.parse((await agent.get('/api/v1/me/context').expect(200)).body);
  });

  it('leaves spending a reset token working', async () => {
    const { id, email } = await t.staff();
    const token = uuidv7();
    const ctx = await t.auth.$context;
    await ctx.internalAdapter.createVerificationValue({ value: id, identifier: `reset-password:${token}`, expiresAt: new Date(Date.now() + 60_000) });
    await t.agent().post('/api/auth/reset-password').send({ token, newPassword: 'sandi-pilihan-sendiri-9' }).expect(200);
    await signIn(t.agent(), email, 'sandi-pilihan-sendiri-9').expect(200);
  });
});
