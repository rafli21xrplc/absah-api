import { XLSX_CONTENT_TYPE } from '@absah/contracts';
import { schema } from '@absah/db';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb, withTenant } from '../src/shared/db';
import { buildTestApp, enableTotp, signIn, type Agent } from './harness';
import { expectRefusedLikeANewRequest, expectReplayed, keep, type Kept } from './replay-helpers';

const t = buildTestApp();
afterAll(() => t.cleanup());

// Stored answers about students, points and members go back only to someone who may still make the request (ADR 0006).
type Role = 'admin' | 'guru' | 'piket' | 'wali_kelas';
type Person = { id: string; membershipId: string; agent: Agent };

let school: string;
let classId: string;
let studentId: string;
let enrollmentId: string;
let subjectId: string;

const inSchool = <T>(fn: Parameters<typeof withTenant<T>>[1]) => withTenant({ schoolId: school, userId: null }, fn);
const send = (who: Person, method: 'post' | 'put' | 'patch', path: string, body: object) =>
  keep((key) => who.agent[method](`/api/v1${path}`).set('X-School-Id', school).set('Idempotency-Key', key).send(body));
const idOf = (k: Kept) => (k.first.body as { id: string }).id;
const setRole = (who: Person, role: Role) => getDb().db.update(schema.memberships).set({ role }).where(eq(schema.memberships.id, who.membershipId));

async function person(name: string, role: Role): Promise<Person> {
  const u = await t.staff(name);
  await t.member(school, u.id, role);
  const [m] = await getDb().db.select().from(schema.memberships).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, u.id)));
  const agent = t.agent();
  await signIn(agent, u.email).expect(200);
  if (role === 'admin') await enableTotp(agent);
  return { id: u.id, membershipId: m?.id ?? '', agent };
}

beforeAll(async () => {
  school = await t.school('sma', 'SMA Putar Ulang Data Siswa');
  await inSchool(async (tx) => {
    const [year] = await tx.insert(schema.academicYears).values({ schoolId: school, name: '2026/2027', startsOn: '2026-07-01', endsOn: '2027-06-30', isActive: true }).returning();
    const [cls] = await tx.insert(schema.classes).values({ schoolId: school, academicYearId: year?.id ?? '', name: 'X-1', grade: 10 }).returning();
    classId = cls?.id ?? '';
    const [student] = await tx.insert(schema.students).values({ schoolId: school, name: 'DIAN' }).returning();
    studentId = student?.id ?? '';
    const [enrolled] = await tx.insert(schema.enrollments).values({ schoolId: school, studentId, classId, academicYearId: year?.id ?? '', startsOn: '2026-07-13' }).returning();
    enrollmentId = enrolled?.id ?? '';
    const [subject] = await tx.insert(schema.subjects).values({ schoolId: school, name: 'Fisika' }).returning();
    subjectId = subject?.id ?? '';
  });
});

describe('answers to requests that need a role', () => {
  let admin: Person;
  const kept: [string, Kept][] = [];

  beforeAll(async () => {
    admin = await person('Admin Data', 'admin');
    const other = await person('Guru Anggota', 'guru');
    const add = async (name: string, request: Promise<Kept>) => {
      const k = await request;
      kept.push([name, k]);
      return k;
    };
    const rule = await add('new point rule', send(admin, 'post', '/point-rules', { kind: 'violation', category: 'Kerapian', name: 'Atribut', points: -30 }));
    await add('point rule change', send(admin, 'put', `/point-rules/${idOf(rule)}`, { name: 'Atribut lengkap' }));
    const tier = await add('new threshold', send(admin, 'post', '/point-thresholds', { minPoints: 25, label: 'Panggilan', action: 'Panggil siswa', notifyParents: false }));
    await add('threshold change', send(admin, 'put', `/point-thresholds/${idOf(tier)}`, { label: 'Panggilan wali' }));
    await add('evidence upload', send(admin, 'post', '/point-entries/evidence', { contentType: 'image/jpeg', fileSize: 1000 }));
    const entry = await add('point entry', send(admin, 'post', '/point-entries', { enrollmentId, ruleId: idOf(rule) }));
    await add('point reversal', send(admin, 'post', `/point-entries/${idOf(entry)}/reverse`, { reason: 'Salah siswa' }));
    const group = await add('new learning group', send(admin, 'post', '/learning-groups', { name: 'Fisika Lintas', subjectId, teacherId: null }));
    await add('group members', send(admin, 'put', `/learning-groups/${idOf(group)}/members`, { enrollmentIds: [enrollmentId] }));
    await add('Dapodik import', send(admin, 'post', '/imports/dapodik', { fileName: 'siswa.xlsx', fileSize: 1000, contentType: XLSX_CONTENT_TYPE }));
    await add('member suspension', send(admin, 'patch', `/school/members/${other.membershipId}`, { status: 'suspended' }));
    await add('student status', send(admin, 'patch', `/enrollments/${enrollmentId}`, { status: 'left' }));
  });

  it('come back unchanged while the role stands', async () => {
    await expectReplayed(kept.map(([, k]) => k));
  });

  it('are refused like new requests after the role is taken away, and come back with it', async () => {
    await setRole(admin, 'piket');
    for (const [name, k] of kept) await expectRefusedLikeANewRequest([k], 403).catch((err: unknown) => expect.fail(`${name}: ${String(err)}`));
    await setRole(admin, 'admin');
    await expectReplayed(kept.map(([, k]) => k));
  });
});

describe('answers that depend on leading the class', () => {
  const setWali = (who: Person) => inSchool((tx) => tx.update(schema.classes).set({ homeroomTeacherId: who.id }).where(eq(schema.classes.id, classId)));

  it('are not given to a former wali kelas: contacts and a follow-up', async () => {
    const wali = await person('Wali Data Lama', 'wali_kelas');
    await setWali(wali);
    const [task] = await inSchool(async (tx) => {
      const [tier] = await tx.select().from(schema.pointThresholds);
      // Another student of the class, so this task is the only one for them.
      const [student] = await tx.insert(schema.students).values({ schoolId: school, name: 'EKA' }).returning();
      const [year] = await tx.select().from(schema.academicYears);
      const [eka] = await tx.insert(schema.enrollments).values({ schoolId: school, studentId: student?.id ?? '', classId, academicYearId: year?.id ?? '', startsOn: '2026-07-13' }).returning();
      return tx
        .insert(schema.followupTasks)
        .values({ schoolId: school, enrollmentId: eka?.id ?? '', thresholdId: tier?.id ?? '', label: 'Panggilan', action: 'Panggil', minPoints: 25, totalPoints: 30 })
        .returning();
    });
    const calls = [
      await send(wali, 'put', `/students/${studentId}/contacts`, { studentPhone: null }),
      await send(wali, 'post', `/followup-tasks/${task?.id}/complete`, { note: 'Sudah dipanggil' }),
    ];
    await expectReplayed(calls);
    await setWali(await person('Wali Data Baru', 'guru'));
    await expectRefusedLikeANewRequest(calls, 404);
  });
});
