import type { InvoiceDetail, InvoiceList } from '@absah/contracts';
import { schema } from '@absah/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { issueDueInvoices, issueInvoiceForSchool, setBillingExempt } from '../src/modules/subscription';
import { withTenant } from '../src/shared/db';
import { buildTestApp, enableTotp, signIn, type Agent } from './harness';

const t = buildTestApp();
afterAll(() => t.cleanup());

let school: string;
let other: string;
let admin: Agent;
let kepsek: Agent;
let guru: Agent;
// 07.00 WIB on 1 February 2027: the job issues January.
const FEB_1 = new Date('2027-02-01T00:00:00Z');
const bodyOf = <T>(res: { body: unknown }) => res.body as T;
const get = (agent: Agent, path: string) => agent.get(`/api/v1${path}`).set('X-School-Id', school);

/**
 * January 2027 (31 days), counted by hand:
 * ANI whole month 31; BUDI joins 16 Jan 16; CITRA leaves after 10 Jan 10;
 * DEDI changes rombel on 13 Jan (two enrollments) 31; EKA left in December 0.
 * total = round(2500 x 88 / 31) = round(7096.77) = 7097 (all within the first tier).
 */
const STUDENTS: [string, [string, string | null][]][] = [
  ['ANI', [['2026-07-13', null]]],
  ['BUDI', [['2027-01-16', null]]],
  ['CITRA', [['2026-07-13', '2027-01-10']]],
  [
    'DEDI',
    [
      ['2026-07-13', '2027-01-12'],
      ['2027-01-13', null],
    ],
  ],
  ['EKA', [['2026-07-13', '2026-12-18']]],
];

beforeAll(async () => {
  [school, other] = await Promise.all([t.school('smp', 'SMP Tagihan'), t.school('smp', 'SMP Lain')]);
  const [a, k, g] = await Promise.all([t.staff('Admin Tagihan'), t.staff('Kepsek Tagihan'), t.staff('Guru Tagihan')]);
  await t.member(school, a.id, 'admin');
  await t.member(school, k.id, 'kepsek');
  await t.member(school, g.id, 'guru');
  [admin, kepsek, guru] = [t.agent(), t.agent(), t.agent()];
  await signIn(admin, a.email).expect(200);
  await enableTotp(admin);
  await signIn(kepsek, k.email).expect(200);
  await signIn(guru, g.email).expect(200);

  await withTenant({ schoolId: school, userId: null }, async (tx) => {
    const [year] = await tx.insert(schema.academicYears).values({ schoolId: school, name: '2026/2027', startsOn: '2026-07-13', endsOn: '2027-06-30', isActive: true }).returning();
    const academicYearId = year?.id ?? '';
    const [a7, b7] = await tx
      .insert(schema.classes)
      .values([
        { schoolId: school, academicYearId, name: 'VII A', grade: 7 },
        { schoolId: school, academicYearId, name: 'VII B', grade: 7 },
      ])
      .returning();
    for (const [n, [name, periods]] of STUDENTS.entries()) {
      const [s] = await tx.insert(schema.students).values({ schoolId: school, name: `${name} TAGIHAN`, nisn: `009900000${n}` }).returning();
      for (const [i, [startsOn, endsOn]] of periods.entries()) {
        await tx.insert(schema.enrollments).values({
          schoolId: school,
          studentId: s?.id ?? '',
          classId: (i === 0 ? a7 : b7)?.id ?? '',
          academicYearId,
          startsOn,
          endsOn,
          status: endsOn ? (periods.length > 1 ? 'class_changed' : 'left') : 'active',
        });
      }
    }
  });
});

describe('bil.issue-invoices', () => {
  it('issues last month on the 1st, matching the hand count, once', async () => {
    const result = await issueDueInvoices(FEB_1);
    expect(result.month).toBe('2027-01');
    // Again (days 2-7 catch-up, or a retried job): nothing new for this school.
    expect(await issueInvoiceForSchool(school, '2027-01', FEB_1)).toBeNull();

    const list = bodyOf<InvoiceList>(await get(admin, '/billing/invoices').expect(200));
    expect(list.items).toHaveLength(1);
    expect(list.items[0]).toMatchObject({ month: '2027-01', unitPrice: 2_500, total: 7_097, status: 'issued', studentCount: 4, billedDays: 88, daysInMonth: 31, exemptDays: 0, dueOn: '2027-02-15', paidAt: null });
  });

  it('shows one line per billed student with the exact share', async () => {
    const [invoice] = bodyOf<InvoiceList>(await get(kepsek, '/billing/invoices').expect(200)).items;
    const detail = bodyOf<InvoiceDetail>(await get(kepsek, `/billing/invoices/${invoice?.id}`).expect(200));
    expect(detail.lines.map((l) => [l.name, l.days, l.amount])).toEqual([
      ['ANI TAGIHAN', 31, '2500.0000'],
      ['BUDI TAGIHAN', 16, '1290.3226'],
      ['CITRA TAGIHAN', 10, '806.4516'],
      ['DEDI TAGIHAN', 31, '2500.0000'],
    ]);
    // 88 student-days over 31 billable days, all in the first tier.
    expect(detail.tiers).toEqual([{ from: 1, upTo: 300, price: 2_500, students: '2.8387', amount: '7096.7742' }]);
  });

  it('does not bill the long year-end break marked by the Absah team', async () => {
    expect(await setBillingExempt(school, '2027-06-21', '2027-06-30', 'Libur akhir tahun ajaran', true)).toBe(10);
    // ANI, BUDI, DEDI: 20 of 30 days each -> round(2500 x 60 / 30) = 5000.
    expect(await issueInvoiceForSchool(school, '2027-06', new Date('2027-07-01T00:00:00Z'))).toMatchObject({ total: 5_000 });
    const june = bodyOf<InvoiceList>(await get(admin, '/billing/invoices').expect(200)).items.find((i) => i.month === '2027-06');
    expect(june).toMatchObject({ exemptDays: 10, billedDays: 60, studentCount: 3 });
  });

  it('leaves a month issued at the old tariff as it is when issued again', async () => {
    const studentId = await withTenant({ schoolId: school, userId: null }, async (tx) => {
      const [student] = await tx.select({ id: schema.students.id }).from(schema.students).limit(1);
      const [old] = await tx
        .insert(schema.invoices)
        .values({ schoolId: school, month: '2026-12', daysInMonth: 31, unitPrice: 10_000, exemptDays: 0, studentCount: 1, billedDays: 31, total: 10_000, dueOn: '2027-01-15' })
        .returning();
      await tx.insert(schema.invoiceLines).values({ schoolId: school, invoiceId: old?.id ?? '', studentId: student?.id ?? '', days: 31, amount: '10000.0000' });
      return student?.id;
    });

    // December has billable students, so only the (school, month) guard stops a second invoice.
    expect(await issueInvoiceForSchool(school, '2026-12', new Date('2027-01-07T00:00:00Z'))).toBeNull();

    const december = bodyOf<InvoiceList>(await get(admin, '/billing/invoices').expect(200)).items.filter((i) => i.month === '2026-12');
    expect(december).toHaveLength(1);
    expect(december[0]).toMatchObject({ unitPrice: 10_000, total: 10_000, billedDays: 31, studentCount: 1 });
    const detail = bodyOf<InvoiceDetail>(await get(admin, `/billing/invoices/${december[0]?.id}`).expect(200));
    expect(detail.tiers).toBeNull();
    expect(detail.lines.map((l) => [l.studentId, l.days, l.amount])).toEqual([[studentId, 31, '10000.0000']]);
  });

  it('shows the tariff stored on the invoice, not today\'s', async () => {
    const [own] = await withTenant({ schoolId: school, userId: null }, (tx) =>
      tx
        .insert(schema.invoices)
        .values({ schoolId: school, month: '2026-10', daysInMonth: 31, unitPrice: 4_000, tiers: [{ upTo: 1, price: 4_000 }, { upTo: null, price: 3_000 }], exemptDays: 0, studentCount: 2, billedDays: 62, total: 7_000, dueOn: '2026-11-15' })
        .returning(),
    );
    const detail = bodyOf<InvoiceDetail>(await get(admin, `/billing/invoices/${own?.id}`).expect(200));
    expect(detail.tiers).toEqual([
      { from: 1, upTo: 1, price: 4_000, students: '1.0000', amount: '4000.0000' },
      { from: 2, upTo: null, price: 3_000, students: '1.0000', amount: '3000.0000' },
    ]);
    // Another school's admin cannot open it.
    const stranger = await t.staff('Admin Sekolah Lain');
    await t.member(other, stranger.id, 'kepsek');
    const agent = t.agent();
    await signIn(agent, stranger.email).expect(200);
    await agent.get(`/api/v1/billing/invoices/${own?.id}`).set('X-School-Id', other).expect(404);
  });

  it('issues a school above 300 students once, even when two runs meet', async () => {
    const big = await t.school('smp', 'SMP Besar');
    await withTenant({ schoolId: big, userId: null }, async (tx) => {
      const [year] = await tx.insert(schema.academicYears).values({ schoolId: big, name: '2026/2027', startsOn: '2026-07-13', endsOn: '2027-06-30', isActive: true }).returning();
      const [cls] = await tx.insert(schema.classes).values({ schoolId: big, academicYearId: year?.id ?? '', name: 'VII A', grade: 7 }).returning();
      const rows = await tx.insert(schema.students).values(Array.from({ length: 400 }, (_, i) => ({ schoolId: big, name: `SISWA ${i}` }))).returning();
      await tx.insert(schema.enrollments).values(rows.map((s) => ({ schoolId: big, studentId: s.id, classId: cls?.id ?? '', academicYearId: year?.id ?? '', startsOn: '2026-07-13', status: 'active' as const })));
    });
    const runs = await Promise.all([issueInvoiceForSchool(big, '2027-01', FEB_1), issueInvoiceForSchool(big, '2027-01', FEB_1)]);
    expect(runs.filter(Boolean)).toMatchObject([{ total: 950_000 }]);

    const boss = await t.staff('Kepsek Besar');
    await t.member(big, boss.id, 'kepsek');
    const agent = t.agent();
    await signIn(agent, boss.email).expect(200);
    const list = bodyOf<InvoiceList>(await agent.get('/api/v1/billing/invoices').set('X-School-Id', big).expect(200));
    expect(list.items).toMatchObject([{ total: 950_000, unitPrice: 2_500, studentCount: 400, billedDays: 12_400 }]);
    expect(list.items[0]).not.toHaveProperty('tiers');
    const detail = bodyOf<InvoiceDetail>(await agent.get(`/api/v1/billing/invoices/${list.items[0]?.id}`).set('X-School-Id', big).expect(200));
    expect(detail.tiers).toEqual([
      { from: 1, upTo: 300, price: 2_500, students: '300.0000', amount: '750000.0000' },
      { from: 301, upTo: 600, price: 2_000, students: '100.0000', amount: '200000.0000' },
    ]);
    expect(detail.lines).toHaveLength(400);
    expect(new Set(detail.lines.map((l) => l.amount))).toEqual(new Set(['2375.0000']));
  });

  it('issues nothing for a school without students', async () => {
    expect(await issueInvoiceForSchool(other, '2027-01', FEB_1)).toBeNull();
  });
});

describe('GET /billing/invoices', () => {
  it('is for the admin and kepala sekolah only', async () => {
    await get(guru, '/billing/invoices').expect(403);
  });

  it('answers 404 for an unknown invoice or a malformed id', async () => {
    await get(admin, '/billing/invoices/0190a000-0000-7000-8000-000000000000').expect(404);
    await get(admin, '/billing/invoices/nope').expect(400);
  });
});
