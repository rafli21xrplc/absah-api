import { z } from 'zod';
import { InvoiceStatus } from './enums';

/** One step of Absah's tariff: the price per student per month up to `upTo` students (null = the rest). */
export interface SubscriptionTier {
  upTo: number | null;
  price: number;
}

/** Absah's tariff, by tier. Issued invoices keep their own copy, so this may change without touching them. */
export const SUBSCRIPTION_TIERS: readonly SubscriptionTier[] = [
  { upTo: 300, price: 2_500 },
  { upTo: 600, price: 2_000 },
  { upTo: null, price: 1_500 },
];

/** Absah's monthly invoice to a workspace (BIL). Amounts are whole rupiah. */
export const Invoice = z
  .object({
    id: z.uuid(),
    /** YYYY-MM of the billed month. */
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    status: InvoiceStatus,
    total: z.int().nonnegative(),
    /** With tiers on the invoice: the first tier's price, not a multiplier of the total. */
    unitPrice: z.int().positive(),
    daysInMonth: z.int().min(28).max(31),
    /** Days of the month not billed (long year-end break). */
    exemptDays: z.int().nonnegative(),
    studentCount: z.int().nonnegative(),
    /**
     * Sum of billed student-days. On an invoice without tiers: total = round(unitPrice x billedDays / daysInMonth);
     * with tiers see InvoiceDetail.tiers.
     */
    billedDays: z.int().nonnegative(),
    issuedAt: z.iso.datetime(),
    dueOn: z.iso.date(),
    paidAt: z.iso.datetime().nullable(),
  })
  .meta({ id: 'Invoice' });
export type Invoice = z.infer<typeof Invoice>;

/** GET /api/v1/billing/invoices: newest first. */
export const InvoiceList = z.object({ items: z.array(Invoice) }).meta({ id: 'InvoiceList' });
export type InvoiceList = z.infer<typeof InvoiceList>;

/** The part of an invoice charged in one tier. Decimals are for display; only the total is rounded and billed. */
export const InvoiceTier = z
  .object({
    /** First and last student of the tier: 1-300, 301-600, 601-null. */
    from: z.int().positive(),
    upTo: z.int().positive().nullable(),
    price: z.int().positive(),
    /** Student equivalents in this tier (student-days / billable days), 4 decimals, e.g. "32.2581". */
    students: z.string(),
    /** price x students, before the exempt-day factor and rounding, 4 decimals. */
    amount: z.string(),
  })
  .meta({ id: 'InvoiceTier' });
export type InvoiceTier = z.infer<typeof InvoiceTier>;

/** GET /api/v1/billing/invoices/{invoiceId}: the invoice and one line per billed student. */
export const InvoiceDetail = Invoice.extend({
  lines: z.array(
    z.object({
      studentId: z.uuid().nullable(),
      name: z.string().nullable(),
      nisn: z.string().nullable(),
      days: z.int().positive(),
      /** Exact share before rounding, e.g. "3225.8065" (the total is rounded once). */
      amount: z.string(),
    }),
  ),
  /**
   * Used tiers in order; null on invoices issued at one price.
   * total = round(sum(amount) x (daysInMonth - exemptDays) / daysInMonth).
   */
  tiers: z.array(InvoiceTier).nullable().default(null),
}).meta({ id: 'InvoiceDetail' });
export type InvoiceDetail = z.infer<typeof InvoiceDetail>;

export const InvoiceIdParam = z.object({ invoiceId: z.uuid() });
