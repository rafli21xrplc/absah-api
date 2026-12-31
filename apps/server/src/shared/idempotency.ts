import { createHash } from 'node:crypto';
import { IDEMPOTENCY_KEY_HEADER, IDEMPOTENT_REPLAYED_HEADER, IdempotencyKey } from '@absah/contracts';
import { schema, sensitive, type Tx } from '@absah/db';
import { and, eq, isNull, sql } from 'drizzle-orm';
import type { Request, RequestHandler, Response } from 'express';
import { authorize } from './authorize';
import { canonicalJson } from './canonical-json';
import { getActor, getCtx } from './context';
import { withTenant } from './db';
import { ConflictError, IdempotencyInProgressError, IdempotencyKeyReusedError, ValidationError } from './errors';
import type { Policy } from './policy';

/** How long a key (and its stored response) is kept. */
export const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
/** After this, an unfinished request is presumed dead and the key may be taken over. */
export const IDEMPOTENCY_LOCK_MS = 60 * 1000;

type Scope = { schoolId: string; userId: string | null };
type Claim =
  | { kind: 'run'; id: string }
  | { kind: 'replay'; status: number; body: string | null };

/**
 * Idempotency-Key handling for mutating endpoints (PLT-13). Mount after resolveContext with a
 * school and after express.json:
 *
 *   same key + same request   -> stored response, header Idempotent-Replayed: true
 *   same key + other request  -> 422 IDEMPOTENCY_KEY_REUSED
 *   same key, first one busy  -> 409 IDEMPOTENCY_IN_PROGRESS
 *
 * Responses below 500 are stored (encrypted) for 24 hours; a 5xx frees the key so the client can
 * retry. Known gap: if the process dies after the handler commits but before the response is
 * stored, a retry after the lock expires (60 s) runs the handler again. Handlers that must never
 * double-apply also need a natural guard (unique constraint or state check), as membership
 * status changes have.
 *
 * A replay never reaches the handler, so checks made inside a use case do not run again. A route
 * whose answer only some people may read passes authorizeReplay (the rule of its use case, about
 * rights only, never about the state of the data). A route whose answer holds a secret also passes
 * answer 'once': its success is kept without the body and a resend gets 409 shown_once (ADR 0006).
 */
/** The caller an Idempotency-Key belongs to: the signed-in user by default. */
export type IdempotencyScopeOf = (req: Request) => Scope;
const userScope: IdempotencyScopeOf = (req) => {
  const ctx = getCtx(req);
  if (!ctx.schoolId) throw new Error('idempotent() must run after resolveContext with a school');
  return { schoolId: ctx.schoolId, userId: ctx.userId };
};

/** Throw what a new request would get (403 or 404) to refuse the caller. */
/** `kept` is the stored answer (parsed), for answers whose rows the request alone does not name. */
export type ReplayCheck = (req: Request, kept: unknown) => void | Promise<void>;

/** For routes whose use case asks only for a role: the same policy, asked again. */
export const replayAllowedBy = (policy: Policy): ReplayCheck => (req) => authorize(getActor(req), policy);

/** Named exception: the answer is only about the caller, or their right was checked before idempotent(). */
export const replayToCaller: ReplayCheck = () => undefined;

export interface IdempotencyOptions {
  /** Runs only when a stored answer is about to be replayed. */
  authorizeReplay?: ReplayCheck;
  /** Who owns the keys, e.g. a kiosk device (kioskIdempotencyScope); the signed-in user by default. */
  scopeOf?: IdempotencyScopeOf;
  /** 'once' for answers that hold a secret; 'stored' by default. */
  answer?: 'stored' | 'once';
}

export function idempotent({ authorizeReplay, scopeOf = userScope, answer = 'stored' }: IdempotencyOptions = {}): RequestHandler {
  const once = (status: number) => answer === 'once' && status < 300;
  return async (req, res, next) => {
    try {
      const raw = req.get(IDEMPOTENCY_KEY_HEADER);
      if (raw === undefined) {
        throw new ValidationError([{ path: IDEMPOTENCY_KEY_HEADER, message: 'Header wajib diisi.' }]);
      }
      const parsed = IdempotencyKey.safeParse(raw);
      if (!parsed.success) {
        throw new ValidationError([{ path: IDEMPOTENCY_KEY_HEADER, message: 'Format tidak valid.' }]);
      }

      const scope = scopeOf(req);
      const claim = await claimKey(scope, parsed.data, requestHash(req));

      if (claim.kind === 'replay') {
        await authorizeReplay?.(req, claim.body === null ? null : (JSON.parse(claim.body) as unknown));
        res.setHeader('Cache-Control', 'no-store');
        // Also for rows that still hold a secret: the body is never sent again.
        if (once(claim.status)) {
          throw new ConflictError('Permintaan ini sudah diproses. Rahasianya hanya tampil sekali. Buat yang baru.', { reason: 'shown_once' });
        }
        res.setHeader(IDEMPOTENT_REPLAYED_HEADER, 'true');
        if (claim.body === null) res.status(claim.status).end();
        else res.status(claim.status).type('application/json').send(claim.body);
        return;
      }

      captureResponse(req, res, scope, claim.id, (status, body) => (once(status) ? null : body));
      next();
    } catch (err) {
      next(err);
    }
  };
}

/** sha256 over method, path (with query) and the canonical JSON body. */
export function requestHash(req: Pick<Request, 'method' | 'originalUrl' | 'body'>): string {
  return createHash('sha256')
    .update(`${req.method} ${req.originalUrl}\n${canonicalJson(req.body ?? null)}`)
    .digest('base64url');
}

async function claimKey(scope: Scope, key: string, hash: string): Promise<Claim> {
  return withTenant(scope, async (tx) => {
    const now = Date.now();
    const fresh = {
      requestHash: hash,
      status: 'in_progress' as const,
      responseStatus: null,
      responseBody: null,
      lockedUntil: new Date(now + IDEMPOTENCY_LOCK_MS),
      expiresAt: new Date(now + IDEMPOTENCY_TTL_MS),
    };

    const inserted = await tx
      .insert(schema.idempotencyKeys)
      .values({ ...fresh, schoolId: scope.schoolId, userId: scope.userId, key })
      .onConflictDoNothing()
      .returning({ id: schema.idempotencyKeys.id });
    if (inserted[0]) return { kind: 'run', id: inserted[0].id };

    // Someone holds the key: lock the row so two retries cannot both take it over.
    const [row] = await tx
      .select()
      .from(schema.idempotencyKeys)
      .where(keyFilter(scope, key))
      .for('update');
    if (!row) throw new IdempotencyInProgressError(); // deleted (5xx) between our two statements

    const expired = row.expiresAt.getTime() <= now;
    const abandoned = row.status === 'in_progress' && row.lockedUntil.getTime() <= now;
    if (expired || abandoned) {
      await tx.update(schema.idempotencyKeys).set(fresh).where(eq(schema.idempotencyKeys.id, row.id));
      return { kind: 'run', id: row.id };
    }
    if (row.requestHash !== hash) throw new IdempotencyKeyReusedError();
    if (row.status === 'in_progress') throw new IdempotencyInProgressError();
    return { kind: 'replay', status: row.responseStatus ?? 200, body: row.responseBody?.reveal() ?? null };
  });
}

function keyFilter(scope: Scope, key: string) {
  const t = schema.idempotencyKeys;
  return and(
    eq(t.schoolId, scope.schoolId),
    scope.userId === null ? isNull(t.userId) : eq(t.userId, scope.userId),
    eq(t.key, key),
  );
}

/**
 * Stores the response before it is sent, so a client that retries right after getting an answer
 * sees the replay, never a 409. res.send/end without json() is covered on 'finish' (body null).
 */
function captureResponse(req: Request, res: Response, scope: Scope, id: string, keep: (status: number, body: string | null) => string | null): void {
  let settled = false;
  const settle = (tx: (t: Tx) => Promise<unknown>) => {
    settled = true;
    return withTenant(scope, tx).catch((err: unknown) => {
      req.log.error({ err, requestId: req.requestId }, 'idempotency: failed to store result');
    });
  };
  const store = (status: number, sent: string | null) => {
    const body = keep(status, sent);
    return status >= 500
      ? settle((tx) => tx.delete(schema.idempotencyKeys).where(eq(schema.idempotencyKeys.id, id)))
      : settle((tx) =>
          tx
            .update(schema.idempotencyKeys)
            .set({
              status: 'completed',
              responseStatus: status,
              responseBody: body === null ? null : sensitive(body),
              lockedUntil: sql`now()`,
            })
            .where(eq(schema.idempotencyKeys.id, id)),
        );
  };

  const json = res.json.bind(res);
  res.json = (body: unknown) => {
    if (settled) return json(body);
    void store(res.statusCode, JSON.stringify(body) ?? null).then(() => json(body));
    return res;
  };
  res.on('finish', () => {
    if (!settled) void store(res.statusCode, null);
  });
}
