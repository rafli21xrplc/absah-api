/**
 * One-off correction (owner decision, 22 Dec 2026): invoices issued at Rp10.000 per student become
 * Rp5.000. Not the tariff itself (invoice.ts); both numbers stay fixed even if the tariff moves.
 */
export const REPRICE_FROM = 10_000;
export const REPRICE_TO = 5_000;

export interface StoredInvoice {
  unitPrice: number;
  daysInMonth: number;
  studentCount: number;
  billedDays: number;
  total: number;
}

/** Same rule as computeInvoice: one division, one rounding, on the invoice total. */
export const totalAt = (unitPrice: number, billedDays: number, daysInMonth: number) => Math.round((unitPrice * billedDays) / daysInMonth);

/** The stored lines must explain the stored total; otherwise a person has to look first. */
export function linesMatch(invoice: StoredInvoice, lineDays: readonly number[]): boolean {
  const billed = lineDays.reduce((n, d) => n + d, 0);
  return lineDays.length === invoice.studentCount && billed === invoice.billedDays && totalAt(invoice.unitPrice, billed, invoice.daysInMonth) === invoice.total;
}
