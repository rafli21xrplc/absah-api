/**
 * Workspace billing (BIL): pure rules, docs/prompts.md prompt 4.3.
 * - Per active student per month, every feature included, by tier (SUBSCRIPTION_TIERS): each price is for the
 *   students within its tier. Issued invoices keep their own copy of the tariff.
 * - Pro rata per calendar day: active 10 of 31 days = 10/31 of a student.
 * - Days marked billing_exempt (long year-end break, set by the Absah team) are not billed.
 * - Rounded to the nearest rupiah on the invoice total, never per student.
 */

import { SUBSCRIPTION_TIERS, type SubscriptionTier } from '@absah/contracts';

/** The student-days of an invoice that fall in one tier. */
export interface TierDays {
  from: number;
  upTo: number | null;
  price: number;
  days: number;
}

/**
 * Splits billed student-days over the tiers. A tier holds up to (students x billable days of the month), so the
 * result does not depend on the order of students, and exempt days shrink every tier alike. Unused tiers are left out.
 */
export function tierDays(tiers: readonly SubscriptionTier[], billedDays: number, billableDays: number): TierDays[] {
  let from = 1;
  let below = 0;
  return tiers.flatMap(({ upTo, price }) => {
    const upToHere = upTo === null ? billedDays : Math.min(billedDays, upTo * billableDays);
    const tier = { from, upTo, price, days: upToHere - below };
    below = upToHere;
    from = (upTo ?? 0) + 1;
    return tier.days > 0 ? [tier] : [];
  });
}

/** Rupiah-days (an integer): price x student-days, summed over the tiers. */
export const tieredNumerator = (tiers: readonly SubscriptionTier[], billedDays: number, billableDays: number) =>
  tierDays(tiers, billedDays, billableDays).reduce((n, t) => n + t.price * t.days, 0);

/** One division, one rounding. */
export const tieredTotal = (tiers: readonly SubscriptionTier[], billedDays: number, daysInMonth: number, billableDays: number) =>
  Math.round(tieredNumerator(tiers, billedDays, billableDays) / daysInMonth);

/** One enrollment of a student: inclusive school dates; to null = still enrolled. */
export interface EnrollmentPeriod {
  studentId: string;
  from: string;
  to: string | null;
}

export interface InvoiceLine {
  studentId: string;
  /** Billed days: active, inside the month, not exempt. */
  days: number;
  /** Exact share before rounding (display only; the total is rounded once). */
  amount: number;
}

export interface ComputedInvoice {
  month: string;
  daysInMonth: number;
  /** The first tier's price; the total follows `tiers`. */
  unitPrice: number;
  tiers: readonly SubscriptionTier[];
  exemptDays: number;
  lines: InvoiceLine[];
  billedDays: number;
  total: number;
}

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** "2028-02" -> 29. */
export function daysInMonth(month: string): number {
  const m = MONTH.exec(month);
  if (!m) throw new Error(`invalid month: ${month}`);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]), 0)).getUTCDate();
}

/** First and last date of the month ("2027-01" -> ["2027-01-01", "2027-01-31"]). */
export function monthRange(month: string): [string, string] {
  return [`${month}-01`, `${month}-${String(daysInMonth(month)).padStart(2, '0')}`];
}

/** The month before "2027-01" is "2026-12". */
export function previousMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y ?? 0, (m ?? 1) - 2, 1));
  return d.toISOString().slice(0, 7);
}

/** Day of month (1-based) of a YYYY-MM-DD inside `month`, clamped to the month. */
function dayIndex(date: string, month: string, last: number, edge: 'from' | 'to'): number {
  if (date.slice(0, 7) < month) return edge === 'from' ? 1 : 0;
  if (date.slice(0, 7) > month) return edge === 'from' ? last + 1 : last;
  return Number(date.slice(8, 10));
}

/**
 * The invoice of one school for one month. A student counts once per day however many enrollments
 * cover it (class change, overlapping rows); exempt days outside a student's enrollment change nothing.
 */
export function computeInvoice(enrollments: readonly EnrollmentPeriod[], exemptDays: readonly string[], month: string): ComputedInvoice {
  const last = daysInMonth(month);
  const exempt = new Set(exemptDays.filter((d) => d.slice(0, 7) === month).map((d) => Number(d.slice(8, 10))));
  const daysOf = new Map<string, Set<number>>();
  for (const e of enrollments) {
    const from = dayIndex(e.from, month, last, 'from');
    const to = e.to === null ? last : dayIndex(e.to, month, last, 'to');
    if (from > to) continue;
    const days = daysOf.get(e.studentId) ?? new Set<number>();
    for (let d = from; d <= to; d += 1) if (!exempt.has(d)) days.add(d);
    daysOf.set(e.studentId, days);
  }
  const billed = [...daysOf.entries()].filter(([, days]) => days.size > 0).sort(([a], [b]) => a.localeCompare(b));
  const billedDays = billed.reduce((n, [, days]) => n + days.size, 0);
  const billableDays = last - exempt.size;
  const numerator = tieredNumerator(SUBSCRIPTION_TIERS, billedDays, billableDays);
  // Every student-day carries the same share of the total, whichever tier it happened to fill.
  const lines = billed.map(([studentId, days]) => ({ studentId, days: days.size, amount: (numerator * days.size) / (last * billedDays) }));
  return {
    month,
    daysInMonth: last,
    unitPrice: SUBSCRIPTION_TIERS[0]?.price ?? 0,
    tiers: SUBSCRIPTION_TIERS,
    exemptDays: exempt.size,
    lines,
    billedDays,
    // Integer numerator, one division, one rounding: exact for any realistic school size.
    total: tieredTotal(SUBSCRIPTION_TIERS, billedDays, last, billableDays),
  };
}
