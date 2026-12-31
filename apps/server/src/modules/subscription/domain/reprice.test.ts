import { describe, expect, it } from 'vitest';
import { linesMatch, repricedTotal } from './reprice';

describe('repricing', () => {
  const stored = { unitPrice: 10_000, daysInMonth: 31, exemptDays: 0, studentCount: 2, billedDays: 47, total: 15_161 };

  it('takes the tiered tariff from the stored student-days', () => {
    expect(repricedTotal(stored)).toBe(3790); // 2500 x 47 / 31
    expect(repricedTotal({ ...stored, exemptDays: 14, studentCount: 900, billedDays: 15_300 })).toBe(987_097);
  });

  it('needs the lines to explain the stored total', () => {
    expect(linesMatch(stored, [31, 16])).toBe(true);
    expect(linesMatch(stored, [31, 15])).toBe(false);
    expect(linesMatch(stored, [47])).toBe(false);
    expect(linesMatch({ ...stored, total: 15_000 }, [31, 16])).toBe(false);
    // More student-days than the students could have in the billable days.
    expect(linesMatch({ ...stored, exemptDays: 10 }, [31, 16])).toBe(false);
    expect(linesMatch({ ...stored, studentCount: 0, billedDays: 0, total: 0 }, [])).toBe(false);
  });
});
