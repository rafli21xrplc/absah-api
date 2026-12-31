import { TWO_FACTOR_REQUIRED_ROLES, type Role } from '@absah/contracts';
import { anyRole } from '../../../shared/policy';

/** Who may see the member list of a school (PLT-03). */
export const canViewSchoolMembers = anyRole('admin', 'operator', 'kepsek', 'wakasek');

/** Activate or suspend memberships. Admin only; operators manage data, not people's access. */
export const canManageMemberships = anyRole('admin');

/** Invite staff into the school (PLT-12). */
export const canInviteMembers = anyRole('admin');

/** Roles that only act with 2FA on (PLT-01). Turning 2FA on asks for a password, so they need an email login. */
export const requiresTwoFactor = (role: Role) => TWO_FACTOR_REQUIRED_ROLES.includes(role);
