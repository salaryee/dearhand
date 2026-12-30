/**
 * Server-side configuration for the warm-gallery MVP.
 * Every value has a safe default so the whole flow runs locally with no env at all.
 */

function intEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export const GALLERY = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://dearhand.com',
  /** votes needed before /upload opens (set 0 for a cold-start launch with no gate) */
  unlockThreshold: intEnv('INITIAL_VOTES_TO_UNLOCK', 10),
  /** votes on the same day (Asia/Seoul) that keep the 2x boost active */
  boostDailyVotes: intEnv('BOOST_DAILY_VOTES', 5),
  boostHours: intEnv('BOOST_HOURS', 24),
  /** distinct reporters needed to auto-hide a hand */
  reportsToHide: intEnv('REPORTS_TO_HIDE', 3),
  /** explicit demo placeholder hands + votes — never loaded unless DEMO_SEED=true */
  demoSeed: process.env.DEMO_SEED === 'true',
  /** where the mock store keeps its JSON + uploaded images */
  dataDir: process.env.GALLERY_DATA_DIR || '.data',
  /** max accepted upload size (base64 data URL characters) */
  maxImageDataUrlChars: intEnv('MAX_IMAGE_DATA_URL_CHARS', 6_000_000),
  pendingTtlMinutes: intEnv('VERIFY_PENDING_TTL_MINUTES', 15),
} as const;

export const COOKIE_VID = 'dh_vid';
export const COOKIE_LANG = 'dh_lang';

/** anonymous voter id that is also the session key (never a login) */
export function hasSupabase(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
