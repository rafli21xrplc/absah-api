import { schema } from '@absah/db';
import { and, eq, sql } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDb, withTenant } from '../src/shared/db';
import { buildTestApp, enableTotp, signIn, type Agent } from './harness';

const t = buildTestApp();
afterAll(() => t.cleanup());

// A stored buku penghubung answer is the whole thread: it goes back only to someone who may still have it (SEC-01 B1).
type Person = { id: string; agent: Agent };
type Call = { path: string; body: object; key: string; first: unknown };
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
/** An error answer without the id that differs on every request. */
const refused = (res: { body: unknown }) => ({ ...(res.body as object), requestId: undefined });

async function person(name: string, role: Role): Promise<Person> {
  const u = await t.staff(name);
  await t.member(school, u.id, role);
  const agent = t.agent();
  await signIn(agent, u.email).expect(200);
  return { id: u.id, agent };
}

async function call(who: Person, path: string, body: object): Promise<Call> {
  const c = { path, body, key: key() };
  return { ...c, first: (await send(who, c).expect(200)).body as unknown };
}

/** One message and its retraction, both with keys that are kept for resending. */
async function postAndRetract(who: Person): Promise<Call[]> {
  const posted = await call(who, `/students/${child}/messages`, { body: `Pesan ${uuidv7()}` });
  const own = (posted.first as Thread).messages.filter((m) => m.mine).at(-1);
  return [posted, await call(who, `/messages/${own?.id}/retract`, {})];
}

async function expectSameAnswer(who: Person, calls: Call[]) {
  for (const c of calls) {
    const res = await send(who, c).expect(200);
    expect(res.headers['idempotent-replayed']).toBe('true');
    expect(res.body).toEqual(c.first);
  }
}

async function expectRefusedLikeANewRequest(who: Person, calls: Pick<Call, 'path' | 'body' | 'key'>[], status: number) {
  for (const c of calls) {
    const fresh = await send(who, { ...c, key: key() }).expect(status);
    const res = await send(who, c).expect(status);
    expect(res.headers['idempotent-replayed']).toBeUndefined();
    expect(refused(res)).toEqual(refused(fresh));
    expect(res.text).not.toMatch(/RAHASIA|ANI PUTAR/);
  }
}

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
  let calls: Call[];
  beforeAll(async () => {
    calls = await postAndRetract(who());
  });

  it('gives the same answers while still a participant', async () => {
    await expectSameAnswer(who(), calls);
  });

  describe('afterwards', () => {
    beforeAll(async () => {
      await revoke();
    });

    it.each([
      ['posting', 0],
      ['retracting', 1],
    ])('answers %s like a new request (404)', async (_route, i) => {
      await expectRefusedLikeANewRequest(who(), calls.slice(i, i + 1), 404);
    });
  });
});

describe('replay for a guru who became admin', () => {
  it('does not post for them again: admins only read (403)', async () => {
    const posted = await call(promoted, `/students/${child}/messages`, { body: 'Pesan sebelum jadi admin' });
    await getDb().db.update(schema.memberships).set({ role: 'admin' }).where(and(eq(schema.memberships.schoolId, school), eq(schema.memberships.userId, promoted.id)));
    await withTenant({ schoolId: school, userId: null }, (tx) => tx.delete(schema.scheduleSlots).where(eq(schema.scheduleSlots.teacherId, promoted.id)));
    await enableTotp(promoted.agent);
    await expectRefusedLikeANewRequest(promoted, [posted], 403);
  });
});

describe('retracting a permanent message after losing access', () => {
  it('answers 404, not that the 15 minutes are over', async () => {
    const former = await person('Wali Sementara', 'guru');
    await withTenant({ schoolId: school, userId: null }, (tx) => tx.update(schema.classes).set({ homeroomTeacherId: former.id }).where(eq(schema.classes.id, classId)));
    const posted = await call(former, `/students/${child}/messages`, { body: 'Pesan lama' });
    const id = (posted.first as Thread).messages.filter((m) => m.mine).at(-1)?.id;
    await getDb().db.execute(sql`update communication_messages set created_at = now() - interval '16 minutes' where id = ${id}::uuid`);
    const c = { path: `/messages/${id}/retract`, body: {}, key: key() };
    await send(former, c).expect(409);
    await withTenant({ schoolId: school, userId: null }, (tx) => tx.update(schema.classes).set({ homeroomTeacherId: null }).where(eq(schema.classes.id, classId)));
    await expectRefusedLikeANewRequest(former, [c], 404);
  });
});
