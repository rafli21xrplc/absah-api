import { CAPABILITIES } from '@absah/capabilities';
import { PKL_ATTACHMENT_TYPES, XLSX_CONTENT_TYPE } from '@absah/contracts';
import { schema } from '@absah/db';
import { eq } from 'drizzle-orm';
import type { Test } from 'supertest';
import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb, withTenant } from '../src/shared/db';
import { buildTestApp, enableTotp, signIn, type Agent } from './harness';
import { pklWorld, type PklWorld } from './pkl-fixtures';
import { expectRefusedLikeANewRequest, type Kept, type Send } from './replay-helpers';

const t = buildTestApp();
afterAll(() => t.cleanup());

// Every route whose right is a role: the kept answer (success or not) is replayed only while the role stands (ADR 0006).
type Method = 'post' | 'put' | 'patch' | 'delete';
type Call = [Method, string, object?];

let w: PklWorld;
let classId: string;

/** Records the answer of each call, takes the role away, resends, and gives the role back. */
function roleRoutes(name: string, role: 'admin' | 'siswa' | 'guru', calls: () => Call[]) {
  it(name, async () => {
    const u = await t.staff(`Uji ${uuidv7()}`);
    await t.member(w.school, u.id, role);
    const agent: Agent = t.agent();
    await signIn(agent, u.email).expect(200);
    if (role === 'admin') await enableTotp(agent);

    const sent: (Kept & { name: string })[] = [];
    for (const [method, path, body] of calls()) {
      const send: Send = (key) => {
        const req: Test = agent[method](`/api/v1${path}`).set('X-School-Id', w.school).set('Idempotency-Key', key);
        return body ? req.send(body) : req;
      };
      const key = `putar-${uuidv7()}`;
      const res = await send(key);
      expect(res.status, `${path}: ${res.text}`).toBeLessThan(500);
      const again = await send(key);
      expect([again.status, again.headers['idempotent-replayed']], path).toEqual([res.status, 'true']);
      sent.push({ name: `${method} ${path}`, send, key, first: { status: res.status, body: res.body as unknown } });
    }

    await getDb().db.update(schema.memberships).set({ role: 'orang_tua' }).where(eq(schema.memberships.userId, u.id));
    const open: string[] = [];
    for (const k of sent) await expectRefusedLikeANewRequest([k], 403).catch((err: Error) => open.push(`${k.name}: ${err.message}`));
    expect(open).toEqual([]);
  });
}

beforeAll(async () => {
  w = await pklWorld(t, 'SMK Putar Ulang Peran');
  await withTenant({ schoolId: w.school, userId: null }, async (tx) => {
    const flags = Object.entries(CAPABILITIES).flatMap(([key, def]) => (def.kind === 'bool' ? [{ schoolId: w.school, key, value: true }] : []));
    await tx.insert(schema.schoolCapabilities).values(flags).onConflictDoNothing();
    classId = (await tx.select().from(schema.classes))[0]?.id ?? '';
  });
});

const id = () => uuidv7();

describe('stored answers of routes that need a role', () => {
  roleRoutes('gate and activities', 'admin', () => [
    ['post', '/gate/arrivals', { enrollmentId: w.enrollments.rizky, reason: 'HP tertinggal di rumah' }],
    ['patch', `/visitors/${id()}/leave`],
    ['post', '/activities', { name: 'Pramuka', kind: 'ekskul', location: 'sekolah', days: [5], coachIds: [w.users.guru] }],
    ['patch', `/activities/${id()}`, { name: 'Pramuka Inti' }],
    ['post', '/memorization-logs', { studentId: w.students.rizky, surah: 1, ayatFrom: 1, ayatTo: 5 }],
  ]);

  roleRoutes('PKL and tracer', 'admin', () => [
    ['post', '/pkl/partners', { name: 'PT Baru', address: 'Jl. Baru 1', latitude: -6.2, longitude: 106.9, workHours: [{ day: 1, startsAt: '08:00', endsAt: '16:00' }] }],
    ['patch', `/pkl/partners/${w.partners.maju}`, { active: true }],
    ['post', '/pkl/placements', { enrollmentIds: [w.enrollments.rizky], partnerId: w.partners.maju, startsOn: '2026-08-01', endsOn: '2026-10-31', schoolMentorId: w.users.pembimbing }],
    ['patch', `/pkl/placements/${id()}`, { endsOn: '2026-11-30' }],
    ['post', `/pkl/placements/${id()}/cancel`],
    ['put', '/pkl/assessment-aspects', { items: [{ name: 'Disiplin' }] }],
    ['post', '/tracer/alumni', { name: 'Alumni Satu', graduationYear: 2025 }],
    ['post', '/tracer/alumni/from-class', { classId, graduationYear: 2025 }],
    ['put', `/tracer/alumni/${id()}/response`, { status: 'belum' }],
    ['post', '/tracer/invitations', { graduationYear: 2025 }],
  ]);

  roleRoutes('exams', 'admin', () => [
    ['post', '/exam/periods', { name: 'PAS Ganjil', startsOn: '2026-12-01', endsOn: '2026-12-10' }],
    ['patch', `/exam/periods/${id()}`, { name: 'PAS' }],
    ['post', `/exam/periods/${id()}/rooms`, { name: 'Ruang 1' }],
    ['patch', `/exam/rooms/${id()}`, { name: 'Ruang 2' }],
    ['delete', `/exam/rooms/${id()}`],
    ['post', `/exam/rooms/${id()}/students`, { classId }],
    ['delete', `/exam/rooms/${id()}/students/${w.enrollments.rizky}`],
  ]);

  roleRoutes('billing, teacher leave and substitutes', 'admin', () => [
    ['post', '/student-billing/fee-types', { name: 'SPP', kind: 'spp', defaultAmount: 100000 }],
    ['patch', `/student-billing/fee-types/${id()}`, { active: false }],
    ['post', '/student-billing/issue', { feeTypeId: id(), period: '2026-11', dueOn: '2026-12-20', target: { kind: 'class', classId } }],
    ['post', `/student-billing/bills/${id()}/void`, { reason: 'Salah terbit' }],
    ['post', `/teacher-leaves/${id()}/decide`, { approve: true }],
    ['post', '/substitutions', { sessionId: id(), substituteId: w.users.guru }],
  ]);

  roleRoutes('schedule and school settings', 'admin', () => [
    ['post', '/subjects', { name: 'Jaringan' }],
    ['put', '/schedule/periods', { days: [{ day: 1, periods: [{ number: 1, startsAt: '07:00', endsAt: '07:45' }] }] }],
    ['put', '/schedule/slots', { ownerType: 'class', ownerId: classId, day: 1, period: 1, subjectId: id(), teacherId: null }],
    ['delete', `/schedule/slots/${id()}`],
    ['patch', `/classes/${classId}`, { homeroomTeacherId: null }],
    ['post', '/schedule/imports', { fileName: 'jadwal.xlsx', fileSize: 1000, contentType: XLSX_CONTENT_TYPE }],
    ['post', `/schedule/imports/${id()}/commit`, { fingerprint: 'x' }],
    ['patch', '/school/profile', { name: 'SMK Putar Ulang' }],
    ['put', '/school/capabilities', { values: { 'gate.visitors': true } }],
  ]);

  roleRoutes('integrations, kiosks, MBG, exports and subscription', 'admin', () => [
    ['patch', `/integrations/webhooks/${id()}`, { active: false }],
    ['delete', `/integrations/webhooks/${id()}`],
    ['post', `/integrations/webhooks/${id()}/test`],
    ['post', `/integrations/api-keys/${id()}/revoke`],
    ['post', `/gate/kiosks/${id()}/revoke`],
    ['post', '/mbg/daily/recount'],
    ['put', '/mbg/settings', { cutoffTime: '09:00', picName: 'Bu PIC', picPhone: '+628123456700' }],
    ['post', '/workspace/exports', { includeFiles: false }],
    ['post', `/billing/invoices/${id()}/payments`, { method: 'qris' }],
  ]);

  roleRoutes('a student’s PKL journal', 'siswa', () => [
    ['post', '/pkl/journals/attachments', { contentType: PKL_ATTACHMENT_TYPES[0], fileSize: 1000 }],
    ['post', '/pkl/journals', { activity: 'Memasang kabel jaringan' }],
  ]);

  roleRoutes('a teacher’s own izin', 'guru', () => [
    ['post', '/teacher-leaves', { kind: 'sakit', startsOn: '2026-12-31', endsOn: '2026-12-31', reason: 'Demam' }],
    ['post', `/teacher-leaves/${id()}/cancel`],
  ]);
});
