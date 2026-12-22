// Ops CLI (Absah team only): pnpm --filter @absah/server billing:reprice (--school <id> | --all) [--apply]
// Reprices unpaid invoices issued at Rp10.000 to Rp5.000 from their stored student-days. Dry run
// unless --apply. Paid invoices and invoices with a payable VA / QRIS are only listed. Safe to repeat.
// DATABASE_URL must be the owner role (invoice lines and the webhook inbox).
import { parseArgs } from 'node:util';
import { repriceInvoices } from '../modules/subscription';
import { loadConfig } from '../shared/config';
import { initCrypto } from '../shared/crypto';
import { closeDb, initDb } from '../shared/db';

const { values } = parseArgs({ options: { school: { type: 'string' }, all: { type: 'boolean', default: false }, apply: { type: 'boolean', default: false } } });
if (Boolean(values.school) === values.all) {
  process.stderr.write('usage: billing:reprice (--school <id> | --all) [--apply]\n');
  process.exit(2);
}

const config = loadConfig();
initCrypto(config);
initDb(config);
try {
  const report = await repriceInvoices({
    schoolId: values.school,
    apply: values.apply,
    onError: (err, invoiceId) => {
      process.stderr.write(`invoice ${invoiceId}: ${err instanceof Error ? err.message : 'unknown error'}\n`);
      process.exitCode = 1;
    },
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} finally {
  await closeDb();
}
