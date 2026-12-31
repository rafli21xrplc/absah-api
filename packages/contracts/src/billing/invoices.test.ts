import { describe, expect, it } from 'vitest';
import { InvoiceDetail } from './invoices';

const detail = {
  id: '0190a000-0000-7000-8000-000000000001',
  month: '2027-01',
  status: 'issued',
  total: 752_000,
  unitPrice: 2_500,
  daysInMonth: 31,
  exemptDays: 0,
  studentCount: 301,
  billedDays: 9_331,
  issuedAt: '2027-02-01T00:00:00.000Z',
  dueOn: '2027-02-15',
  paidAt: null,
  lines: [],
};

describe('InvoiceDetail', () => {
  it('reads an answer without tiers (an older API) as null', () => {
    expect(InvoiceDetail.parse(detail).tiers).toBeNull();
  });

  it('is still read by the previous schema when tiers are present', () => {
    const tiers = [{ from: 1, upTo: 300, price: 2_500, students: '300.0000', amount: '750000.0000' }];
    expect(InvoiceDetail.parse({ ...detail, tiers }).tiers).toEqual(tiers);
    expect(InvoiceDetail.omit({ tiers: true }).parse({ ...detail, tiers })).toEqual(detail);
  });
});
