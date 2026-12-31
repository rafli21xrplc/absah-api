import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { idempotent } from '../src/shared/idempotency';

// ADR 0006: every idempotent route names who may get its kept answer; the routes that skip the check are listed here.
const MODULES = new URL('../src/modules/', import.meta.url);

/** "file route" of every route mounted with replayToCaller, directly or through a named middleware. */
function exceptions(): string[] {
  const files = readdirSync(MODULES, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));
  return files.flatMap((file) => {
    const lines = readFileSync(new URL(file, MODULES), 'utf8').split('\n');
    const names = ['replayToCaller', ...lines.flatMap((l) => (l.includes('replayToCaller') ? (/const (\w+) = idempotent\(/.exec(l)?.[1] ?? []) : []))];
    return lines.flatMap((line) => {
      const path = /(?:router\.\w+|post|put|patch)\('([^']+)'/.exec(line)?.[1];
      return path && names.some((n) => new RegExp(`\\b${n}\\b`).test(line)) ? [`${file} ${path}`] : [];
    });
  });
}

describe('routes whose kept answer is replayed without a check', () => {
  it('are the caller’s own data and the kiosk calls, nothing else', () => {
    expect(exceptions().sort()).toEqual([
      'gate/http/kiosk.ts /kiosk/checkouts',
      'gate/http/kiosk.ts /kiosk/heartbeat',
      'gate/http/kiosk.ts /kiosk/pickup-photos',
      'gate/http/kiosk.ts /kiosk/scans',
      'gate/http/kiosk.ts /kiosk/unlisted-pickups',
      'gate/http/kiosk.ts /kiosk/visitor-photos',
      'gate/http/kiosk.ts /kiosk/visitors',
      'notify/http/preferences.ts /portal/notification-preferences',
      'notify/http/push.ts /push/subscriptions',
      'notify/http/push.ts /push/subscriptions/remove',
      'pkl/http/checkins.ts /pkl/checkins',
      'teacher/http/attendance.ts /teacher-attendance/check-in',
      'teacher/http/attendance.ts /teacher-attendance/check-out',
    ]);
  });

  it('cannot be had by leaving the check out', () => {
    // @ts-expect-error authorizeReplay is required
    expect(() => idempotent({})).not.toThrow();
    // @ts-expect-error there is no default
    expect(() => idempotent()).toThrow();
  });
});
