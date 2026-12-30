/**
 * In-memory abuse guards (one server process; resets on restart).
 * - Report abuse: per-IP SHA-256 hash (salt + Asia/Seoul date inside) + hourly rate limit.
 * - Vision AI cost: per-IP daily verify limit (default 3) + global daily circuit breaker (default 200).
 * Raw IPs are never stored — only the salted date hash.
 */
import { createHash } from 'node:crypto';
import { GALLERY } from './config';
import { kstDate } from './util';

type Limits = {
  visionIp: Map<string, number>;
  visionGlobal: Map<string, number>;
  reports: Map<string, number[]>;
};

type GlobalWithLimits = typeof globalThis & { __dhGalleryLimits?: Limits };

function limits(): Limits {
  const g = globalThis as GlobalWithLimits;
  if (!g.__dhGalleryLimits) {
    g.__dhGalleryLimits = { visionIp: new Map(), visionGlobal: new Map(), reports: new Map() };
  }
  return g.__dhGalleryLimits;
}

/** sha256(`${kstDate}|${scope}|${salt}|${ip}`) — never the raw IP */
export function hashIp(ip: string, scope: 'report' | 'vision', now: Date = new Date()): string {
  return createHash('sha256').update(`${kstDate(now)}|${scope}|${GALLERY.ipHashSalt}|${ip}`).digest('hex');
}

/** first IP of x-forwarded-for (falls back to x-real-ip) */
export function clientIpFromHeaders(headers: Headers): string {
  const xff = headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const real = headers.get('x-real-ip');
  if (real && real.trim()) return real.trim();
  return 'unknown';
}

export type VisionGate =
  | { ok: true }
  | { ok: false; status: 429 | 503; code: 'vision_ip_limit' | 'vision_circuit_open' };

/** Consume one Vision verify slot for this IP/day, unless a limit is already reached. */
export function consumeVisionSlot(ip: string, now: Date = new Date()): VisionGate {
  const l = limits();
  const date = kstDate(now);
  const ipHash = hashIp(ip, 'vision', now);
  const ipCount = l.visionIp.get(ipHash) ?? 0;
  if (GALLERY.visionDailyIpLimit > 0 && ipCount >= GALLERY.visionDailyIpLimit) {
    return { ok: false, status: 429, code: 'vision_ip_limit' };
  }
  const globalCount = l.visionGlobal.get(date) ?? 0;
  if (GALLERY.visionDailyGlobalLimit > 0 && globalCount >= GALLERY.visionDailyGlobalLimit) {
    return { ok: false, status: 503, code: 'vision_circuit_open' };
  }
  l.visionIp.set(ipHash, ipCount + 1);
  l.visionGlobal.set(date, globalCount + 1);
  return { ok: true };
}

/** true when this IP is still under the hourly report limit; records the attempt. */
export function consumeReportSlot(ip: string, now: Date = new Date()): boolean {
  if (GALLERY.reportRateLimitPerHour <= 0) return true;
  const l = limits();
  const key = hashIp(ip, 'report', now);
  const cutoff = now.getTime() - 3600 * 1000;
  const recent = (l.reports.get(key) ?? []).filter((t) => t > cutoff);
  if (recent.length >= GALLERY.reportRateLimitPerHour) {
    l.reports.set(key, recent);
    return false;
  }
  recent.push(now.getTime());
  l.reports.set(key, recent);
  return true;
}
