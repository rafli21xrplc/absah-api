import { describe, expect, it } from 'vitest';
import { computeInvoice } from './invoice';
import { linesMatch, REPRICE_TO, totalAt } from './reprice';

describe('repricing', () => {
  const stored = { unitPrice: 10_000, daysInMonth: 31, studentCount: 2, billedDays: 47, total: 15_161 };

  it('rounds once on the total, like a new invoice', () => {
    const enrollments = [
      { studentId: 'a', from: '2027-01-01', to: null },
      { studentId: 'b', from: '2027-01-16', to: null },
    ];
    expect(totalAt(REPRICE_TO, 47, 31)).toBe(computeInvoice(enrollments, [], '2027-01').total);
    expect(totalAt(REPRICE_TO, 47, 31)).toBe(7581);
  });

  it('needs the lines to explain the stored total', () => {
    expect(linesMatch(stored, [31, 16])).toBe(true);
    expect(linesMatch(stored, [31, 15])).toBe(false);
    expect(linesMatch(stored, [47])).toBe(false);
    expect(linesMatch({ ...stored, total: 15_000 }, [31, 16])).toBe(false);
  });
});
