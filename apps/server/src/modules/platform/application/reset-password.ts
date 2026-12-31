import type { Role } from '@absah/contracts';
import { schema } from '@absah/db';
import { eq } from 'drizzle-orm';
import { audit } from '../../../shared/audit';
import { withTenant } from '../../../shared/db';
import { ConflictError, NotFoundError } from '../../../shared/errors';
import type { Auth } from '../infrastructure/auth';
import { membershipsOfUser } from '../infrastructure/membership-repo';
import { createResetToken, revokeAccess, voidPassword } from '../infrastructure/password-reset';
import { findUserByEmail, hasPassword, isPhoneOnlyEmail } from '../infrastructure/users';

export const RESET_LINK_TTL_MS = 60 * 60 * 1000;

export interface ResetTarget {
  userId: string;
  name: string;
  /** Every school of the account: the new password works for all of them. */
  schools: { schoolId: string; schoolName: string; memberships: { role: Role; status: string }[] }[];
}

/**
 * AKUN-01: the account the operator command would reset. Only an active member of the named school with an email
 * login; an unknown address and somebody else's member get the same answer. Changes nothing.
 */
export async function findResetTarget(auth: Auth, input: { schoolId: string; email: string }): Promise<ResetTarget> {
  const user = await findUserByEmail(auth, input.email);
  const rows = user ? await membershipsOfUser(user.id) : [];
  const here = rows.filter((r) => r.schoolId === input.schoolId);
  if (!user || here.length === 0) throw new NotFoundError('Tidak ada anggota dengan email itu di sekolah ini.');
  if (!here.some((r) => r.status === 'active')) {
    if (here.some((r) => r.status === 'suspended')) throw new ConflictError('Keanggotaan ini ditangguhkan.', { reason: 'suspended' });
    throw new ConflictError('Orang ini belum menerima undangan. Kirim ulang undangannya.', { reason: 'invited' });
  }
  if (isPhoneOnlyEmail(user.email) || !(await hasPassword(auth, user.id))) {
    throw new ConflictError('Akun ini tidak punya login email dan kata sandi.', { reason: 'no_password_login' });
  }

  const schools: ResetTarget['schools'] = [];
  for (const schoolId of new Set(rows.map((r) => r.schoolId))) {
    const [school] = await withTenant({ schoolId, userId: null }, (tx) =>
      tx.select({ name: schema.schools.name }).from(schema.schools).where(eq(schema.schools.id, schoolId)),
    );
    schools.push({ schoolId, schoolName: school?.name ?? '', memberships: rows.filter((r) => r.schoolId === schoolId).map(({ role, status }) => ({ role, status })) });
  }
  return { userId: user.id, name: user.name, schools };
}

/**
 * Ops path (Absah operator, after checking who asks): the old password and every session stop working at once, and
 * one link is returned for the person to choose a new password. 2FA stays. A second run replaces the first link.
 * Audited at every school of the account before anything changes; only the asking school learns who and why.
 */
export async function issuePasswordReset(
  auth: Auth,
  input: { schoolId: string; email: string; requester: string; reason: string },
  appUrl: string,
): Promise<{ target: ResetTarget; link: string; expiresAt: Date }> {
  const target = await findResetTarget(auth, input);
  const expiresAt = new Date(Date.now() + RESET_LINK_TTL_MS);
  for (const { schoolId } of target.schools) {
    const who = schoolId === input.schoolId ? { requester: input.requester, reason: input.reason } : {};
    await withTenant({ schoolId, userId: null }, (tx) =>
      audit(tx, { schoolId, actorUserId: null, requestId: null, ip: null }, 'account.password_reset_issued', { type: 'user', id: target.userId }, {
        after: { ...who, expiresAt: expiresAt.toISOString() },
      }),
    );
  }
  // Password first: after it, nobody can open a new session with the old one while the rest is revoked.
  await voidPassword(auth, target.userId);
  await revokeAccess(auth, target.userId);
  const token = await createResetToken(auth, target.userId, expiresAt);
  // Fragment, not query: the token never reaches a server log or a Referer header.
  return { target, link: `${appUrl.replace(/\/$/, '')}/sandi-baru#${token}`, expiresAt };
}
