import type { Test } from 'supertest';
import { uuidv7 } from 'uuidv7';
import { expect } from 'vitest';

/** Sends one fixed request with the given Idempotency-Key. */
export type Send = (key: string) => Test;
/** A request that succeeded once, kept to be resent the way an offline queue would. */
export interface Kept {
  send: Send;
  key: string;
  first: { status: number; body: unknown };
}

export async function keep(send: Send): Promise<Kept> {
  const key = `putar-${uuidv7()}`;
  const res = await send(key);
  expect(res.status, res.text).toBeLessThan(300);
  return { send, key, first: { status: res.status, body: res.body as unknown } };
}

/** An error answer without the id that differs on every request. */
const comparable = (res: { body: unknown }) => ({ ...(res.body as object), requestId: undefined });

export async function expectReplayed(kept: Kept[]): Promise<void> {
  for (const k of kept) {
    const res = await k.send(k.key).expect(k.first.status);
    expect(res.headers['idempotent-replayed']).toBe('true');
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toEqual(k.first.body);
  }
}

/** The resend is answered exactly like the same request with a new key, with nothing of the old answer. */
export async function expectRefusedLikeANewRequest(kept: Pick<Kept, 'send' | 'key'>[], status: number): Promise<void> {
  for (const k of kept) {
    const fresh = await k.send(`putar-${uuidv7()}`).expect(status);
    const res = await k.send(k.key).expect(status);
    expect(res.headers['idempotent-replayed']).toBeUndefined();
    expect(comparable(res)).toEqual(comparable(fresh));
  }
}

export async function expectShownOnce(kept: Kept): Promise<void> {
  const res = await kept.send(kept.key).expect(409);
  expect(res.body).toMatchObject({ code: 'CONFLICT', details: { reason: 'shown_once' } });
  expect(res.headers['cache-control']).toBe('no-store');
  expect(res.headers['idempotent-replayed']).toBeUndefined();
}
