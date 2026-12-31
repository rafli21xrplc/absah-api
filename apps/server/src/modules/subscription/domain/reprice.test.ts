import { describe, expect, it } from 'vitest';
import { linesMatch, REPRICE_TO, totalAt } from './reprice';

describe('repricing', () => {
  const stored = { unitPrice: 10_000, daysInMonth: 31, studentCount: 2, billedDays: 47, total: 15_161 };

  it('rounds once on the total', () => {
    expect(totalAt(REPRICE_TO, 47, 31)).toBe(7581);
  });

  it('needs the lines to explain the stored total', () => {
    expect(linesMatch(stored, [31, 16])).toBe(true);
    expect(linesMatch(stored, [31, 15])).toBe(false);
    expect(linesMatch(stored, [47])).toBe(false);
    expect(linesMatch({ ...stored, total: 15_000 }, [31, 16])).toBe(false);
  });
});
