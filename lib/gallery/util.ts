/** Small date / id helpers shared by the gallery server code. */

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function nowIso(): string {
  return new Date().toISOString();
}

/** YYYY.MM in Asia/Seoul (registration stamp shown as `2026.12`) */
export function todayYm(now: Date = new Date()): string {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  return `${y}.${m}`;
}

/** YYYY-MM-DD in Asia/Seoul (used for daily limits and IP-hash salting) */
export function kstDate(now: Date = new Date()): string {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(kst.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** ISO instant of the most recent Asia/Seoul midnight (start of "today") */
export function startOfTodayKstIso(now: Date = new Date()): string {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const midnightKst = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate());
  return new Date(midnightKst - KST_OFFSET_MS).toISOString();
}

export function addHoursIso(iso: string, hours: number): string {
  return new Date(new Date(iso).getTime() + hours * 3600 * 1000).toISOString();
}

export function addMinutesIso(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60 * 1000).toISOString();
}

/**
 * Convert a 0..100 percentage into the "out of 10" integer used in `10명 중 {n}명이 끌렸어요`.
 * Returns null while the sample is below the minimum (the caller shows the collecting copy
 * `첫인상 쌓이는 중` instead of a number). 0..100 → 1..10 so 100% reads `10명 중 10명`.
 */
export function tenOfTen(pct: number | null, sample: number, minSample: number): number | null {
  if (pct === null || sample < minSample) return null;
  return Math.max(1, Math.min(10, Math.round(pct / 10)));
}

/** ISO 3166-1 alpha-2 → localized country name (`KR` → `한국`), falling back to the code. */
export function countryName(locale: string, code: string): string {
  try {
    const dn = new Intl.DisplayNames([locale], { type: 'region' });
    return dn.of(code) ?? code;
  } catch {
    return code;
  }
}

/** short public archive code (no 0/1/l/o/i ambiguity) */
const CODE_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';

export function makeCode(len = 5): string {
  const bytes = new Uint8Array(len);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i += 1) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return out;
}

export function randomId(): string {
  return globalThis.crypto.randomUUID();
}

export function randomToken(): string {
  const bytes = new Uint8Array(24);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
