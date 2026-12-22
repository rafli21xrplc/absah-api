import { schema } from '@absah/db';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { applyPaymentWebhooks, repriceInvoices, type RepriceReport } from '../src/modules/subscription';
import { asLoginRole, getDb, withTenant } from '../src/shared/db';
import { buildTestApp } from './harness';

const t = buildTestApp();
afterAll(() => t.cleanup());

const NOW = new Date('2027-02-10T00:00:00Z');
const PAST = new Date('2027-02-01T00:00:00Z');
const FUTURE = new Date('2027-02-11T00:00:00Z');
const run = uuidv7();
let schoolA: string;
let schoolB: string;
const ids: Record<string, string> = {};
let other: string;

type Status = 'requested' | 'pending' | 'paid' | 'expired' | 'failed';
const tenant = (schoolId: string) => ({ schoolId, userId: null });

/** 31 + 16 days of 31: round(10000 x 47 / 31) = 15161; at 5000 = 7581. */
async function invoice(schoolId: string, month: string, over: Partial<typeof schema.invoices.$inferInsert> = {}) {
  return withTenant(tenant(schoolId), async (tx) => {
    const unitPrice = over.unitPrice ?? 10_000;
    const [row] = await tx
      .insert(schema.invoices)
      .values({ schoolId, month, daysInMonth: 31, unitPrice, exemptDays: 0, studentCount: 2, billedDays: 47, total: Math.round((unitPrice * 47) / 31), dueOn: '2027-02-15', ...over })
      .returning();
    const id = row?.id ?? '';
    await tx.insert(schema.invoiceLines).values([31, 16].map((days) => ({ schoolId, invoiceId: id, days, amount: ((unitPrice * days) / 31).toFixed(4) })));
    return id;
  });
}

async function payment(schoolId: string, invoiceId: string, status: Status, expiresAt: Date | null = null) {
  const providerRef = status === 'requested' ? null : `ref-${uuidv7()}`;
  await withTenant(tenant(schoolId), (tx) => tx.insert(schema.payments).values({ schoolId, invoiceId, provider: 'fake', method: 'va', status, amount: 15_161, providerRef, expiresAt }));
  return providerRef ?? '';
}

const announce = (providerRef: string, amount: number) =>
  getDb()
    .db.insert(schema.inboxWebhooks)
    .values({ provider: 'payment:fake', externalId: `${providerRef}-${run}`, payload: { providerRef, providerTxnId: uuidv7(), status: 'paid', amount, at: NOW.toISOString() } });

async function snapshot(schoolId: string) {
  return withTenant(tenant(schoolId), async (tx) => ({
    invoices: await tx.select().from(schema.invoices).orderBy(asc(schema.invoices.month)),
    lines: await tx.select().from(schema.invoiceLines).orderBy(asc(schema.invoiceLines.id)),
    payments: await tx.select().from(schema.payments).orderBy(asc(schema.payments.id)),
  }));
}

const audits = () =>
  getDb()
    .db.select()
    .from(schema.auditLogs)
    .where(and(inArray(schema.auditLogs.schoolId, [schoolA, schoolB]), eq(schema.auditLogs.action, 'billing.invoice_repriced')));

const byInvoice = (rows: { invoiceId: string }[]) => rows.map((r) => r.invoiceId).sort();
const only = (...keys: string[]) => keys.map((k) => ids[k] ?? '').sort();

beforeAll(async () => {
  [schoolA, schoolB] = await Promise.all([t.school('smp', 'SMP Ulang A'), t.school('smp', 'SMP Ulang B')]);
  const months: [string, Partial<typeof schema.invoices.$inferInsert>?][] = [
    ['unpaid'],
    ['expired'],
    ['paid', { status: 'paid', paidAt: PAST }],
    ['void', { status: 'void' }],
    ['requested'],
    ['open'],
    ['under'],
    ['unapplied'],
    ['five', { unitPrice: 5_000 }],
    ['broken', { total: 15_000 }],
  ];
  for (const [i, [key, over]] of months.entries()) ids[key] = await invoice(schoolA, `2026-${String(i + 1).padStart(2, '0')}`, over);
  const id = (key: string) => ids[key] ?? '';
  await payment(schoolA, id('expired'), 'pending', PAST);
  await payment(schoolA, id('expired'), 'failed');
  await payment(schoolA, id('paid'), 'paid');
  await payment(schoolA, id('requested'), 'requested');
  await payment(schoolA, id('open'), 'pending', FUTURE);
  await announce(await payment(schoolA, id('under'), 'expired', PAST), 10_000);
  await announce(await payment(schoolA, id('unapplied'), 'pending', PAST), 15_161);
  other = await invoice(schoolB, '2026-01');
});

describe('billing:reprice', () => {
  let dry: RepriceReport;

  it('reports without writing anything by default', async () => {
    const before = await snapshot(schoolA);
    dry = await repriceInvoices({ schoolId: schoolA, now: NOW });
    expect(dry.mode).toBe('dry_run');
    expect(byInvoice(dry.repriced)).toEqual(only('unpaid', 'expired'));
    expect(dry.repriced[0]).toMatchObject({ school: 'SMP Ulang A', billedDays: 47, oldTotal: 15_161, newTotal: 7581 });
    expect(byInvoice(dry.moneyReceived)).toEqual(only('paid', 'under', 'unapplied'));
    const money = (key: string) => dry.moneyReceived.find((r) => r.invoiceId === ids[key]);
    expect(money('paid')).toMatchObject({ status: 'paid', received: 15_161, difference: 7580 });
    expect(money('under')).toMatchObject({ status: 'money_received', received: 10_000, difference: 2419 });
    expect(money('unapplied')).toMatchObject({ status: 'money_received', received: 15_161 });
    expect(Object.fromEntries(dry.skipped.map((r) => [r.invoiceId, r.reason]))).toEqual({
      [ids.requested ?? '']: 'payment_opening',
      [ids.open ?? '']: 'payment_open',
      [ids.broken ?? '']: 'lines_mismatch',
    });
    expect(dry.voidUntouched).toBe(1);
    expect(await snapshot(schoolA)).toEqual(before);
    expect(await audits()).toHaveLength(0);
  });

  it('changes only unpaid invoices of that school, keeps number and month, and audits', async () => {
    const before = await snapshot(schoolA);
    const beforeB = await snapshot(schoolB);
    const applied = await repriceInvoices({ schoolId: schoolA, apply: true, now: NOW });
    expect(applied).toEqual({ ...dry, mode: 'applied' });

    const after = await snapshot(schoolA);
    const changed = only('unpaid', 'expired');
    for (const inv of after.invoices) {
      const old = before.invoices.find((i) => i.id === inv.id);
      expect(inv).toEqual(changed.includes(inv.id) ? { ...old, unitPrice: 5_000, total: 7581 } : old);
    }
    for (const id of changed) {
      const lines = after.lines.filter((l) => l.invoiceId === id);
      expect(lines.map((l) => l.amount).sort()).toEqual(['2580.6452', '5000.0000']);
      expect(Math.round(lines.reduce((n, l) => n + Number(l.amount), 0))).toBe(7581);
    }
    expect(after.lines.filter((l) => !changed.includes(l.invoiceId))).toEqual(before.lines.filter((l) => !changed.includes(l.invoiceId)));
    expect(after.payments).toEqual(before.payments);
    expect(await snapshot(schoolB)).toEqual(beforeB);

    const log = await audits();
    expect(log.map((a) => a.entityId).sort()).toEqual(changed);
    expect(log[0]).toMatchObject({ schoolId: schoolA, actorUserId: null, before: { unitPrice: 10_000, total: 15_161 }, after: { unitPrice: 5_000, total: 7581 } });
  });

  it('does nothing more when repeated, and --all reaches the other school', async () => {
    const before = await snapshot(schoolA);
    const again = await repriceInvoices({ schoolId: schoolA, apply: true, now: NOW });
    expect(again.repriced).toEqual([]);
    expect(await snapshot(schoolA)).toEqual(before);
    expect(await audits()).toHaveLength(2);

    // Without --school: every school. Other test files' schools may be in the report too.
    const all = await repriceInvoices({ now: NOW });
    expect(all.repriced.map((r) => r.invoiceId)).toContain(other);
  });

  it('waits for a payment being requested and then leaves the invoice alone', async () => {
    const id = await invoice(schoolB, '2026-02');
    let release = () => {};
    let locked = () => {};
    const isLocked = new Promise<void>((resolve) => (locked = resolve));
    const gate = new Promise<void>((resolve) => (release = resolve));
    // Like requestPayment: invoice locked, attempt inserted, not yet committed.
    const request = withTenant(tenant(schoolB), async (tx) => {
      await tx.select().from(schema.invoices).where(eq(schema.invoices.id, id)).for('update');
      await tx.insert(schema.payments).values({ schoolId: schoolB, invoiceId: id, provider: 'fake', method: 'va', amount: 15_161 });
      locked();
      await gate;
    });
    await isLocked;
    const reprice = repriceInvoices({ schoolId: schoolB, apply: true, now: NOW });
    await new Promise((resolve) => setTimeout(resolve, 300));
    release();
    const [, report] = await Promise.all([request, reprice]);
    expect(report.skipped).toMatchObject([{ invoiceId: id, reason: 'payment_opening' }]);
    expect(byInvoice(report.repriced)).toEqual([other]);
  });

  it('waits for a payment being applied and then reports the money', async () => {
    const id = await invoice(schoolB, '2026-03');
    await payment(schoolB, id, 'pending', PAST);
    let release = () => {};
    let locked = () => {};
    const isLocked = new Promise<void>((resolve) => (locked = resolve));
    const gate = new Promise<void>((resolve) => (release = resolve));
    // Like bil.apply-payments: payment locked first, then the invoice marked paid.
    const apply = withTenant(tenant(schoolB), async (tx) => {
      await tx.select().from(schema.payments).where(eq(schema.payments.invoiceId, id)).for('update');
      locked();
      await gate;
      await tx.update(schema.payments).set({ status: 'paid' }).where(eq(schema.payments.invoiceId, id));
      await tx.update(schema.invoices).set({ status: 'paid', paidAt: NOW }).where(eq(schema.invoices.id, id));
    });
    await isLocked;
    const reprice = repriceInvoices({ schoolId: schoolB, apply: true, now: NOW });
    await new Promise((resolve) => setTimeout(resolve, 300));
    release();
    const [, report] = await Promise.all([apply, reprice]);
    expect(report.moneyReceived).toMatchObject([{ invoiceId: id, status: 'paid', received: 15_161 }]);
  });

  it('lists a repriced invoice that later receives more than its total, without changing anything', async () => {
    const id = await invoice(schoolB, '2026-04');
    const providerRef = await payment(schoolB, id, 'pending', PAST);
    expect((await repriceInvoices({ schoolId: schoolB, apply: true, now: NOW })).repriced.map((r) => r.invoiceId)).toContain(id);
    const listed = async () => (await repriceInvoices({ schoolId: schoolB, now: NOW })).overpaid.filter((r) => r.invoiceId === id);
    expect(await listed()).toEqual([]);

    // The old VA is paid after all: first only in the inbox, then applied by bil.apply-payments.
    await announce(providerRef, 15_161);
    expect(await listed()).toMatchObject([{ month: '2026-04', status: 'issued', total: 7581, received: 15_161, excess: 7580 }]);
    await applyPaymentWebhooks(t.paymentProvider, NOW);
    const before = await snapshot(schoolB);
    expect(await listed()).toMatchObject([{ status: 'paid', total: 7581, received: 15_161, excess: 7580 }]);
    expect(await snapshot(schoolB)).toEqual(before);
  });

  it('refuses an unknown school', async () => {
    await expect(repriceInvoices({ schoolId: uuidv7() })).rejects.toThrow('school not found');
  });
});

describe('asLoginRole', () => {
  const currentUser = async (tx: Parameters<Parameters<typeof withTenant>[1]>[0]) => (await tx.execute<{ u: string }>(sql`select current_user as u`)).rows[0]?.u;

  it.each([
    ['a thrown error', () => Promise.reject(new Error('boom'))],
    ['a failed statement', null],
  ])('is back on the app role after %s that the caller catches', async (_, fail) => {
    await withTenant(tenant(schoolA), async (tx) => {
      await expect(asLoginRole(tx, fail ?? (() => tx.execute(sql`select 1 / 0`)))).rejects.toThrow();
      expect(await currentUser(tx)).toBe('absah_app');
    });
  });

  it('runs fn as the login role and switches back', async () => {
    await withTenant(tenant(schoolA), async (tx) => {
      expect(await asLoginRole(tx, () => currentUser(tx))).not.toBe('absah_app');
      expect(await currentUser(tx)).toBe('absah_app');
    });
  });
});
