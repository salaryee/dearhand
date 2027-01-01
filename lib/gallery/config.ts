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
  unlockThreshold: intEnv('INITIAL_VOTES_TO_UNLOCK', 3),
  /** votes needed when the visitor arrived through a shared link (?ref=...) */
  referralUnlockThreshold: intEnv('REF_UNLOCK_VOTES', 1),
  /** votes on the same day (Asia/Seoul) that earn the daily guaranteed-match reward */
  boostDailyVotes: intEnv('BOOST_DAILY_VOTES', 5),
  /** priority-match exposures granted each day the voter reaches BOOST_DAILY_VOTES (+10) */
  boostGuaranteeMatches: intEnv('BOOST_GUARANTEE_MATCHES', 10),
  /** legacy boost window (hours) — unused by the concrete guarantee, kept for compatibility */
  boostHours: intEnv('BOOST_HOURS', 24),
  /** distinct reporters needed to auto-hide a hand */
  reportsToHide: intEnv('REPORTS_TO_HIDE', 3),
  /** minimum samples before /h/[code] shows a percentile / picked-by percentage */
  minMatchesForRank: intEnv('MIN_MATCHES_FOR_RANK', 20),
  minOppVotesForPick: intEnv('MIN_OPP_VOTES_FOR_PICK', 10),
  /** result card v2 — below this many opposite-gender picks the card says `아직 {n}명 참여 중` */
  minPicksForCard: intEnv('MIN_PICKS_FOR_CARD', 5),
  /** explicit demo placeholder hands + votes — never loaded unless DEMO_SEED=true */
  demoSeed: process.env.DEMO_SEED === 'true',
  /** where the mock store keeps its JSON + uploaded images */
  dataDir: process.env.GALLERY_DATA_DIR || '.data',
  /** max accepted upload size after base64 decoding (bytes) — 500 KB */
  maxImageBytes: intEnv('MAX_IMAGE_BYTES', 500 * 1024),
  /** hard ceiling on the raw data-URL string before we even decode it */
  maxImageDataUrlChars: intEnv('MAX_IMAGE_DATA_URL_CHARS', 1_500_000),
  pendingTtlMinutes: intEnv('VERIFY_PENDING_TTL_MINUTES', 15),
  /** Vision AI cost guards: per-IP and global daily verify calls (Asia/Seoul day) */
  visionDailyIpLimit: intEnv('VISION_DAILY_IP_LIMIT', 3),
  visionDailyGlobalLimit: intEnv('VISION_DAILY_GLOBAL_LIMIT', 200),
  /** simple in-memory report rate limit per IP hash per hour */
  reportRateLimitPerHour: intEnv('REPORT_RATE_LIMIT_PER_HOUR', 10),
  /** salt mixed into every IP hash (set IP_HASH_SALT in production) */
  ipHashSalt: process.env.IP_HASH_SALT || 'dearhand-gallery-ip-salt-v1',
} as const;

/**
 * Real-only 1:1 comparison gate: a gender opens the blind duel only once it has at least this
 * many active REAL hands (`isDemo === false`, not deleted). Demo/seed hands never count.
 */
export const MIN_REAL_HANDS_PER_GENDER = 10;

export const COOKIE_VID = 'dh_vid';
export const COOKIE_LANG = 'dh_lang';

/** anonymous voter id that is also the session key (never a login) */
export function hasSupabase(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
