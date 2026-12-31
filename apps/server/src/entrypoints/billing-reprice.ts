// Ops CLI (Absah team only): pnpm --filter @absah/server billing:reprice (--school <id> | --all)
//   [--apply --decision <reference of the owner decision, e.g. K1-2027-01-05>]
// Moves unpaid invoices issued at one price (Rp10.000 or Rp5.000) to the tiered tariff, from their stored
// student-days. Dry run unless --apply, which needs --decision. Paid invoices and invoices with a payable
// VA / QRIS are only listed. Safe to repeat.
// DATABASE_URL must be the owner role (invoice lines and the webhook inbox).
import { parseArgs } from 'node:util';
import { repriceInvoices } from '../modules/subscription';
import { loadConfig } from '../shared/config';
import { initCrypto } from '../shared/crypto';
import { closeDb, initDb } from '../shared/db';

const { values } = parseArgs({ options: { school: { type: 'string' }, all: { type: 'boolean', default: false }, apply: { type: 'boolean', default: false }, decision: { type: 'string' } } });
const decision = values.decision?.trim() ?? '';
if (Boolean(values.school) === values.all || (values.apply && (decision.length < 3 || decision.length > 80))) {
  process.stderr.write('usage: billing:reprice (--school <id> | --all) [--apply --decision <3-80 characters>]\n');
  process.exit(2);
}

const config = loadConfig();
initCrypto(config);
initDb(config);
try {
  const report = await repriceInvoices({
    schoolId: values.school,
    apply: values.apply ? { decision } : undefined,
    onError: (err, invoiceId) => {
      process.stderr.write(`invoice ${invoiceId}: ${err instanceof Error ? err.message : 'unknown error'}\n`);
      process.exitCode = 1;
    },
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} finally {
  await closeDb();
}
