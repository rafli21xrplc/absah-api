import { SUBSCRIPTION_TIERS, type SubscriptionTier } from '@absah/contracts';
import type { Tx } from '@absah/db';
import { audit } from '../../../shared/audit';
import { withPlatform, withTenant } from '../../../shared/db';
import { tieredNumerator } from '../domain/invoice';
import { billableDays, linesMatch, REPRICE_FROM, repricedTotal } from '../domain/reprice';
import { announcedMoney, invoicesByTariff, lineDays, repriceInvoiceRow, repricePayments, repriceSchools, writeRepricing } from '../infrastructure/reprice-repo';

interface Ref {
  schoolId: string;
  school: string;
  invoiceId: string;
  month: string;
}

export type SkipReason =
  /** Issued at a price this correction does not know. */
  | 'unexpected_price'
  /** A VA / QRIS is still being opened by the worker. */
  | 'payment_opening'
  /** A VA / QRIS at the old amount is still payable until openUntil. */
  | 'payment_open'
  /** Stored lines do not explain the stored total. */
  | 'lines_mismatch'
  /** Unexpected error; the invoice is unchanged. */
  | 'error';

export interface RepriceReport {
  mode: 'dry_run' | 'applied';
  /** The tariff the invoices move to. */
  tiers: readonly SubscriptionTier[];
  /** Changed (applied) or would change (dry run). */
  repriced: (Ref & { billedDays: number; oldUnitPrice: number; oldTotal: number; newTotal: number })[];
  /** Money already received: never changed. difference = received - newTotal (credit / refund, owner decides). */
  moneyReceived: (Ref & { status: string; oldTotal: number; newTotal: number; received: number; difference: number })[];
  skipped: (Ref & { reason: SkipReason; oldTotal?: number; openUntil?: string })[];
  voidUntouched: number;
  /**
   * Tiered invoices that received more than their total, e.g. an old VA paid after the
   * repricing. List only: nothing is changed (credit / refund, owner decides).
   */
  overpaid: (Ref & { status: string; total: number; received: number; excess: number })[];
}

type Outcome =
  | { kind: 'repriced'; row: Pick<RepriceReport['repriced'][number], 'billedDays' | 'oldUnitPrice' | 'oldTotal' | 'newTotal'> }
  | { kind: 'moneyReceived'; row: Pick<RepriceReport['moneyReceived'][number], 'status' | 'oldTotal' | 'newTotal' | 'received' | 'difference'> }
  | { kind: 'skipped'; row: Pick<RepriceReport['skipped'][number], 'reason' | 'oldTotal' | 'openUntil'> }
  | null;

/** Money received on an invoice: per charge the larger of what was recorded paid and what was announced. */
async function moneyOf(tx: Tx, attempts: Awaited<ReturnType<typeof repricePayments>>): Promise<number[]> {
  const charges = attempts.flatMap((a) => (a.providerRef ? [{ id: a.id, provider: a.provider, providerRef: a.providerRef }] : []));
  const announced = await announcedMoney(tx, charges);
  const byId = new Map(charges.map((c, i) => [c.id, announced[i] ?? null]));
  return attempts.flatMap((a) => {
    const seen = byId.get(a.id) ?? null;
    if (a.status === 'paid') return [Math.max(a.amount, seen ?? 0)];
    return seen === null ? [] : [seen];
  });
}

/** Read only. */
async function overpaidOne(tx: Tx, invoiceId: string): Promise<Pick<RepriceReport['overpaid'][number], 'status' | 'total' | 'received' | 'excess'> | null> {
  const invoice = await repriceInvoiceRow(tx, invoiceId, false);
  if (!invoice) return null;
  const received = (await moneyOf(tx, await repricePayments(tx, invoiceId, false))).reduce((n, a) => n + a, 0);
  return received > invoice.total ? { status: invoice.status, total: invoice.total, received, excess: received - invoice.total } : null;
}

/** The owner decision an applied change rests on; kept in the audit log. */
export interface RepriceApproval {
  decision: string;
}

/** One invoice, one transaction. With apply, the payments and the invoice stay locked until commit. */
async function repriceOne(tx: Tx, schoolId: string, invoiceId: string, apply: RepriceApproval | undefined, now: Date): Promise<Outcome> {
  // Lock order as in bil.apply-payments (payment, then invoice), so the two cannot deadlock.
  if (apply) await repricePayments(tx, invoiceId, true);
  const invoice = await repriceInvoiceRow(tx, invoiceId, apply !== undefined);
  if (!invoice || invoice.tiers || invoice.status === 'void') return null;
  // Read again after the invoice lock: POST .../payments may have added an attempt while we waited.
  const attempts = await repricePayments(tx, invoiceId, false);
  const newTotal = repricedTotal(invoice);
  const { total: oldTotal, unitPrice: oldUnitPrice } = invoice;

  const money = await moneyOf(tx, attempts);
  if (invoice.status === 'paid' || money.length > 0) {
    const received = money.length > 0 ? money.reduce((n, a) => n + a, 0) : oldTotal;
    const status = invoice.status === 'paid' ? 'paid' : 'money_received';
    return { kind: 'moneyReceived', row: { status, oldTotal, newTotal, received, difference: received - newTotal } };
  }

  if (!REPRICE_FROM.includes(oldUnitPrice)) return { kind: 'skipped', row: { reason: 'unexpected_price', oldTotal } };
  if (attempts.some((a) => a.status === 'requested')) return { kind: 'skipped', row: { reason: 'payment_opening', oldTotal } };
  // A pending charge past expires_at reads expired everywhere (application/payments.ts).
  const open = attempts.find((a) => a.status === 'pending' && !(a.expiresAt && a.expiresAt <= now));
  if (open) return { kind: 'skipped', row: { reason: 'payment_open', oldTotal, openUntil: open.expiresAt?.toISOString() } };

  const days = (await lineDays(tx, invoiceId)).map((r) => r.days);
  if (!linesMatch(invoice, days)) return { kind: 'skipped', row: { reason: 'lines_mismatch', oldTotal } };

  if (apply) {
    const priced = { tiers: SUBSCRIPTION_TIERS, unitPrice: SUBSCRIPTION_TIERS[0]?.price ?? 0, total: newTotal };
    const share = { numerator: tieredNumerator(SUBSCRIPTION_TIERS, invoice.billedDays, billableDays(invoice)), divisor: invoice.daysInMonth * invoice.billedDays };
    await writeRepricing(tx, schoolId, invoiceId, priced, share);
    await audit(tx, { schoolId, actorUserId: null, requestId: null, ip: null }, 'billing.invoice_repriced', { type: 'invoice', id: invoiceId }, {
      before: { unitPrice: oldUnitPrice, total: oldTotal },
      after: { ...priced, decision: apply.decision },
    });
  }
  return { kind: 'repriced', row: { billedDays: invoice.billedDays, oldUnitPrice, oldTotal, newTotal } };
}

/**
 * Ops (Absah team): billing:reprice. Dry run unless apply. Safe to repeat: a repriced invoice
 * carries its tariff and is left alone. Reads and audit run under the school's RLS (withTenant).
 */
export async function repriceInvoices(options: { schoolId?: string; apply?: RepriceApproval; now?: Date; onError?: (err: unknown, invoiceId: string) => void } = {}): Promise<RepriceReport> {
  const { schoolId, apply, now = new Date() } = options;
  const report: RepriceReport = { mode: apply ? 'applied' : 'dry_run', tiers: SUBSCRIPTION_TIERS, repriced: [], moneyReceived: [], skipped: [], voidUntouched: 0, overpaid: [] };
  // withPlatform: an ops command that lists schools across tenants; each invoice runs in withTenant.
  const schools = await withPlatform((tx) => repriceSchools(tx, schoolId));
  if (schoolId && schools.length === 0) throw new Error(`school not found: ${schoolId}`);
  for (const school of schools) {
    const tenant = { schoolId: school.id, userId: null };
    for (const invoice of await withTenant(tenant, (tx) => invoicesByTariff(tx, false))) {
      const ref: Ref = { schoolId: school.id, school: school.name, invoiceId: invoice.id, month: invoice.month };
      if (invoice.status === 'void') {
        report.voidUntouched += 1;
        continue;
      }
      try {
        const outcome = await withTenant(tenant, (tx) => repriceOne(tx, school.id, invoice.id, apply, now));
        if (outcome?.kind === 'repriced') report.repriced.push({ ...ref, ...outcome.row });
        else if (outcome?.kind === 'moneyReceived') report.moneyReceived.push({ ...ref, ...outcome.row });
        else if (outcome) report.skipped.push({ ...ref, ...outcome.row });
      } catch (err) {
        options.onError?.(err, invoice.id);
        report.skipped.push({ ...ref, reason: 'error' });
      }
    }
    for (const invoice of await withTenant(tenant, (tx) => invoicesByTariff(tx, true))) {
      const over = await withTenant(tenant, (tx) => overpaidOne(tx, invoice.id));
      if (over) report.overpaid.push({ schoolId: school.id, school: school.name, invoiceId: invoice.id, month: invoice.month, ...over });
    }
  }
  return report;
}
