import { schema, type Tx } from '@absah/db';
import { asc, inArray, sql } from 'drizzle-orm';
import { isActiveSchoolStaff } from '../../../shared/complaint-recipient';

const m = schema.tppkMembers;
// Qualified by hand: a bare "user_id" here would resolve to the view's own column.
const memberName = sql<string>`(select d.name from school_member_directory d where d.user_id = "members"."user_id" limit 1)`;

const isActive = isActiveSchoolStaff(sql`"members"."user_id"`);
const hasPhone = sql<boolean>`exists (select 1 from tppk.member_contacts c where c.user_id = "members"."user_id" and c.phone_number is not null)`;

export const listMembers = (tx: Tx) =>
  tx.select({ userId: m.userId, name: memberName, appointedAt: m.createdAt, active: isActive, hasPhone }).from(m).orderBy(asc(m.createdAt), asc(m.userId));

/** Of these users, the ones who can be a recipient (RLS scopes the directory the rule reads). */
export async function activeStaff(tx: Tx, userIds: string[]): Promise<Set<string>> {
  if (userIds.length === 0) return new Set();
  const rows = await tx.execute<{ user_id: string }>(sql`
    select picked.id as user_id
      from (values ${sql.join(userIds.map((id) => sql`(${id}::uuid)`), sql`, `)}) as picked(id)
     where ${isActiveSchoolStaff(sql`picked.id`)}`);
  return new Set(rows.rows.map((r) => r.user_id));
}

export async function addMembers(tx: Tx, schoolId: string, userIds: string[], appointedBy: string): Promise<void> {
  if (userIds.length === 0) return;
  await tx.insert(m).values(userIds.map((userId) => ({ schoolId, userId, appointedBy })));
}

export async function removeMembers(tx: Tx, userIds: string[]): Promise<void> {
  if (userIds.length === 0) return;
  await tx.delete(m).where(inArray(m.userId, userIds));
}
