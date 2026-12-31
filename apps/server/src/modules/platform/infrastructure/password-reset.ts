import { schema } from '@absah/db';
import { and, eq, like, ne } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { withPlatform } from '../../../shared/db';
import { RESET_ROW_PREFIX, type Auth } from './auth';

const random = () => randomBytes(32).toString('base64url');

/**
 * Replaces the password with a random one nobody learns: the old one stops working and the login stays, so no
 * invitation can give the account a "first" password.
 */
export async function voidPassword(auth: Auth, userId: string): Promise<void> {
  const ctx = await auth.$context;
  await ctx.internalAdapter.updatePassword(userId, await ctx.password.hash(random()));
}

/** Ends every session, and whatever is pending for the account: reset links, half-done 2FA sign-ins, trusted devices. */
export async function revokeAccess(auth: Auth, userId: string): Promise<void> {
  const ctx = await auth.$context;
  await ctx.internalAdapter.deleteUserSessions(userId);
  // withPlatform: a Better Auth table the app role cannot touch; only this account's rows are deleted.
  await withPlatform(async (tx) => {
    await tx.delete(schema.verification).where(eq(schema.verification.value, userId));
  });
}

/**
 * A single-use token for POST /api/auth/reset-password; the account's other reset tokens stop working. Two calls at
 * once leave at most one that works.
 */
export async function createResetToken(auth: Auth, userId: string, expiresAt: Date): Promise<string> {
  const token = random();
  const ctx = await auth.$context;
  const row = await ctx.internalAdapter.createVerificationValue({ value: userId, identifier: `reset-password:${token}`, expiresAt });
  const v = schema.verification;
  // withPlatform: as above; only this account's other reset rows are deleted.
  await withPlatform(async (tx) => {
    await tx.delete(v).where(and(eq(v.value, userId), like(v.identifier, `${RESET_ROW_PREFIX}%`), ne(v.id, row.id)));
  });
  return token;
}
