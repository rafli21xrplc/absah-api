import type { SubscriptionTier } from '@absah/contracts';
import { schema, type Tx } from '@absah/db';
import { and, asc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { asLoginRole } from '../../../shared/db';

const inv = schema.invoices;
const p = schema.payments;
const l = schema.invoiceLines;

/** Every school, or one (platform table; ops only). */
export function repriceSchools(tx: Tx, schoolId?: string) {
  const s = schema.schools;
  return tx.select({ id: s.id, name: s.name }).from(s).where(schoolId ? eq(s.id, schoolId) : undefined).orderBy(asc(s.name), asc(s.id));
}

/** Invoices of the current school, with a stored tariff (tiered) or without one (older, one price). */
export const invoicesByTariff = (tx: Tx, tiered: boolean) =>
  tx.select({ id: inv.id, month: inv.month, status: inv.status }).from(inv).where(tiered ? isNotNull(inv.tiers) : isNull(inv.tiers)).orderBy(asc(inv.month));

export async function repriceInvoiceRow(tx: Tx, id: string, lock: boolean) {
  const query = tx
    .select({ unitPrice: inv.unitPrice, tiers: inv.tiers, status: inv.status, total: inv.total, daysInMonth: inv.daysInMonth, exemptDays: inv.exemptDays, studentCount: inv.studentCount, billedDays: inv.billedDays })
    .from(inv)
    .where(eq(inv.id, id));
  const [row] = await (lock ? query.for('update') : query);
  return row ?? null;
}

export function repricePayments(tx: Tx, invoiceId: string, lock: boolean) {
  const query = tx
    .select({ id: p.id, provider: p.provider, providerRef: p.providerRef, status: p.status, amount: p.amount, expiresAt: p.expiresAt })
    .from(p)
    .where(eq(p.invoiceId, invoiceId))
    .orderBy(asc(p.id));
  return lock ? query.for('update') : query;
}

export const lineDays = (tx: Tx, invoiceId: string) => tx.select({ days: l.days }).from(l).where(eq(l.invoiceId, invoiceId));

/**
 * Money the gateway has announced per charge, applied or not (the inbox also keeps underpayments,
 * paid events bil.apply-payments has not reached yet, and amounts above what was asked). null = no
 * paid event. Login role: the app role has no access to the inbox.
 */
export function announcedMoney(tx: Tx, charges: { provider: string; providerRef: string }[]): Promise<(number | null)[]> {
  const w = schema.inboxWebhooks;
  return asLoginRole(tx, async () => {
    const amounts: (number | null)[] = [];
    for (const c of charges) {
      const rows = await tx
        .select({ amount: sql<string>`${w.payload}->>'amount'` })
        .from(w)
        .where(and(eq(w.provider, `payment:${c.provider}`), sql`${w.payload}->>'providerRef' = ${c.providerRef}`, sql`${w.payload}->>'status' = 'paid'`));
      amounts.push(rows.length > 0 ? Math.max(...rows.map((r) => Number(r.amount))) : null);
    }
    return amounts;
  });
}

/**
 * New tariff and total on the invoice and the exact shares on its lines (numerator x days / divisor). Login
 * role: the app role may not update invoice lines (migration 0041), so the school and invoice are filtered here.
 */
export function writeRepricing(
  tx: Tx,
  schoolId: string,
  invoiceId: string,
  priced: { tiers: readonly SubscriptionTier[]; unitPrice: number; total: number },
  share: { numerator: number; divisor: number },
) {
  return asLoginRole(tx, async () => {
    await tx.update(inv).set(priced).where(and(eq(inv.schoolId, schoolId), eq(inv.id, invoiceId)));
    await tx
      .update(l)
      .set({ amount: sql`round(${share.numerator}::numeric * ${l.days} / ${share.divisor}::numeric, 4)` })
      .where(and(eq(l.schoolId, schoolId), eq(l.invoiceId, invoiceId)));
  });
}
