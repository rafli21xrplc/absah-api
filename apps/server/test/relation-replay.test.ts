import { CAPABILITIES } from '@absah/capabilities';
import { schema, sensitive } from '@absah/db';
import { eq } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { withTenant } from '../src/shared/db';
import { schoolDate } from '../src/shared/school-date';
import { buildTestApp, signIn, type Agent } from './harness';
import { DUDI_POINT, pklWorld, type PklWorld } from './pkl-fixtures';
import { expectRefusedLikeANewRequest, expectReplayed, keep, type Kept, type Send } from './replay-helpers';

const t = buildTestApp();
afterAll(() => t.cleanup());

// Stored answers whose right comes from a row of data: the person keeps the role and loses the assignment (ADR 0006).
type Role = 'guru' | 'orang_tua' | 'pembimbing_industri';
type Person = { id: string; agent: Agent };

let w: PklWorld;
let classId: string;
let yearId: string;
const today = schoolDate('Asia/Jakarta');
const day = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const inSchool = <T>(fn: Parameters<typeof withTenant<T>>[1]) => withTenant({ schoolId: w.school, userId: null }, fn);
/** The id of the one row an insert returned. */
const made = async (rows: Promise<{ id: string }[]>) => (await rows)[0]?.id ?? '';

const send = (who: Person, method: 'post' | 'put', path: string, body: object): Send => (key) =>
  who.agent[method](`/api/v1${path}`).set('X-School-Id', w.school).set('Idempotency-Key', key).send(body);

async function person(role: Role): Promise<Person> {
  const u = await t.staff(`Uji ${uuidv7()}`);
  await t.member(w.school, u.id, role);
  const agent = t.agent();
  await signIn(agent, u.email).expect(200);
  return { id: u.id, agent };
}

/** Replayed while the assignment stands, refused like a new request once it is gone. */
async function onlyWhileAssigned(calls: Kept[], revoke: () => PromiseLike<unknown>, status = 404): Promise<void> {
  await expectReplayed(calls);
  await revoke();
  await expectRefusedLikeANewRequest(calls, status);
}

/** A parent of one of the three students, and how to end that. */
async function parentOf(studentId: string) {
  const who = await person('orang_tua');
  const guardianId = await inSchool(async (tx) => {
    const id = await made(tx.insert(schema.guardians).values({ schoolId: w.school, name: 'Wali', userId: who.id }).returning());
    await tx.insert(schema.studentGuardians).values({ schoolId: w.school, studentId, guardianId: id, relation: 'ibu', isPrimary: true });
    return id;
  });
  return { who, end: () => inSchool((tx) => tx.delete(schema.studentGuardians).where(eq(schema.studentGuardians.guardianId, guardianId))) };
}

const setWali = (userId: string) => inSchool((tx) => tx.update(schema.classes).set({ homeroomTeacherId: userId }).where(eq(schema.classes.id, classId)));

async function placement(values: { schoolMentorId?: string; industryMentorId?: string; enrollmentId: string }) {
  const id = await inSchool((tx) =>
    made(tx.insert(schema.pklPlacements).values({ schoolId: w.school, partnerId: w.partners.maju, startsOn: day(-30), endsOn: day(7), ...values }).returning()),
  );
  const set = (change: Partial<typeof values>) => inSchool((tx) => tx.update(schema.pklPlacements).set(change).where(eq(schema.pklPlacements.id, id)));
  const cancel = () => inSchool((tx) => tx.update(schema.pklPlacements).set({ status: 'cancelled' }).where(eq(schema.pklPlacements.id, id)));
  return { id, set, cancel };
}

beforeAll(async () => {
  w = await pklWorld(t, 'SMK Putar Ulang Penugasan');
  await inSchool(async (tx) => {
    const flags = Object.entries(CAPABILITIES).flatMap(([key, def]) => (def.kind === 'bool' ? [{ schoolId: w.school, key, value: true }] : []));
    await tx.insert(schema.schoolCapabilities).values([...flags, { schoolId: w.school, key: 'habits.kaih', value: 'parent' }]).onConflictDoNothing();
    const [cls] = await tx.select().from(schema.classes);
    classId = cls?.id ?? '';
    yearId = cls?.academicYearId ?? '';
  });
});

describe('a parent who is no longer the guardian', () => {
  it('gets no kept penjemput, habit or payment answers', async () => {
    const { who, end } = await parentOf(w.students.rizky);
    const guardianEntry = await inSchool((tx) =>
      made(tx.insert(schema.pickupGuardians).values({ schoolId: w.school, studentId: w.students.rizky, name: 'Paman', relation: 'lainnya', phone: sensitive('+628123456789'), photoKey: 'x', status: 'pending', registeredBy: who.id }).returning()),
    );
    const installment = await inSchool(async (tx) => {
      const feeTypeId = await made(tx.insert(schema.feeTypes).values({ schoolId: w.school, name: 'Iuran', kind: 'lainnya', defaultAmount: 50000 }).returning());
      const billId = await made(tx.insert(schema.studentBills).values({ schoolId: w.school, enrollmentId: w.enrollments.rizky, feeTypeId, period: '2026-12', title: 'Iuran', total: 50000, dueOn: day(30) }).returning());
      return made(tx.insert(schema.billInstallments).values({ schoolId: w.school, billId, number: 1, amount: 50000, dueOn: day(30) }).returning());
    });
    const calls = [
      await keep(send(who, 'post', '/pickup-guardian-photos', { studentId: w.students.rizky, contentType: 'image/jpeg', fileSize: 1000 })),
      await keep(send(who, 'post', `/pickup-guardians/${guardianEntry}/deactivate`, {})),
      await keep(send(who, 'put', `/habits/${w.students.rizky}/${today}`, { habits: { bangun_pagi: true } })),
      await keep(send(who, 'post', `/student-billing/installments/${installment}/payments`, { method: 'qris' })),
    ];
    await onlyWhileAssigned(calls, end);
  });
});

describe('a wali kelas who was replaced', () => {
  it('gets no kept penjemput registration or unlisted check-out decision', async () => {
    const wali = await person('guru');
    await setWali(wali.id);
    const eventId = await inSchool((tx) =>
      made(tx.insert(schema.pickupEvents).values({ schoolId: w.school, schoolDate: today, clientEventId: uuidv7(), studentId: w.students.sinta, enrollmentId: w.enrollments.sinta, pickupName: 'Tetangga', unlistedPhotoKey: 'x', status: 'held' }).returning()),
    );
    const registration = send(wali, 'post', `/students/${w.students.sinta}/pickup-guardians`, { name: 'Kakek', relation: 'lainnya', phoneNumber: '+628123450000', photoId: uuidv7() });
    const decision = await keep(send(wali, 'post', `/pickups/${eventId}/deny`, {}));
    // No photo was uploaded: the registration is kept as the validation answer it got, and is checked all the same.
    const key = `putar-${uuidv7()}`;
    await registration(key).expect(400);
    await expectReplayed([decision]);
    await setWali(w.users.guru);
    await expectRefusedLikeANewRequest([decision], 404);
    await registration(key).expect(404);
  });
});

describe('a wali kelas asking for the class files', () => {
  it('gets no kept export or character report answer after being replaced', async () => {
    const wali = await person('guru');
    await setWali(wali.id);
    const semesterId = await inSchool((tx) => made(tx.insert(schema.semesters).values({ schoolId: w.school, academicYearId: yearId, number: 1, startsOn: '2026-07-01', endsOn: '2026-12-31' }).returning()));
    const exported = await keep(send(wali, 'post', '/exports', { format: 'xlsx', semesterId, classId }));
    const report = await keep(send(wali, 'post', '/exports/character-reports', { semesterId, classId }));
    await expectReplayed([exported, report]);
    await setWali(w.users.guru);
    await expectRefusedLikeANewRequest([exported], 404);
    await expectRefusedLikeANewRequest([report], 403);
  });
});

describe('a coach who left the activity', () => {
  it('gets no kept member list', async () => {
    const coach = await person('guru');
    const activityId = await inSchool(async (tx) => {
      const id = await made(tx.insert(schema.activities).values({ schoolId: w.school, academicYearId: yearId, name: 'Paskibra', kind: 'ekskul', location: 'sekolah' }).returning());
      await tx.insert(schema.activityCoaches).values({ schoolId: w.school, activityId: id, userId: coach.id });
      return id;
    });
    const kept = await keep(send(coach, 'put', `/activities/${activityId}/members`, { enrollmentIds: [w.enrollments.rizky] }));
    await onlyWhileAssigned([kept], () => inSchool((tx) => tx.delete(schema.activityCoaches).where(eq(schema.activityCoaches.activityId, activityId))));
  });
});

describe('a PKL supervisor who was replaced', () => {
  it('school mentor: no kept journal review or day decision', async () => {
    const mentor = await person('guru');
    const p = await placement({ enrollmentId: w.enrollments.rizky, schoolMentorId: mentor.id });
    const { journalId, sessionId } = await inSchool(async (tx) => ({
      journalId: await made(tx.insert(schema.pklJournals).values({ schoolId: w.school, placementId: p.id, schoolDate: day(-2), activity: 'Merakit PC' }).returning()),
      sessionId: await made(tx.insert(schema.attendanceSessions).values({ schoolId: w.school, schoolDate: day(-3), mode: 'pkl', ownerType: 'class', ownerId: classId, pklPlacementId: p.id }).returning()),
    }));
    const calls = [
      await keep(send(mentor, 'post', `/pkl/journals/${journalId}/review`, { decision: 'approved' })),
      await keep(send(mentor, 'post', `/pkl/days/${sessionId}/decide`, { status: 'S' })),
    ];
    await onlyWhileAssigned(calls, () => p.set({ schoolMentorId: w.users.pembimbing }));
    await p.cancel();
  });

  it('industry mentor: no kept student list or assessment', async () => {
    const mentor = await person('pembimbing_industri');
    const other = await person('pembimbing_industri');
    const lost = await placement({ enrollmentId: w.enrollments.sinta, industryMentorId: mentor.id });
    const second = await placement({ enrollmentId: w.enrollments.bayu, industryMentorId: mentor.id });
    const disputed = await inSchool(async (tx) => {
      const at = new Date();
      const pending = (placementId: string) => ({ schoolId: w.school, placementId, schoolDate: today, kind: 'in' as const, recordedAt: at, deviceTime: at, ...DUDI_POINT, distanceM: 10, confirmStatus: 'pending' as const });
      const rows = await tx.insert(schema.pklCheckins).values([pending(lost.id), pending(second.id)]).returning();
      return rows[0]?.id ?? '';
    });
    const aspectId = await inSchool((tx) => made(tx.insert(schema.pklAssessmentAspects).values({ schoolId: w.school, name: 'Kerja sama', position: 1 }).returning()));
    const all = await keep(send(mentor, 'post', '/pkl/checkins/confirm', { date: day(-1) }));
    const calls = [
      await keep(send(mentor, 'post', `/pkl/checkins/${disputed}/dispute`, { reason: 'Tidak datang' })),
      await keep(send(mentor, 'put', `/pkl/placements/${lost.id}/assessment`, { scores: [{ aspectId, score: 80 }] })),
    ];
    await expectReplayed([all]);
    await onlyWhileAssigned(calls, () => lost.set({ industryMentorId: other.id }));
    // "Confirm all" names no student: a new request succeeds without the lost one, the kept list is refused.
    const res = await all.send(all.key).expect(404);
    expect(res.text).not.toContain('SINTA');
  });
});

describe('a pengawas who was moved from the room', () => {
  it('gets no kept check-in answer (403, as a new request)', async () => {
    const pengawas = await person('guru');
    const roomId = await inSchool(async (tx) => {
      const periodId = await made(tx.insert(schema.examPeriods).values({ schoolId: w.school, academicYearId: yearId, name: 'PAS Uji', startsOn: day(-1), endsOn: day(1) }).returning());
      const id = await made(tx.insert(schema.examRooms).values({ schoolId: w.school, periodId, name: 'R1', supervisorId: pengawas.id }).returning());
      await tx.insert(schema.examSeats).values({ schoolId: w.school, periodId, roomId: id, enrollmentId: w.enrollments.rizky, seatNo: 1 });
      return id;
    });
    const kept = await keep(send(pengawas, 'post', `/exam/rooms/${roomId}/attendance`, { enrollmentId: w.enrollments.rizky }));
    await onlyWhileAssigned([kept], () => inSchool((tx) => tx.update(schema.examRooms).set({ supervisorId: w.users.guru }).where(eq(schema.examRooms.id, roomId))), 403);
  });
});
