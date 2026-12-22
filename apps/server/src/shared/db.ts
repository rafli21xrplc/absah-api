import {
  createDb,
  withAnonymous as withAnonymousOn,
  withPlatform as withPlatformOn,
  withTenant as withTenantOn,
  withUser as withUserOn,
  type DbHandle,
  type TenantContext,
  type Tx,
} from '@absah/db';
import { sql } from 'drizzle-orm';
import type { Config } from './config';

let handle: DbHandle | undefined;
let appRole = 'absah_app';

/** Opens the pooled connection once per process. */
export function initDb(config: Config): DbHandle {
  handle ??= createDb(config.DATABASE_URL);
  appRole = config.DB_APP_ROLE;
  return handle;
}

export function getDb(): DbHandle {
  if (!handle) throw new Error('Database not initialised; call initDb(config) at startup');
  return handle;
}

/** The only way request and job code should touch tenant data (CLAUDE.md rule 1). */
export function withTenant<T>(ctx: TenantContext, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return withTenantOn(getDb().db, ctx, fn, { appRole });
}

/** Cross-school lookups for one user before a school is chosen (/me/context only). */
export function withUser<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return withUserOn(getDb().db, userId, fn, { appRole });
}

/** No school, no user: for the public TPPK tracking lookup only (a SECURITY DEFINER function). */
export function withAnonymous<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return withAnonymousOn(getDb().db, fn, { appRole });
}

/**
 * Ops only: inside a withTenant transaction, runs fn as the login role (no RLS), then switches back.
 * For the few statements the app role may not run at all but that must commit with the tenant work
 * (billing:reprice). fn must filter by school itself. Never for request handling.
 */
export function asLoginRole<T>(tx: Tx, fn: () => Promise<T>): Promise<T> {
  // A savepoint: if fn fails, rolling back to it also restores the role, so a caller that catches the
  // error carries on under RLS. (If the connection itself is gone, the whole transaction is.)
  return tx.transaction(async (savepoint) => {
    await savepoint.execute(sql`select set_config('role', 'none', true)`);
    const result = await fn();
    // Releasing a savepoint keeps its settings, so switch back explicitly.
    await savepoint.execute(sql`select set_config('role', ${appRole}, true)`);
    return result;
  });
}

/**
 * Login role, no RLS scoping. Only for platform tables and cross-school maintenance jobs
 * (expiry, outbox relay, webhook inbox). Never for request handling. See CLAUDE.md.
 */
export function withPlatform<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return withPlatformOn(getDb().db, fn);
}

export async function closeDb(): Promise<void> {
  await handle?.close();
  handle = undefined;
}
