import { schema } from '@absah/db';
import { and, eq, sql } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb, withTenant } from '../src/shared/db';
import { buildTestApp, enableTotp, signIn, type Agent } from './harness';
import { expectRefusedLikeANewRequest, expectReplayed, keep, type Kept } from './replay-helpers';

const t = buildTestApp();
afterAll(() => t.cleanup());

// A stored buku penghubung answer is the whole thread: it goes back only to someone who may still have it (SEC-01 B1).
type Person = { id: string; agent: Agent };
type Call = { path: string; body: object; key: string };
type Thread = { messages: { id: string; mine: boolean }[] };
type Role = 'guru' | 'orang_tua' | 'admin';

const SECRET = 'RAHASIA: Ani sedang terapi';
let school: string;
let child: string;
let classId: string;
let guardianId: string;
let mapel: Person;
let wali: Person;
let ortu: Person;
let promoted: Person;
const key = () => `putar-${uuidv7()}`;
const send = (who: Person, c: Pick<Call, 'path' | 'body' | 'key'>) => who.agent.post(`/api/v1/liaison${c.path}`).set('X-School-Id', school).set('Idempotency-Key', c.key).send(c.body);
async function person(name: string, role: Role): Promise<Person> {
  const u = await t.staff(name);
  await t.member(school, u.id, role);
  const agent = t.agent();
  await signIn(agent, u.email).expect(200);
  return { id: u.id, agent };
}

const call = (who: Person, path: string, body: object): Promise<Kept> => keep((k) => send(who, { path, body, key: k }));

/** One message and its retraction, both with keys that are kept for resending. */
async function postAndRetract(who: Person): Promise<Kept[]> {
  const posted = await call(who, `/students/${child}/messages`, { body: `Pesan ${uuidv7()}` });
  return [posted, await call(who, `/messages/${lastOwn(posted)}/retract`, {})];
}
const lastOwn = (posted: Kept) => (posted.first.body as Thread).messages.filter((m) => m.mine).at(-1)?.id;

beforeAll(async () => {
  school = await t.school('smp', 'SMP Putar Ulang Penghubung');
  mapel = await person('Guru Mapel Putar', 'guru');
  wali = await person('Wali Kelas Putar', 'guru');
  ortu = await person('Ibu Putar', 'orang_tua');
  promoted = await person('Guru Jadi Admin', 'guru');
  await withTenant({ schoolId: school, userId: null }, async (tx) => {
    const [year] = await tx.insert(schema.academicYears).values({ schoolId: school, name: '2026/2027', startsOn: '2026-07-01', endsOn: '2027-06-30', isActive: true }).returning();
    const [cls] = await tx.insert(schema.classes).values({ schoolId: school, academicYearId: year?.id ?? '', name: '7P', grade: 7, homeroomTeacherId: wali.id }).returning();
    classId = cls?.id ?? '';
    const [student] = await tx.insert(schema.students).values({ schoolId: school, name: 'ANI PUTAR' }).returning();
    child = student?.id ?? '';
    await tx.insert(schema.enrollments).values({ schoolId: school, studentId: child, classId, academicYearId: year?.id ?? '', startsOn: '2026-07-13' });
    const [subject] = await tx.insert(schema.subjects).values({ schoolId: school, name: 'IPA' }).returning();
    const slot = { schoolId: school, academicYearId: year?.id ?? '', ownerType: 'class' as const, ownerId: classId, day: 1, subjectId: subject?.id ?? '' };
    await tx.insert(schema.scheduleSlots).values([
      { ...slot, period: 1, teacherId: mapel.id },
      { ...slot, period: 2, teacherId: promoted.id },
    ]);
    const [guardian] = await tx.insert(schema.guardians).values({ schoolId: school, name: 'Ibu Putar', userId: ortu.id }).returning();
    guardianId = guardian?.id ?? '';
    await tx.insert(schema.studentGuardians).values({ schoolId: school, studentId: child, guardianId, relation: 'ibu', isPrimary: true });
  });
  await call(ortu, `/students/${child}/messages`, { body: SECRET });
});

describe.each([
  {
    name: 'a guru mapel whose lessons moved away',
    who: () => mapel,
    revoke: () => withTenant({ schoolId: school, userId: null }, (tx) => tx.delete(schema.scheduleSlots).where(and(eq(schema.scheduleSlots.schoolId, school), eq(schema.scheduleSlots.teacherId, mapel.id)))),
  },
  {
    name: 'a wali kelas who was replaced',
    who: () => wali,
    revoke: () => withTenant({ schoolId: school, userId: null }, (tx) => tx.update(schema.classes).set({ homeroomTeacherId: null }).where(eq(schema.classes.id, classId))),
  },
  {
    name: 'a parent no longer linked to the child',
    who: () => ortu,
    revoke: () => withTenant({ schoolId: school, userId: null }, (tx) => tx.delete(schema.studentGuardians).where(eq(schema.studentGuardians.guardianId, guardianId))),
  },
])('replay for $name (role unchanged)', ({ who, revoke }) => {
  let calls: Kept[];
  beforeAll(async () => {
    calls = await postAndRetract(who());
  });

  it('gives the same answers while still a participant', async () => {
    await expectReplayed(calls);
  });

  describe('afterwards', () => {
    beforeAll(async () => {
      await revoke();
    });

    it.each([
      ['posting', 0],
      ['retracting', 1],
    ])('answers %s like a new request (404)', async (_route, i) => {
      await expectRefusedLikeANewRequest(calls.slice(i, i + 1), 404);
    });
  });
});

describe('replay for a guru who became admin', () => {
  let calls: Kept[];
  beforeAll(async () => {
    calls = await postAndRetract(promoted);
    await getDb().db.update(schema.memberships).set({ role: 'admin' }).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, promoted.id)));
    await withTenant({ schoolId: school, userId: null }, (tx) => tx.delete(schema.scheduleSlots).where(eq(schema.scheduleSlots.teacherId, promoted.id)));
    await enableTotp(promoted.agent);
  });

  it.each([
    ['posting', 0],
    ['retracting', 1],
  ])('answers %s like a new request: admins only read (403)', async (_route, i) => {
    await expectRefusedLikeANewRequest(calls.slice(i, i + 1), 403);
  });

  it('still lets them open the thread as admin, and audits it', async () => {
    const viewed = () =>
      getDb().db.select().from(schema.auditLogs).where(and(eq(schema.auditLogs.schoolId, school), eq(schema.auditLogs.action, 'liaison.thread_viewed'), eq(schema.auditLogs.actorUserId, promoted.id)));
    const before = (await viewed()).length;
    await promoted.agent.get(`/api/v1/liaison/students/${child}`).set('X-School-Id', school).expect(200);
    expect((await viewed()).length).toBe(before + 1);
  });
});

describe('resent service hours', () => {
  it('are answered again only to an admin', async () => {
    const boss = await person('Admin Jam Layanan', 'admin');
    await enableTotp(boss.agent);
    const kept = await keep((k) => boss.agent.put('/api/v1/liaison/settings').set('X-School-Id', school).set('Idempotency-Key', k).send({ startsAt: '07:00', endsAt: '15:00' }));
    await expectReplayed([kept]);
    await getDb().db.update(schema.memberships).set({ role: 'kepsek' }).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, boss.id)));
    await expectRefusedLikeANewRequest([kept], 403);
  });
});

describe('retracting a permanent message after losing access', () => {
  it('answers 404, not that the 15 minutes are over', async () => {
    const former = await person('Wali Sementara', 'guru');
    await withTenant({ schoolId: school, userId: null }, (tx) => tx.update(schema.classes).set({ homeroomTeacherId: former.id }).where(eq(schema.classes.id, classId)));
    const posted = await call(former, `/students/${child}/messages`, { body: 'Pesan lama' });
    const id = lastOwn(posted);
    await getDb().db.execute(sql`update communication_messages set created_at = now() - interval '16 minutes' where id = ${id}::uuid`);
    const c = { send: (k: string) => send(former, { path: `/messages/${id}/retract`, body: {}, key: k }), key: key() };
    await c.send(c.key).expect(409);
    await withTenant({ schoolId: school, userId: null }, (tx) => tx.update(schema.classes).set({ homeroomTeacherId: null }).where(eq(schema.classes.id, classId)));
    await expectRefusedLikeANewRequest([c], 404);
  });
});
