import type { NotificationOverview, TppkCaseDetail, TppkMemberList, WorkspaceExport, WorkspaceExportDownload } from '@absah/contracts';
import { schema } from '@absah/db';
import { and, eq, sql } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { inflateRawSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { notifyConsumers } from '../src/modules/notify';
import { workspaceExportConsumers } from '../src/modules/workspace-export';
import { getDb, withTenant } from '../src/shared/db';
import { FakeMessageSender } from '../src/shared/messaging';
import { runConsumer } from '../src/shared/outbox';
import { schoolDate } from '../src/shared/school-date';
import { buildTestApp, enableTotp, signIn, testPhone, type Agent } from './harness';

/** BSAN-01 tahap 2, langkah 1: who must not learn what was reported, or by whom. */
const t = buildTestApp();
afterAll(() => t.cleanup());

const OUTDATED = 'Ekspor ini dibuat sebelum pembaruan keamanan dan tidak bisa diunduh lagi. Siapkan berkas baru.';
const NOT_RECIPIENT = 'Hanya penerima pengaduan sekolah ini yang dapat membuka laporan dan kasus.';
const DENIED = 'Ekspor ini memuat data pengaduan. Hanya pembuatnya yang masih menjadi penerima yang bisa mengunduh.';
let school: string;
let adminA: { id: string; agent: Agent };
let adminB: { id: string; agent: Agent };
let reporter: { id: string; agent: Agent };

async function staff(name: string, role: 'admin' | 'guru') {
  const user = await t.staff(name);
  await t.member(school, user.id, role);
  const agent = t.agent();
  await signIn(agent, user.email).expect(200);
  if (role === 'admin') await enableTotp(agent);
  return { id: user.id, agent };
}

const setMember = (userId: string) => getDb().db.insert(schema.tppkMembers).values({ schoolId: school, userId }).onConflictDoNothing();
const dropMember = (userId: string) => getDb().db.delete(schema.tppkMembers).where(and(eq(schema.tppkMembers.schoolId, school), eq(schema.tppkMembers.userId, userId)));
const link = (agent: Agent, id: string) => agent.get(`/api/v1/workspace/exports/${id}/download`).set('X-School-Id', school);

const ask = async (agent: Agent) =>
  (await agent.post('/api/v1/workspace/exports').set('X-School-Id', school).set('Idempotency-Key', uuidv7()).send({ includeFiles: false }).expect(202)).body as WorkspaceExport;
const fileKeyOf = async (id: string) =>
  (await withTenant({ schoolId: school, userId: null }, (tx) => tx.select({ fileKey: schema.workspaceExports.fileKey }).from(schema.workspaceExports).where(eq(schema.workspaceExports.id, id))))[0]?.fileKey ?? '';

/** Runs the worker on a requested export. */
async function build(id: string): Promise<void> {
  const [event] = await getDb()
    .db.select()
    .from(schema.outboxEvents)
    .where(and(eq(schema.outboxEvents.schoolId, school), sql`${schema.outboxEvents.payload}->>'workspaceExportId' = ${id}`));
  const [consumer] = workspaceExportConsumers(t.storage);
  if (!event || !consumer) throw new Error('no export event');
  await runConsumer(consumer, { id: event.id, schoolId: school, type: event.type, payload: event.payload, traceId: null, occurredAt: event.createdAt.toISOString() });
}

/** Asks for an export and runs the worker on it. */
async function exportAs(agent: Agent): Promise<string> {
  const { id } = await ask(agent);
  await build(id);
  return id;
}

/** One file of the downloaded zip, found through its central directory. */
async function fileOfExport(agent: Agent, id: string, wanted: string): Promise<string> {
  const url = new URL(((await link(agent, id).expect(200)).body as WorkspaceExportDownload).url);
  const res = await t.agent().get(url.pathname + url.search).buffer(true).parse((r, cb) => {
    const chunks: Buffer[] = [];
    r.on('data', (c: Buffer) => chunks.push(c));
    r.on('end', () => cb(null, Buffer.concat(chunks)));
  });
  const zip = res.body as Buffer;
  const end = zip.length - 22;
  let p = zip.readUInt32LE(end + 16);
  for (let i = 0; i < zip.readUInt16LE(end + 10); i += 1) {
    const nameLength = zip.readUInt16LE(p + 28);
    const local = zip.readUInt32LE(p + 42);
    if (zip.subarray(p + 46, p + 46 + nameLength).toString('utf8') === wanted) {
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const raw = zip.subarray(start, start + zip.readUInt32LE(p + 20));
      return (zip.readUInt16LE(p + 10) === 8 ? inflateRawSync(raw) : raw).toString('utf8');
    }
    p += 46 + nameLength;
  }
  throw new Error(`${wanted} is not in the zip`);
}

beforeAll(async () => {
  school = await t.school('smp', 'SMP Rahasia Pelapor');
  adminA = await staff('Admin Penerima', 'admin');
  adminB = await staff('Admin Lain', 'admin');
  reporter = await staff('Guru Melapor', 'guru');
  await setMember(adminA.id);
});

describe('T1: an export with complaint data is its maker’s, while still a recipient', () => {
  let withComplaints: string;

  it('refuses another admin, a recipient too', async () => {
    withComplaints = await exportAs(adminA.agent);
    const denied = await link(adminB.agent, withComplaints).expect(403);
    expect(denied.body).toMatchObject({ code: 'FORBIDDEN', message: DENIED });

    await setMember(adminB.id);
    await link(adminB.agent, withComplaints).expect(403);
    await dropMember(adminB.id);
    await link(adminA.agent, withComplaints).expect(200);
  });

  it('refuses its maker once removed from the recipients', async () => {
    await dropMember(adminA.id);
    const denied = await link(adminA.agent, withComplaints).expect(403);
    expect((denied.body as { message: string }).message).toBe(DENIED);
    const audits = await getDb().db.select({ actor: schema.auditLogs.actorUserId }).from(schema.auditLogs).where(and(eq(schema.auditLogs.schoolId, school), eq(schema.auditLogs.action, 'workspace_export.downloaded')));
    expect(audits).toEqual([{ actor: adminA.id }]); // the one allowed download only
    await setMember(adminA.id);
  });

  it('leaves an export without complaint data open to any admin', async () => {
    const plain = await exportAs(adminB.agent);
    await link(adminA.agent, plain).expect(200);
  });
});

describe('T2: the audit trail never says who reported', () => {
  const file = (body: object) =>
    reporter.agent.post('/api/v1/tppk/reports').send({ schoolId: school, category: 'seksual', chronology: 'Kronologi yang cukup panjang untuk diterima.', reporterRelation: 'guru', ...body });

  it('writes a named report without the account and the category', async () => {
    await file({ anonymous: false, reporterName: 'Guru Melapor' }).expect(201);
    const rows = await getDb().db.select({ actor: schema.auditLogs.actorUserId, ip: schema.auditLogs.ipHash, after: schema.auditLogs.after }).from(schema.auditLogs).where(and(eq(schema.auditLogs.schoolId, school), eq(schema.auditLogs.action, 'tppk.report_filed')));
    expect(rows).toEqual([{ actor: null, ip: null, after: { anonymous: false } }]);
  });

  it('leaves every complaint audit row out of the export, old ones included, except the recipient changes', async () => {
    const old = { schoolId: school, actorUserId: reporter.id, entity: 'tppk_report', after: { category: 'seksual', anonymous: false } };
    await withTenant({ schoolId: school, userId: null }, (tx) =>
      tx.insert(schema.auditLogs).values([
        { ...old, action: 'tppk.report_filed' }, // as written before this fix; the row itself stays
        { ...old, action: 'tppk.report_viewed', actorUserId: adminA.id },
        { schoolId: school, actorUserId: adminA.id, entity: 'tppk_team', action: 'tppk.members_changed', after: { added: [], removed: [] } },
      ]),
    );
    const csv = await fileOfExport(adminB.agent, await exportAs(adminB.agent), 'tabel/audit_logs.csv');
    expect(csv).not.toContain('tppk.report_filed');
    expect(csv).not.toContain('tppk.report_viewed');
    expect(csv).not.toContain('seksual');
    expect(csv).toContain('tppk.members_changed');
    expect(csv).toContain('workspace_export.requested'); // the rest of the trail is still there
    const kept = await getDb().db.select({ id: schema.auditLogs.id }).from(schema.auditLogs).where(and(eq(schema.auditLogs.schoolId, school), eq(schema.auditLogs.actorUserId, reporter.id), eq(schema.auditLogs.action, 'tppk.report_filed')));
    expect(kept).toHaveLength(1);
  });
});

describe('T3 and T4: a recipient is active staff of the school', () => {
  const put = (userIds: string[]) => adminB.agent.put('/api/v1/tppk/members').set('X-School-Id', school).set('Idempotency-Key', uuidv7()).send({ userIds });
  const team = async () => (await adminB.agent.get('/api/v1/tppk/members').set('X-School-Id', school).expect(200)).body as TppkMemberList;

  it('refuses an industry supervisor (T3)', async () => {
    const dudi = await t.staff('Pembimbing Industri');
    await t.member(school, dudi.id, 'pembimbing_industri');
    const res = await put([adminA.id, dudi.id]).expect(400);
    expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED', message: 'Penerima pengaduan harus staf aktif sekolah ini.' });
    expect((await team()).items.map((m) => m.userId)).toEqual([adminA.id]);
  });

  it('counts and messages active recipients only (T4)', async () => {
    const phone = testPhone();
    await getDb().db.update(schema.user).set({ phoneNumber: phone }).where(eq(schema.user.id, adminA.id));
    expect(await team()).toMatchObject({ minimum: 1, belowMinimum: false, items: [{ active: true, canBeNotified: true }] });

    await getDb().db.update(schema.memberships).set({ status: 'suspended' }).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, adminA.id)));
    expect(await team()).toMatchObject({ belowMinimum: true, items: [{ userId: adminA.id, active: false, canBeNotified: false }] });

    const clock = new Date(`${schoolDate('Asia/Jakarta')}T03:00:00Z`); // 10.00 WIB, outside quiet hours
    const consumers = notifyConsumers({ sender: new FakeMessageSender(), appUrl: 'https://absah.test', now: () => clock });
    for (const [name, type, payload] of [
      ['notify_tppk_report_received', 'tppk.report_received', { reportId: uuidv7() }],
      ['notify_tppk_team_changed', 'tppk.members_changed', { added: [adminA.id], removed: [] }],
    ] as const) {
      const consumer = consumers.find((c) => c.name === name);
      if (!consumer) throw new Error(`no consumer ${name}`);
      await runConsumer(consumer, { id: uuidv7(), schoolId: school, type, payload, traceId: null, occurredAt: new Date().toISOString() });
    }
    const sent = await withTenant({ schoolId: school, userId: null }, (tx) => tx.select({ id: schema.notifications.id }).from(schema.notifications));
    expect(sent).toEqual([]);
  });
});

describe('a recorded recipient who is not school staff (appointed before the rule, or changed role since)', () => {
  type Person = { id: string; agent: Agent; phone: string };
  let supervisor: Person;
  let parent: Person;
  let dual: Person;
  let admin: { id: string; agent: Agent };
  let caseId: string;
  let reportId: string;

  async function person(name: string, roles: ('pembimbing_industri' | 'orang_tua' | 'guru')[]): Promise<Person> {
    const user = await t.staff(name);
    for (const role of roles) await t.member(school, user.id, role);
    const phone = testPhone();
    await getDb().db.update(schema.user).set({ phoneNumber: phone }).where(eq(schema.user.id, user.id));
    const agent = t.agent();
    await signIn(agent, user.email).expect(200);
    await setMember(user.id);
    return { id: user.id, agent, phone };
  }
  const read = (agent: Agent, path: string) => agent.get(`/api/v1/tppk${path}`).set('X-School-Id', school);
  const team = async () => (await read(admin.agent, '/members').expect(200)).body as TppkMemberList;

  beforeAll(async () => {
    school = await t.school('smk', 'SMK Penerima Lama');
    admin = await staff('Admin Sekolah Lama', 'admin');
    supervisor = await person('Pembimbing Terlanjur', ['pembimbing_industri']);
    parent = await person('Orang Tua Terlanjur', ['orang_tua']);
    dual = await person('Guru Sekaligus Pembimbing', ['pembimbing_industri', 'guru']);
    await t.agent().post('/api/v1/tppk/reports').send({ schoolId: school, category: 'fisik', chronology: 'Kronologi yang cukup panjang untuk diterima.', reporterRelation: 'siswa', anonymous: true }).expect(201);
    const list = (await read(dual.agent, '/reports').expect(200)).body as { items: { id: string }[] };
    reportId = list.items[0]?.id ?? '';
    const opened = await dual.agent.post('/api/v1/tppk/cases').set('X-School-Id', school).set('Idempotency-Key', uuidv7()).send({ reportId, summary: 'Ringkasan kasus uji' }).expect(200);
    caseId = (opened.body as { id: string }).id;
  });

  it('reads no report and no case, and writes nothing', async () => {
    for (const outsider of [supervisor, parent]) {
      for (const path of ['/reports', `/reports/${reportId}`, '/cases', `/cases/${caseId}`]) await read(outsider.agent, path).expect(403);
      await outsider.agent.post(`/api/v1/tppk/cases/${caseId}/events`).set('X-School-Id', school).set('Idempotency-Key', uuidv7()).send({ kind: 'catatan', note: 'Catatan dari luar' }).expect(403);
    }
    await read(dual.agent, `/cases/${caseId}`).expect(200);
  });

  it('is not counted and gets no message, while a person with a staff role among others is', async () => {
    const list = await team();
    expect(Object.fromEntries(list.items.map((m) => [m.userId, m.active]))).toEqual({ [supervisor.id]: false, [parent.id]: false, [dual.id]: true });
    expect(list.belowMinimum).toBe(false);

    const clock = new Date(`${schoolDate('Asia/Jakarta')}T03:00:00Z`);
    const consumer = notifyConsumers({ sender: new FakeMessageSender(), appUrl: 'https://absah.test', now: () => clock }).find((c) => c.name === 'notify_tppk_report_received');
    if (!consumer) throw new Error('no consumer');
    await runConsumer(consumer, { id: uuidv7(), schoolId: school, type: 'tppk.report_received', payload: { reportId }, traceId: null, occurredAt: new Date().toISOString() });
    const sent = await withTenant({ schoolId: school, userId: null }, (tx) => tx.select({ to: schema.notifications.toPhone }).from(schema.notifications));
    expect(sent.map((n) => n.to.reveal())).toEqual([dual.phone]);
  });

  it('does not put complaint data into an export built after the requester stopped being school staff', async () => {
    await setMember(admin.id);
    const res = await admin.agent.post('/api/v1/workspace/exports').set('X-School-Id', school).set('Idempotency-Key', uuidv7()).send({ includeFiles: false }).expect(202);
    const job = res.body as WorkspaceExport;
    expect(job.includesTppk).toBe(true);
    await getDb().db.update(schema.memberships).set({ status: 'suspended' }).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, admin.id)));
    const [event] = await getDb().db.select().from(schema.outboxEvents).where(and(eq(schema.outboxEvents.schoolId, school), sql`${schema.outboxEvents.payload}->>'workspaceExportId' = ${job.id}`));
    const [consumer] = workspaceExportConsumers(t.storage);
    if (!event || !consumer) throw new Error('no export event');
    await runConsumer(consumer, { id: event.id, schoolId: school, type: event.type, payload: event.payload, traceId: null, occurredAt: event.createdAt.toISOString() });
    const [row] = await withTenant({ schoolId: school, userId: null }, (tx) => tx.select({ fileKey: schema.workspaceExports.fileKey }).from(schema.workspaceExports).where(eq(schema.workspaceExports.id, job.id)));
    const zip = (await t.storage.read(row?.fileKey ?? '')) ?? Buffer.alloc(0);
    expect(zip.length).toBeGreaterThan(0);
    expect(zip.includes('tabel/students.csv')).toBe(true); // entry names are stored uncompressed
    expect(zip.includes('tabel/tppk/')).toBe(false);
    await getDb().db.update(schema.memberships).set({ status: 'active' }).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, admin.id)));
  });

  it('lets the admin save a team without them, keeping the rows of nobody else', async () => {
    await admin.agent.put('/api/v1/tppk/members').set('X-School-Id', school).set('Idempotency-Key', uuidv7()).send({ userIds: [dual.id] }).expect(200);
    expect((await team()).items.map((m) => m.userId)).toEqual([dual.id]);
  });
});

describe('B1: an archive built before this fix is never served again', () => {
  /** What the worker of the previous release leaves behind: the file at the key given at request time, the row done. */
  async function builtByPreviousRelease(agent: Agent): Promise<{ id: string; fileKey: string }> {
    const { id } = await ask(agent);
    const fileKey = await fileKeyOf(id);
    await t.storage.write(fileKey, Buffer.from('arsip lama'), 'application/zip');
    await withTenant({ schoolId: school, userId: null }, (tx) =>
      tx.update(schema.workspaceExports).set({ status: 'done', fileName: 'data-lama.zip', finishedAt: new Date() }).where(eq(schema.workspaceExports.id, id)),
    );
    return { id, fileKey };
  }

  let recipient: { id: string; agent: Agent };
  let other: { id: string; agent: Agent };
  beforeAll(async () => {
    school = await t.school('smp', 'SMP Arsip Lama');
    recipient = await staff('Admin Penerima Arsip', 'admin');
    other = await staff('Admin Lain Arsip', 'admin');
    await setMember(recipient.id);
  });

  it('refuses it to its maker and to other admins, with or without complaint data, and keeps file and row', async () => {
    const withData = await builtByPreviousRelease(recipient.agent);
    const plain = await builtByPreviousRelease(other.agent);
    for (const [agent, id] of [[recipient.agent, withData.id], [recipient.agent, plain.id], [other.agent, plain.id]] as const) {
      const res = await link(agent, id).expect(409);
      expect(res.body).toMatchObject({ code: 'CONFLICT', message: OUTDATED, details: { reason: 'outdated' } });
    }
    await link(other.agent, withData.id).expect(403);
    for (const old of [withData, plain]) {
      expect((await t.storage.read(old.fileKey))?.toString()).toBe('arsip lama');
      expect(await fileKeyOf(old.id)).toBe(old.fileKey);
    }
    const audits = await getDb().db.select({ id: schema.auditLogs.id }).from(schema.auditLogs).where(and(eq(schema.auditLogs.schoolId, school), eq(schema.auditLogs.action, 'workspace_export.downloaded')));
    expect(audits).toEqual([]);
  });

  it('serves a job queued before the deploy and built after it, under a new key', async () => {
    const { id } = await ask(other.agent);
    const requested = await fileKeyOf(id);
    await build(id);
    expect(await fileKeyOf(id)).not.toBe(requested);
    await link(other.agent, id).expect(200);
  });
});

describe('B4: includesTppk says what the built file holds', () => {
  it('is false, and the file open to its maker, when they stopped being a recipient before the build', async () => {
    school = await t.school('smp', 'SMP Dicabut Sebelum Dibangun');
    const maker = await staff('Admin Dicabut', 'admin');
    await setMember(maker.id);
    const job = await ask(maker.agent);
    expect(job.includesTppk).toBe(true);
    await dropMember(maker.id);
    await build(job.id);
    const done = (await maker.agent.get(`/api/v1/workspace/exports/${job.id}`).set('X-School-Id', school).expect(200)).body as WorkspaceExport;
    expect(done).toMatchObject({ status: 'done', includesTppk: false });
    await link(maker.agent, job.id).expect(200);
  });
});

describe('B6: an admin who is not a recipient cannot see that a report came in from the messages', () => {
  let recipient: { id: string; agent: Agent };
  let other: { id: string; agent: Agent };
  beforeAll(async () => {
    school = await t.school('smp', 'SMP Jejak Pesan');
    recipient = await staff('Admin Penerima Pesan', 'admin');
    other = await staff('Admin Lain Pesan', 'admin');
    await setMember(recipient.id);
    await getDb().db.update(schema.user).set({ phoneNumber: testPhone() }).where(eq(schema.user.id, recipient.id));
    const clock = new Date(`${schoolDate('Asia/Jakarta')}T03:00:00Z`);
    const consumers = notifyConsumers({ sender: new FakeMessageSender(), appUrl: 'https://absah.test', now: () => clock });
    for (const [name, type, payload] of [
      ['notify_tppk_report_received', 'tppk.report_received', { reportId: uuidv7() }],
      ['notify_tppk_team_changed', 'tppk.members_changed', { added: [recipient.id], removed: [] }],
    ] as const) {
      const consumer = consumers.find((c) => c.name === name);
      if (!consumer) throw new Error(`no consumer ${name}`);
      await runConsumer(consumer, { id: uuidv7(), schoolId: school, type, payload, traceId: null, occurredAt: new Date().toISOString() });
    }
    await withTenant({ schoolId: school, userId: null }, (tx) => tx.update(schema.notifications).set({ status: 'failed', failedAt: new Date() }));
  });

  it('leaves the report messages out of their export, and keeps them in a recipient’s', async () => {
    const theirs = await fileOfExport(other.agent, await exportAs(other.agent), 'tabel/notifications.csv');
    expect(theirs).not.toContain('tppk_report');
    expect(theirs).toContain('tppk_team_changed');
    const own = await fileOfExport(recipient.agent, await exportAs(recipient.agent), 'tabel/notifications.csv');
    expect(own).toContain('tppk_report_received');
  });

  it('leaves them out of their delivery dashboard too', async () => {
    const overview = async (agent: Agent) => (await agent.get('/api/v1/notifications/overview').set('X-School-Id', school).expect(200)).body as NotificationOverview;
    const theirs = await overview(other.agent);
    expect(theirs.failed.map((f) => f.templateCode)).toEqual(['tppk_team_changed']);
    expect(theirs.counts.failed).toBe(1);
    const own = await overview(recipient.agent);
    expect(own.failed.map((f) => f.templateCode).sort()).toEqual(['tppk_report_received', 'tppk_team_changed']);
    expect(own.counts.failed).toBe(2);
  });
});

describe('B2: a stored answer is replayed only to someone who may still read it', () => {
  let recipient: { id: string; agent: Agent };
  const calls: { path: string; key: string; body: object; first: TppkCaseDetail }[] = [];
  const send = (path: string, key: string, body: object) => recipient.agent.post(`/api/v1/tppk${path}`).set('X-School-Id', school).set('Idempotency-Key', key).send(body);

  beforeAll(async () => {
    school = await t.school('smp', 'SMP Putar Ulang');
    recipient = await staff('Guru Penerima Ulang', 'guru');
    await setMember(recipient.id);
    await t.agent().post('/api/v1/tppk/reports').send({ schoolId: school, category: 'fisik', chronology: 'Kronologi yang cukup panjang untuk diterima.', reporterRelation: 'siswa', anonymous: true }).expect(201);
    const list = (await recipient.agent.get('/api/v1/tppk/reports').set('X-School-Id', school).expect(200)).body as { items: { id: string }[] };
    const run = async (path: string, body: object) => {
      const key = uuidv7();
      const res = await send(path, key, body).expect(200);
      calls.push({ path, key, body, first: res.body as TppkCaseDetail });
      return res.body as TppkCaseDetail;
    };
    const { id: caseId } = await run('/cases', { reportId: list.items[0]?.id, summary: 'Ringkasan kasus uji' });
    await run(`/cases/${caseId}/events`, { kind: 'catatan', note: 'Catatan rahasia kasus' });
    await run(`/cases/${caseId}/close`, { note: 'Ditutup untuk uji' });
    await run(`/cases/${caseId}/reopen`, { note: 'Dibuka untuk uji' });
  });

  const eventCount = async () => (await withTenant({ schoolId: school, userId: recipient.id }, (tx) => tx.select({ id: schema.tppkCaseEvents.id }).from(schema.tppkCaseEvents))).length;

  it('replays to a current recipient without writing again', async () => {
    const before = await eventCount();
    expect(before).toBeGreaterThan(0);
    for (const c of calls) {
      const res = await send(c.path, c.key, c.body).expect(200);
      expect(res.headers['idempotent-replayed']).toBe('true');
      expect(res.body).toEqual(c.first);
    }
    expect(await eventCount()).toBe(before);
  });

  it('refuses the same requests once they are no longer a recipient', async () => {
    await dropMember(recipient.id);
    for (const c of calls) {
      const res = await send(c.path, c.key, c.body).expect(403);
      expect(res.headers['idempotent-replayed']).toBeUndefined();
      expect(res.body).toMatchObject({ code: 'FORBIDDEN', message: NOT_RECIPIENT });
      expect(JSON.stringify(res.body)).not.toContain('rahasia');
    }
  });

  it('does not replay the team to an admin who is no longer one', async () => {
    const admin = await staff('Admin Diturunkan', 'admin');
    const key = uuidv7();
    const put = () => admin.agent.put('/api/v1/tppk/members').set('X-School-Id', school).set('Idempotency-Key', key).send({ userIds: [recipient.id] });
    await put().expect(200);
    expect((await put().expect(200)).headers['idempotent-replayed']).toBe('true');
    await getDb().db.update(schema.memberships).set({ role: 'guru' }).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, admin.id)));
    await put().expect(403);
  });
});
