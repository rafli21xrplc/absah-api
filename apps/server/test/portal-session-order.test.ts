import type { ActionLinkContext } from '@absah/contracts';
import { schema, sensitive } from '@absah/db';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dayOf } from '../src/modules/portal/infrastructure/link-repo';
import { mintActionLink } from '../src/shared/action-links';
import { withTenant } from '../src/shared/db';
import { schoolDate } from '../src/shared/school-date';
import { buildTestApp } from './harness';

/**
 * The app numbers today's sessions ("Sesi 3") by the order of the answer, so it must follow the
 * lesson times. Generated sessions share one created_at and say nothing about that order.
 */
const t = buildTestApp();
afterAll(() => t.cleanup());

const today = schoolDate('Asia/Jakarta');
const weekday = new Date(`${today}T00:00:00Z`).getUTCDay() || 7;
let school: string;
let enrollment: string;
let token: string;

// Daily (no lesson time) first, as on Hari ini, then the lessons by start time. The status tells them apart.
const expected = [
  { mode: 'daily', status: null },
  { mode: 'per_period', status: 'H' },
  { mode: 'per_period', status: 'S' },
  { mode: 'per_period', status: 'I' },
];

beforeAll(async () => {
  school = await t.school('sma', 'SMA Urutan');
  await withTenant({ schoolId: school, userId: null }, async (tx) => {
    const [year] = await tx.insert(schema.academicYears).values({ schoolId: school, name: '2026/2027', startsOn: '2026-07-01', endsOn: '2027-06-30', isActive: true }).returning();
    const academicYearId = year?.id ?? '';
    const [cls] = await tx.insert(schema.classes).values({ schoolId: school, academicYearId, name: 'X-1', grade: 10 }).returning();
    const classId = cls?.id ?? '';
    const [student] = await tx.insert(schema.students).values({ schoolId: school, name: 'DEWI URUTAN' }).returning();
    const studentId = student?.id ?? '';
    const [e] = await tx.insert(schema.enrollments).values({ schoolId: school, studentId, classId, academicYearId, startsOn: '2026-07-13' }).returning();
    enrollment = e?.id ?? '';
    const [g] = await tx.insert(schema.guardians).values({ schoolId: school, name: 'Ibu Dewi', phone: sensitive('+6281200000077') }).returning();
    await tx.insert(schema.studentGuardians).values({ schoolId: school, studentId, guardianId: g?.id ?? '', relation: 'ibu', isPrimary: true });
    token = (await mintActionLink(tx, { schoolId: school, guardianId: g?.id ?? '', studentId, appUrl: 'https://absah.test' })).split('#')[1] ?? '';

    const [subject] = await tx.insert(schema.subjects).values({ schoolId: school, name: 'Matematika' }).returning();
    await tx.insert(schema.schedulePeriods).values([
      { schoolId: school, day: weekday, number: 1, startsAt: '07:00', endsAt: '07:45' },
      { schoolId: school, day: weekday, number: 2, startsAt: '07:45', endsAt: '08:30' },
      { schoolId: school, day: weekday, number: 3, startsAt: '08:30', endsAt: '09:15' },
    ]);
    const owner = { ownerType: 'class' as const, ownerId: classId };
    const slots = await tx
      .insert(schema.scheduleSlots)
      .values([3, 1, 2].map((period) => ({ schoolId: school, academicYearId, ...owner, day: weekday, period, subjectId: subject?.id ?? '' })))
      .returning({ id: schema.scheduleSlots.id, period: schema.scheduleSlots.period });
    // One insert, so one created_at, with the lessons out of order and the daily session last.
    const sessions = await tx
      .insert(schema.attendanceSessions)
      .values([
        ...slots.map((s) => ({ schoolId: school, schoolDate: today, mode: 'per_period' as const, ...owner, slotId: s.id })),
        { schoolId: school, schoolDate: today, mode: 'daily' as const, ...owner },
      ])
      .returning({ id: schema.attendanceSessions.id, slotId: schema.attendanceSessions.slotId });
    const statusOf = { 1: 'H', 2: 'S', 3: 'I' } as const;
    await tx.insert(schema.attendanceRecords).values(
      slots.map((s) => ({
        schoolId: school,
        sessionId: sessions.find((x) => x.slotId === s.id)?.id ?? '',
        enrollmentId: enrollment,
        status: statusOf[s.period as 1 | 2 | 3],
        source: 'teacher' as const,
      })),
    );
  });
});

describe('the order of today’s sessions', () => {
  it('follows the lesson times on the action link (/t)', async () => {
    const res = await request(t.app).get('/api/v1/links/context').set('Authorization', `Link ${token}`).expect(200);
    expect((res.body as ActionLinkContext).today.sessions).toEqual(expected);
  });

  // GET /portal/attendance leaves the sessions out of its answer, so the shared query is asked directly.
  it('follows the lesson times in the day the portal reads', async () => {
    const day = await withTenant({ schoolId: school, userId: null }, (tx) => dayOf(tx, enrollment, today));
    expect(day.sessions).toEqual(expected);
  });
});
