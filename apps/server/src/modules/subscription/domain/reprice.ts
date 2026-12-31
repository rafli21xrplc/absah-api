/**
 * Correction of invoices issued at one price per student (the earlier tariffs): their total moves to the
 * tiered tariff, from their own stored student-days (HARGA-02 4.6, ADR 0007). Waits for an owner decision.
 */
import { SUBSCRIPTION_TIERS } from '@absah/contracts';
import { tieredTotal } from './invoice';

export const REPRICE_FROM: readonly number[] = [10_000, 5_000];

export interface StoredInvoice {
  unitPrice: number;
  daysInMonth: number;
  exemptDays: number;
  studentCount: number;
  billedDays: number;
  total: number;
}

export const billableDays = (invoice: StoredInvoice) => invoice.daysInMonth - invoice.exemptDays;

export const repricedTotal = (invoice: StoredInvoice) => tieredTotal(SUBSCRIPTION_TIERS, invoice.billedDays, invoice.daysInMonth, billableDays(invoice));

/** The stored lines must explain the stored total at its own price; otherwise a person has to look first. */
export function linesMatch(invoice: StoredInvoice, lineDays: readonly number[]): boolean {
  const billed = lineDays.reduce((n, d) => n + d, 0);
  return (
    lineDays.length === invoice.studentCount &&
    billed === invoice.billedDays &&
    billed > 0 &&
    billed <= invoice.studentCount * billableDays(invoice) &&
    Math.round((invoice.unitPrice * billed) / invoice.daysInMonth) === invoice.total
  );
}
