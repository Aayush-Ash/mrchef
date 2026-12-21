/**
 * Per-user and per-IP sliding-window rate limits, kept in memory. One server
 * only; use Redis (same interface) when running several instances.
 */
import { tooMany } from './errors';

export type LimitName = 'generate' | 'chat' | 'scan' | 'write' | 'read';

const LIMITS: Record<LimitName, { perUser: number; perIp: number; windowMs: number }> = {
  generate: { perUser: 8, perIp: 20, windowMs: 60_000 },
  scan: { perUser: 10, perIp: 25, windowMs: 60_000 },
  chat: { perUser: 20, perIp: 40, windowMs: 60_000 },
  write: { perUser: 60, perIp: 120, windowMs: 60_000 },
  read: { perUser: 240, perIp: 480, windowMs: 60_000 },
};

// On globalThis so every route bundle in the same process shares one counter.
const g = globalThis as unknown as { __leanmenuHits?: Map<string, number[]> };
const hits = (g.__leanmenuHits ??= new Map<string, number[]>());

function take(key: string, limit: number, windowMs: number, now: number): number | null {
  const since = now - windowMs;
  const list = (hits.get(key) ?? []).filter((t) => t > since);
  if (list.length >= limit) {
    hits.set(key, list);
    return Math.ceil((list[0] + windowMs - now) / 1000);
  }
  list.push(now);
  hits.set(key, list);
  return null;
}

/** Throws a 429 AppError when either the user or the IP is over the limit. */
export function enforceRateLimit(name: LimitName, userId: string, ip: string, now = Date.now()): void {
  const cfg = LIMITS[name];
  const userWait = take(`${name}:u:${userId}`, cfg.perUser, cfg.windowMs, now);
  const ipWait = userWait === null ? take(`${name}:ip:${ip}`, cfg.perIp, cfg.windowMs, now) : null;
  const wait = userWait ?? ipWait;
  if (wait !== null) {
    throw tooMany(`Too many requests. Try again in ${wait} seconds.`, wait);
  }
  if (hits.size > 50_000) {
    // Drop stale keys so memory stays bounded.
    for (const [k, v] of hits) if (!v.length || v[v.length - 1] < now - 120_000) hits.delete(k);
  }
}

/** For tests. */
export const resetRateLimits = () => hits.clear();
