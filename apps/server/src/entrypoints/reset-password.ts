// Ops CLI (Absah operator only, AKUN-01): pnpm --filter @absah/server account:reset-password --school <id> --email <email>
//   --requester "<nama, peran>" --reason "<alasan>" [--apply]
// Without --apply it only shows the matching account. With it, the link is written to stdout and nowhere else: run it
// in your own terminal, never in CI or a job runner that keeps output. DATABASE_URL must be the server's.
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { createAuth, findResetTarget, issuePasswordReset, type ResetTarget } from '../modules/platform';
import { loadConfig } from '../shared/config';
import { initCrypto } from '../shared/crypto';
import { closeDb, initDb } from '../shared/db';
import { AppError } from '../shared/errors';
import { FakeMessageSender } from '../shared/messaging/message-sender';

const USAGE = 'usage: account:reset-password --school <id> --email <email> [--requester "<nama, peran>" --reason "<alasan>" --apply]\n';
const note = z.string().trim().min(3).max(200);
const Args = z
  .object({ school: z.uuid(), email: z.email(), requester: note.optional(), reason: note.optional(), apply: z.boolean().default(false) })
  .refine((a) => !a.apply || (a.requester && a.reason));

function parse() {
  try {
    const options = { school: { type: 'string' }, email: { type: 'string' }, requester: { type: 'string' }, reason: { type: 'string' }, apply: { type: 'boolean' } } as const;
    return Args.parse(parseArgs({ options }).values);
  } catch {
    process.stderr.write(USAGE);
    process.exit(2);
  }
}

const describe = (t: ResetTarget) =>
  [`Akun: ${t.name}`, ...t.schools.map((s) => `  ${s.schoolName} (${s.schoolId}): ${s.memberships.map((m) => `${m.role} ${m.status}`).join(', ')}`)].join('\n') + '\n';

const args = parse();
const config = loadConfig();
initCrypto(config);
const { db } = initDb(config);
// No OTP is sent from this script; the sender is only required by createAuth.
const auth = createAuth({ db, config, messageSender: new FakeMessageSender() });
try {
  const input = { schoolId: args.school, email: args.email };
  if (args.apply && args.requester && args.reason) {
    const { target, link, expiresAt } = await issuePasswordReset(auth, { ...input, requester: args.requester, reason: args.reason }, config.BETTER_AUTH_URL);
    process.stdout.write(`${describe(target)}Kata sandi lama dan semua sesi sudah dimatikan.\nTautan (sekali pakai, sampai ${expiresAt.toISOString()}):\n${link}\n`);
  } else {
    process.stdout.write(`${describe(await findResetTarget(auth, input))}Belum ada yang diubah. Ulangi dengan --apply.\n`);
  }
} catch (err) {
  // Messages of other errors can quote query values (the email), so only their type is shown.
  process.stderr.write(`${err instanceof AppError ? err.message : `gagal: ${err instanceof Error ? err.name : 'galat tak dikenal'}`}\n`);
  process.exitCode = 1;
} finally {
  await closeDb();
}
