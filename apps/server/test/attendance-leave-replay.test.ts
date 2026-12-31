import { schema } from '@absah/db';
import { and, count, eq } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb, withTenant } from '../src/shared/db';
import { schoolDate } from '../src/shared/school-date';
import { buildTestApp, signIn, type Agent } from './harness';
import { expectRefusedLikeANewRequest, expectReplayed, keep, type Kept } from './replay-helpers';

const t = buildTestApp();
afterAll(() => t.cleanup());

// Stored answers of presensi and izin go back only to someone who may still make the request (ADR 0006).
type Person = { id: string; agent: Agent };
type Role = 'guru' | 'orang_tua' | 'wakasek' | 'piket';

let school: string;
let classId: string;
let pupil: string;
let studentId: string;
let guardianId: string;
let ortu: Person;
const today = schoolDate('Asia/Jakarta');

const inSchool = <T>(fn: Parameters<typeof withTenant<T>>[1]) => withTenant({ schoolId: school, userId: null }, fn);
const post = (who: Person, path: string, body: object) =>
  keep((key) => who.agent.post(`/api/v1${path}`).set('X-School-Id', school).set('Idempotency-Key', key).send(body));
const setRole = (who: Person, role: Role) =>
  getDb().db.update(schema.memberships).set({ role }).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, who.id)));
const setWali = (who: Person) => inSchool((tx) => tx.update(schema.classes).set({ homeroomTeacherId: who.id }).where(eq(schema.classes.id, classId)));
const teach = (sessionId: string, who: Person) => inSchool((tx) => tx.update(schema.attendanceSessions).set({ teacherId: who.id }).where(eq(schema.attendanceSessions.id, sessionId)));
const rows = (table: typeof schema.correctionRequests | typeof schema.attendanceRecords | typeof schema.leaveRequests) =>
  inSchool((tx) => tx.select({ n: count() }).from(table)).then((r) => r[0]?.n);

async function person(name: string, role: Role): Promise<Person> {
  const u = await t.staff(name);
  await t.member(school, u.id, role);
  const agent = t.agent();
  await signIn(agent, u.email).expect(200);
  return { id: u.id, agent };
}

let lesson = 0;
async function newSession(teacher: Person, locked = false): Promise<string> {
  const date = `2026-09-${String(++lesson).padStart(2, '0')}`;
  const [row] = await inSchool((tx) =>
    tx
      .insert(schema.attendanceSessions)
      .values({ schoolId: school, schoolDate: date, mode: 'daily', ownerType: 'class', ownerId: classId, teacherId: teacher.id, ...(locked ? { status: 'locked' as const, lockedAt: new Date() } : {}) })
      .returning(),
  );
  return row?.id ?? '';
}

beforeAll(async () => {
  school = await t.school('sd', 'SD Putar Ulang Presensi');
  ortu = await person('Ibu Putar Izin', 'orang_tua');
  await inSchool(async (tx) => {
    const [year] = await tx.insert(schema.academicYears).values({ schoolId: school, name: '2026/2027', startsOn: '2026-07-01', endsOn: '2027-06-30', isActive: true }).returning();
    const [cls] = await tx.insert(schema.classes).values({ schoolId: school, academicYearId: year?.id ?? '', name: '3P', grade: 3 }).returning();
    classId = cls?.id ?? '';
    const [student] = await tx.insert(schema.students).values({ schoolId: school, name: 'ANI' }).returning();
    const [enrolled] = await tx.insert(schema.enrollments).values({ schoolId: school, studentId: student?.id ?? '', classId, academicYearId: year?.id ?? '', startsOn: '2026-07-13' }).returning();
    pupil = enrolled?.id ?? '';
    studentId = student?.id ?? '';
    const [guardian] = await tx.insert(schema.guardians).values({ schoolId: school, name: 'Ibu', userId: ortu.id }).returning();
    guardianId = guardian?.id ?? '';
    await tx.insert(schema.studentGuardians).values({ schoolId: school, studentId: student?.id ?? '', guardianId, relation: 'ibu', isPrimary: true });
  });
});

describe('presensi resent from an offline queue', () => {
  const absent = () => ({ exceptions: [{ enrollmentId: pupil, status: 'A' }] });
  const captured = () => ({ ...absent(), capturedAt: '2026-09-01T00:41:00Z' });

  it.each([
    ['submit', 'submit', absent, false],
    ['sync', 'sync', captured, false],
    ['sync of a locked session', 'sync', captured, true],
    ['correction request', 'corrections', () => ({ changes: [{ enrollmentId: pupil, status: 'S' }], reason: 'Surat dokter' }), true],
  ])('answers %s again only while the teacher still has the session', async (_name, action, body, locked) => {
    const guru = await person(`Guru ${uuidv7()}`, 'guru');
    const other = await person(`Pengganti ${uuidv7()}`, 'guru');
    const sessionId = await newSession(guru, locked);
    const kept = await post(guru, `/sessions/${sessionId}/${action}`, body());
    await expectReplayed([kept]);
    const before = [await rows(schema.attendanceRecords), await rows(schema.correctionRequests)];
    await teach(sessionId, other);
    await expectRefusedLikeANewRequest([kept], 404);
    expect([await rows(schema.attendanceRecords), await rows(schema.correctionRequests)]).toEqual(before);
    await teach(sessionId, guru);
    await expectReplayed([kept]);
    expect([await rows(schema.attendanceRecords), await rows(schema.correctionRequests)]).toEqual(before);
  });

  it('gives the same answer after the session was locked, and adds nothing', async () => {
    const guru = await person('Guru Terkunci', 'guru');
    const sessionId = await newSession(guru);
    const kept = await post(guru, `/sessions/${sessionId}/sync`, captured());
    await inSchool((tx) => tx.update(schema.attendanceSessions).set({ status: 'locked', lockedAt: new Date() }).where(eq(schema.attendanceSessions.id, sessionId)));
    const before = await rows(schema.correctionRequests);
    await expectReplayed([kept]);
    expect(await rows(schema.correctionRequests)).toBe(before);
  });

  it('answers a correction decision again only to someone who still decides', async () => {
    const guru = await person('Guru Pengaju', 'guru');
    const sessionId = await newSession(guru, true);
    const asked = await post(guru, `/sessions/${sessionId}/corrections`, { changes: [{ enrollmentId: pupil, status: 'S' }], reason: 'Surat dokter' });
    const id = (asked.first.body as { items: { id: string }[] }).items[0]?.id;
    const decider = await person('Waka Sementara', 'wakasek');
    const kept = await post(decider, `/corrections/${id}/decide`, { approve: true });
    await expectReplayed([kept]);
    await setRole(decider, 'guru');
    await expectRefusedLikeANewRequest([kept], 403);
  });
});

describe('izin resent', () => {
  const day = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  const izin = (n: number) => ({ enrollmentId: pupil, kind: 'sakit', startsOn: day(n), endsOn: day(n), reason: 'Demam tinggi' });
  const idOf = (k: Kept) => (k.first.body as { id: string }).id;

  it('answers a parent again after the izin was decided, but not once they are no longer the guardian', async () => {
    const wali = await person('Wali Izin Satu', 'guru');
    await setWali(wali);
    const kept = await post(ortu, '/leave-requests', izin(1));
    await post(wali, `/leave-requests/${idOf(kept)}/decide`, { approve: true });
    const before = await rows(schema.leaveRequests);
    await expectReplayed([kept]);
    await inSchool((tx) => tx.delete(schema.studentGuardians).where(eq(schema.studentGuardians.guardianId, guardianId)));
    await expectRefusedLikeANewRequest([kept], 404);
    expect(await rows(schema.leaveRequests)).toBe(before);
    await inSchool((tx) => tx.insert(schema.studentGuardians).values({ schoolId: school, studentId, guardianId, relation: 'ibu', isPrimary: true }));
    await expectReplayed([kept]);
  });

  it('does not answer a former wali kelas: recorded by them, decided by them, cancelled by them', async () => {
    const wali = await person('Wali Izin Lama', 'guru');
    await setWali(wali);
    const recorded = await post(wali, '/leave-requests', izin(2));
    const asked = await post(ortu, '/leave-requests', izin(3));
    const decided = await post(wali, `/leave-requests/${idOf(asked)}/decide`, { approve: true });
    const cancelled = await post(wali, `/leave-requests/${idOf(asked)}/cancel`, {});
    await expectReplayed([recorded, decided, cancelled]);
    await setWali(await person('Wali Izin Baru', 'guru'));
    await expectRefusedLikeANewRequest([recorded, decided, cancelled], 404);
  });

  it('does not answer an upload to someone whose role may no longer upload', async () => {
    const who = await person('Ibu Unggah', 'orang_tua');
    const kept = await post(who, '/leave-requests/attachments', { contentType: 'image/jpeg', fileSize: 1000 });
    await expectReplayed([kept]);
    await setRole(who, 'piket');
    await expectRefusedLikeANewRequest([kept], 403);
  });
});
