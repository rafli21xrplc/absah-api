import { TPPK_RECIPIENT_ROLES, type TemplateCode } from '@absah/contracts';
import { schema, type Tx } from '@absah/db';
import { sql, type SQL } from 'drizzle-orm';
import { ForbiddenError } from './errors';

/**
 * Who counts as a penerima pengaduan: a row in tppk.members AND an active school-staff membership here. One place, because
 * reading reports, the export, the team count and the messages must agree. A person with several roles qualifies through any
 * staff role. RLS checks the row only (no migration yet), so every use of complaint data asks here.
 */
export const isActiveSchoolStaff = (userId: SQL | string): SQL<boolean> =>
  sql<boolean>`exists (select 1 from school_member_directory d where d.user_id = ${userId} and d.status = 'active'
                          and d.role in (${sql.join(TPPK_RECIPIENT_ROLES.map((r) => sql`${r}`), sql`, `)}))`;

/**
 * The WhatsApp message that tells recipients a report came in. Its row alone says that there was one, and when, so people
 * who are not recipients do not get it (export, delivery dashboard).
 */
export const COMPLAINT_REPORT_TEMPLATE: TemplateCode = 'tppk_report_received';

export async function isComplaintRecipient(tx: Tx, userId: string): Promise<boolean> {
  const m = schema.tppkMembers;
  const [row] = await tx.select({ id: m.id }).from(m).where(sql`${m.userId} = ${userId} and ${isActiveSchoolStaff(userId)}`).limit(1);
  return row !== undefined;
}

export async function assertComplaintRecipient(tx: Tx, userId: string): Promise<void> {
  if (!(await isComplaintRecipient(tx, userId))) throw new ForbiddenError('Hanya penerima pengaduan sekolah ini yang dapat membuka laporan dan kasus.');
}
