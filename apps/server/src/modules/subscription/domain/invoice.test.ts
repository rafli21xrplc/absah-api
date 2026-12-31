import { describe, expect, it } from 'vitest';
import { SUBSCRIPTION_TIERS } from '@absah/contracts';
import { computeInvoice, daysInMonth, monthRange, previousMonth, tierDays, tieredTotal, type EnrollmentPeriod } from './invoice';

const range = (from: string, to: string): string[] => {
  const out: string[] = [];
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
};
const e = (studentId: string, from: string, to: string | null = null): EnrollmentPeriod => ({ studentId, from, to });

/** Hand-counted cases (docs/prompts.md prompt 4.3: 15 cases incl. joiners, leavers, leap February, partial year-end break). */
const CASES: { name: string; month: string; enrollments: EnrollmentPeriod[]; exempt?: string[]; days: number[]; total: number }[] = [
  { name: 'full month of 31 days', month: '2027-01', enrollments: [e('a', '2026-07-13')], days: [31], total: 2_500 },
  { name: 'full month of 30 days', month: '2027-04', enrollments: [e('a', '2026-07-13')], days: [30], total: 2_500 },
  { name: 'active 10 of 31 days (the rule example)', month: '2027-01', enrollments: [e('a', '2026-07-13', '2027-01-10')], days: [10], total: 806 }, // 25000/31 = 806.45
  { name: 'joins mid-month (16th of 31)', month: '2027-01', enrollments: [e('a', '2027-01-16')], days: [16], total: 1_290 }, // 40000/31 = 1290.32
  { name: 'leaves mid-month (until the 15th of 30)', month: '2027-04', enrollments: [e('a', '2026-07-13', '2027-04-15')], days: [15], total: 1_250 },
  { name: 'joins and leaves in the same month', month: '2027-03', enrollments: [e('a', '2027-03-05', '2027-03-09')], days: [5], total: 403 }, // 12500/31 = 403.23
  { name: 'leap February, whole month', month: '2028-02', enrollments: [e('a', '2027-07-12')], days: [29], total: 2_500 },
  { name: 'leap February, joins on the 15th', month: '2028-02', enrollments: [e('a', '2028-02-15')], days: [15], total: 1_293 }, // 37500/29 = 1293.10
  { name: 'non-leap February, 14 of 28 days', month: '2027-02', enrollments: [e('a', '2026-07-13', '2027-02-14')], days: [14], total: 1_250 },
  {
    name: 'year-end break exempt from 21 June (partial month)',
    month: '2027-06',
    enrollments: [e('a', '2026-07-13', '2027-06-30'), e('b', '2026-07-13', '2027-06-30')],
    exempt: range('2027-06-21', '2027-06-30'),
    days: [20, 20],
    total: 3_333, // 100000/30 = 3333.33
  },
  { name: 'whole month exempt (July break)', month: '2027-07', enrollments: [e('a', '2027-07-01')], exempt: range('2027-07-01', '2027-07-11').concat(range('2027-07-12', '2027-07-31')), days: [], total: 0 },
  {
    name: 'exempt days after the student left change nothing',
    month: '2027-06',
    enrollments: [e('a', '2026-07-13', '2027-06-10')],
    exempt: range('2027-06-21', '2027-06-30'),
    days: [10],
    total: 833,
  },
  {
    name: 'class change inside the month counts each day once',
    month: '2027-01',
    enrollments: [e('a', '2026-07-13', '2027-01-12'), e('a', '2027-01-13')],
    days: [31],
    total: 2_500,
  },
  {
    name: 'overlapping enrollments (bad data) are not billed twice',
    month: '2027-01',
    enrollments: [e('a', '2026-07-13', '2027-01-20'), e('a', '2027-01-10')],
    days: [31],
    total: 2_500,
  },
  {
    name: 'rounded on the total, not per student',
    month: '2027-01',
    enrollments: [e('a', '2027-01-31'), e('b', '2027-01-31'), e('c', '2027-01-31')],
    days: [1, 1, 1],
    total: 242, // 7500/31 = 241.94; per student 80.65 -> 81 x 3 would be 243
  },
  { name: 'enrollments outside the month bill nothing', month: '2027-01', enrollments: [e('a', '2026-07-13', '2026-12-20'), e('b', '2027-02-01')], days: [], total: 0 },
];

describe('computeInvoice', () => {
  it.each(CASES)('$name', ({ month, enrollments, exempt = [], days, total }) => {
    const invoice = computeInvoice(enrollments, exempt, month);
    expect(invoice.lines.map((l) => l.days)).toEqual(days);
    expect(invoice.total).toBe(total);
    expect(invoice.billedDays).toBe(days.reduce((a, b) => a + b, 0));
  });

  it('bills 900 students for a full month at Rp1.800.000', () => {
    const enrollments = Array.from({ length: 900 }, (_, i) => e(`s${String(i).padStart(3, '0')}`, '2026-07-13'));
    expect(computeInvoice(enrollments, [], '2027-01').total).toBe(1_800_000);
  });

  it('keeps the exact share per line', () => {
    const [line] = computeInvoice([e('a', '2026-07-13', '2027-01-10')], [], '2027-01').lines;
    expect(line?.amount).toBeCloseTo(806.4516, 4);
  });
});

/** `n` students from the given day of the month to `to` (null = still enrolled). */
const students = (prefix: string, n: number, from = '2026-07-13', to: string | null = null) => Array.from({ length: n }, (_, i) => e(`${prefix}${String(i).padStart(4, '0')}`, from, to));

/** HARGA-02 4.3: the tiered tariff, counted by hand. */
const TIERED: { name: string; month: string; enrollments: EnrollmentPeriod[]; exempt?: string[]; billedDays: number; total: number }[] = [
  { name: '300 students, whole month', month: '2027-01', enrollments: students('a', 300), billedDays: 9_300, total: 750_000 },
  { name: '301 students', month: '2027-01', enrollments: students('a', 301), billedDays: 9_331, total: 752_000 },
  { name: '400 students', month: '2027-01', enrollments: students('a', 400), billedDays: 12_400, total: 950_000 },
  { name: '600 students', month: '2027-01', enrollments: students('a', 600), billedDays: 18_600, total: 1_350_000 },
  { name: '601 students', month: '2027-01', enrollments: students('a', 601), billedDays: 18_631, total: 1_351_500 },
  { name: '900 students', month: '2027-01', enrollments: students('a', 900), billedDays: 27_900, total: 1_800_000 },
  { name: '300 whole month and 100 from the 22nd', month: '2027-01', enrollments: [...students('a', 300), ...students('b', 100, '2027-01-22')], billedDays: 10_300, total: 814_516 },
  { name: '900 students, 14 of 31 days exempt', month: '2027-01', enrollments: students('a', 900), exempt: range('2027-01-01', '2027-01-14'), billedDays: 15_300, total: 987_097 },
  { name: '600 students and one for 10 days, 10 of 30 days exempt', month: '2027-04', enrollments: [...students('a', 600), e('z', '2027-04-21')], exempt: range('2027-04-01', '2027-04-10'), billedDays: 12_010, total: 900_500 },
  { name: '300 seats, one leaver replaced the next day', month: '2027-01', enrollments: [...students('a', 299), e('out', '2026-07-13', '2027-01-15'), e('in', '2027-01-16')], billedDays: 9_300, total: 750_000 },
  { name: 'one student for one day', month: '2027-01', enrollments: [e('a', '2027-01-31')], billedDays: 1, total: 81 },
];

/** Fixed-seed generator, so a failure repeats. */
function random(seed: number) {
  let state = seed;
  return (below: number) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % below;
  };
}

describe('tiered tariff', () => {
  it.each(TIERED)('$name', ({ month, enrollments, exempt = [], billedDays, total }) => {
    const invoice = computeInvoice(enrollments, exempt, month);
    expect(invoice).toMatchObject({ billedDays, total, unitPrice: 2_500, tiers: SUBSCRIPTION_TIERS });
    // What the detail shows and what the lines carry both add up to the total.
    const billable = invoice.daysInMonth - invoice.exemptDays;
    const shown = tierDays(invoice.tiers, billedDays, billable).reduce((n, tier) => n + (tier.price * tier.days) / billable, 0);
    expect(Math.round((shown * billable) / invoice.daysInMonth)).toBe(total);
    expect(Math.round(invoice.lines.reduce((n, l) => n + l.amount, 0))).toBe(total);
  });

  it('splits the student-days into the tiers in use', () => {
    expect(tierDays(SUBSCRIPTION_TIERS, 10_300, 31)).toEqual([
      { from: 1, upTo: 300, price: 2_500, days: 9_300 },
      { from: 301, upTo: 600, price: 2_000, days: 1_000 },
    ]);
    expect(tierDays(SUBSCRIPTION_TIERS, 27_900, 31).map((tier) => [tier.from, tier.upTo, tier.days])).toEqual([
      [1, 300, 9_300],
      [301, 600, 9_300],
      [601, null, 9_300],
    ]);
  });

  it('does not depend on the order of students', () => {
    const pick = random(11);
    const enrollments = [...students('a', 350), ...students('b', 300, '2027-01-12'), ...students('c', 40, '2026-07-13', '2027-01-07')];
    const shuffled = enrollments.map((row) => ({ row, at: pick(1_000_000) })).sort((a, b) => a.at - b.at).map((x) => x.row);
    expect(computeInvoice(shuffled, [], '2027-01')).toEqual(computeInvoice(enrollments, [], '2027-01'));
  });

  it('never exceeds the unprorated price, and never goes down when a student-day is added', () => {
    const pick = random(7);
    for (let run = 0; run < 200; run += 1) {
      const exempt = range('2027-01-01', `2027-01-${String(1 + pick(20)).padStart(2, '0')}`);
      const enrollments = Array.from({ length: 1 + pick(900) }, (_, i) => e(`s${i}`, `2027-01-${String(1 + pick(31)).padStart(2, '0')}`));
      const invoice = computeInvoice(enrollments, exempt, '2027-01');
      const billable = 31 - invoice.exemptDays;
      // T(n) for a whole month equals one billable day per student-day.
      expect(invoice.total).toBeLessThanOrEqual(tieredTotal(SUBSCRIPTION_TIERS, invoice.lines.length, 1, 1));
      expect(tieredTotal(SUBSCRIPTION_TIERS, invoice.billedDays + 1, 31, billable)).toBeGreaterThanOrEqual(invoice.total);
    }
  });

  it.each([
    ['no student-days', [] as EnrollmentPeriod[], [] as string[]],
    ['every day exempt', students('a', 400), range('2027-01-01', '2027-01-31')],
  ])('%s: no lines, total 0', (_, enrollments, exempt) => {
    const invoice = computeInvoice(enrollments, exempt, '2027-01');
    expect(invoice).toMatchObject({ lines: [], billedDays: 0, total: 0 });
    expect(tierDays(invoice.tiers, 0, 31 - invoice.exemptDays)).toEqual([]);
  });
});

describe('month helpers', () => {
  it.each([
    ['2027-01', 31],
    ['2027-02', 28],
    ['2028-02', 29],
    ['2100-02', 28],
    ['2000-02', 29],
    ['2027-04', 30],
  ])('%s has %i days', (month, n) => {
    expect(daysInMonth(month)).toBe(n);
  });

  it('gives ranges and previous months', () => {
    expect(monthRange('2028-02')).toEqual(['2028-02-01', '2028-02-29']);
    expect(previousMonth('2027-01')).toBe('2026-12');
    expect(previousMonth('2027-03')).toBe('2027-02');
  });
});
