import { schema, type Db } from '@absah/db';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { phoneNumber, twoFactor } from 'better-auth/plugins';
import { createHash } from 'node:crypto';
import { uuidv7 } from 'uuidv7';
import type { Config } from '../../../shared/config';
import type { MessageSender } from '../../../shared/messaging/message-sender';

/** Indonesian mobile numbers in E.164 (+62...). Clients normalise before sending. */
export const PHONE_E164_ID = /^\+628\d{7,12}$/;

/**
 * How a reset token's row is named: hashed, under a prefix that tells it apart from the account's other rows. The
 * prefix differs from `reset-password:`, so a stored name never matches the library's fallback lookup by raw name.
 */
export const RESET_ROW_PREFIX = 'reset-password-sha256:';
const resetRowName = (identifier: string) => Promise.resolve(RESET_ROW_PREFIX + createHash('sha256').update(identifier).digest('base64url'));

/**
 * The only addresses under /api/auth that are served, all POST (SEC-04). The app's sign-in screens need exactly
 * these; a new login feature adds its address here.
 */
export const AUTH_POST_PATHS = [
  '/sign-in/email',
  '/sign-out',
  '/two-factor/enable',
  '/two-factor/verify-totp',
  '/phone-number/send-otp',
  '/phone-number/verify',
  '/reset-password',
] as const;

/** Codes are digits, so this one never matches. */
const NEVER_A_CODE = '-';

/**
 * A WhatsApp code only signs in: it never changes a number, and it does not stand in for the second factor. For an
 * account with 2FA a code given as text is replaced by one that cannot match, so every answer is the library's own
 * for a wrong code. A missing or differently typed code is left as it is, for the endpoint to refuse as usual.
 */
const whatsappCodeOnlySignsIn = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== '/phone-number/verify') return;
  // Anything but an object is left for the endpoint to refuse.
  const body = (typeof ctx.body === 'object' && ctx.body ? ctx.body : {}) as { phoneNumber?: unknown; code?: unknown; updatePhoneNumber?: unknown };
  if ('updatePhoneNumber' in body) throw new APIError('BAD_REQUEST', { message: 'Nomor HP tidak bisa diubah di sini.' });
  if (typeof body.phoneNumber !== 'string') return; // the endpoint refuses it
  const user = await ctx.context.adapter.findOne<{ twoFactorEnabled?: boolean }>({
    model: 'user',
    where: [{ field: 'phoneNumber', value: body.phoneNumber }],
  });
  if (user?.twoFactorEnabled && typeof body.code === 'string') return { context: { body: { code: NEVER_A_CODE } } };
});

export interface AuthDeps {
  db: Db;
  config: Pick<
    Config,
    'BETTER_AUTH_SECRET' | 'BETTER_AUTH_URL' | 'TRUSTED_ORIGINS' | 'AUTH_RATE_LIMIT' | 'AUTH_IP_HEADERS' | 'NODE_ENV'
  >;
  messageSender: MessageSender;
}

/**
 * Better Auth (PLT-01):
 * - staff: email + password; no public sign-up (accounts come from invitations, prompt 1.5)
 * - TOTP two-factor; required for admin/operator by resolveContext, not by Better Auth itself
 * - parents and industry supervisors: WhatsApp OTP to a phone number already on an account
 * - rate limiting stored in Postgres so the API stays stateless (backup for the Cloudflare WAF)
 */
export function createAuth({ db, config, messageSender }: AuthDeps) {
  return betterAuth({
    appName: 'Absah',
    basePath: '/api/auth',
    baseURL: config.BETTER_AUTH_URL,
    secret: config.BETTER_AUTH_SECRET,
    trustedOrigins: config.TRUSTED_ORIGINS,
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
        twoFactor: schema.twoFactor,
        rateLimit: schema.rateLimit,
      },
    }),
    // No sendResetPassword: nobody can ask for a reset over HTTP. Links are made by the operator command (AKUN-01)
    // and spent on the built-in POST /api/auth/reset-password; their tokens are stored hashed.
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 10, revokeSessionsOnPasswordReset: true },
    verification: { storeIdentifier: { default: 'plain', overrides: { 'reset-password:': { hash: resetRowName } } } },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: config.AUTH_RATE_LIMIT,
      storage: 'database',
      window: 60,
      max: 60,
      customRules: {
        '/sign-in/*': { window: 60, max: 5 },
        '/phone-number/send-otp': { window: 60, max: 3 },
        '/phone-number/verify': { window: 60, max: 5 },
        '/two-factor/*': { window: 60, max: 5 },
      },
    },
    advanced: {
      database: { generateId: () => uuidv7() },
      ipAddress: { ipAddressHeaders: config.AUTH_IP_HEADERS },
      useSecureCookies: config.NODE_ENV === 'production',
    },
    hooks: { before: whatsappCodeOnlySignsIn },
    plugins: [
      twoFactor({ issuer: 'Absah' }),
      phoneNumber({
        otpLength: 6,
        expiresIn: 300,
        allowedAttempts: 3,
        phoneNumberValidator: (value) => PHONE_E164_ID.test(value),
        // Only numbers already on an account get a code; unknown numbers are silently ignored so
        // the endpoint does not reveal who has an account. No sign-up on verification.
        sendOTP: async ({ phoneNumber: to, code }, ctx) => {
          const existing = await ctx?.context.adapter.findOne({
            model: 'user',
            where: [{ field: 'phoneNumber', value: to }],
          });
          if (!existing) return;
          // Inline on purpose: the user is waiting, there is no school (no tenant outbox) and the
          // route is rate limited. The one exception to rule 3 (CLAUDE.md, Notifications).
          await messageSender.sendOtp({ to, code, purpose: 'login' });
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
