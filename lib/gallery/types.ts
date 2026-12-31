/**
 * DearHand — Warm Gallery (global hand-back 1:1 blind battle) — shared domain types.
 */

export type Locale = 'en' | 'ko' | 'ja' | 'es' | 'zh-TW';

export type Gender = 'F' | 'M';

export type AgeBand = '20s' | '30s' | '40s' | '50s+';

export const AGE_BANDS: readonly AgeBand[] = ['20s', '30s', '40s', '50s+'] as const;

/** 5×2 — "What your hands mostly do" (10 required chips) */
export const HAND_TYPES = [
  'keyboard_office',
  'craft_kitchen',
  'draw_design',
  'music_art',
  'care_health',
  'tools_field',
  'sports_fitness',
  'service_drive',
  'home_family',
  'study_other',
] as const;
export type HandType = (typeof HAND_TYPES)[number];

export type HandStatus = 'active' | 'hidden' | 'deleted';

/** One row of the result card's `손등 분위기 균형` bars: `{ label, score }` — score is an integer 55..96. */
export type MoodBar = { label: string; score: number };

/**
 * Result-card report generated once at registration (same Vision call as the 3 checks + note).
 * Stored in `hands.ai_report` (jsonb, nullable). Legacy / demo rows have `null` and use the
 * locale default report helper (`resolveHandReport` in lib/gallery/report.ts) instead.
 */
export type HandReport = {
  title: string;
  note?: string;
  keywords: string[];
  moodBars: MoodBar[];
  /** locale the report text was written in (uploader's locale) */
  locale?: Locale;
  /** provider that generated it, e.g. `gemini:gemini-flash-lite-latest` | `openai:gpt-4o-mini` | `mock` */
  provider?: string;
};

export type Hand = {
  /** short public code used in /h/[code] */
  code: string;
  imageUrl: string;
  /** ISO 3166-1 alpha-2, e.g. KR, JP, US, ES, TW */
  country: string;
  gender: Gender;
  ageBand: AgeBand;
  handType: HandType;
  /** YYYY.MM — recorded automatically when the hand is registered */
  registeredYm: string;
  /** warm LLM one-liner, generated once at registration */
  note: string;
  noteLocale: Locale;
  /** AI result-card report (title · keywords · mood bars) — null for demo/legacy rows */
  aiReport: HandReport | null;
  /** explicit demo placeholder (never a real user's hand) */
  isDemo: boolean;
  status: HandStatus;
  reportCount: number;
  /** legacy ISO string — kept for compatibility; the boost is now a concrete match guarantee */
  boostUntil: string | null;
  /** remaining priority-match exposures granted by the daily 5-vote reward (+10 per day) */
  guaranteedBoostRemaining: number;
  verifyProvider: string | null;
  /** sha256 hex of the delete token (the token itself is never stored) */
  deleteTokenHash: string;
  createdAt: string;
};

export type Vote = {
  id: string;
  handA: string;
  handB: string;
  chosen: string;
  voterId: string | null;
  voterGender: Gender | null;
  voterCountry: string | null;
  isDemo: boolean;
  createdAt: string;
};

export type Report = {
  id: string;
  handCode: string;
  reporterId: string;
  /** sha256 of the first x-forwarded-for IP with a date + salt (never the raw IP) */
  reporterIpHash: string | null;
  reason: string | null;
  createdAt: string;
};

export type Session = {
  voterId: string;
  ownHandCode: string | null;
  /** `?ref=<code>` share-link source this visitor arrived from (unlocks upload after 1 vote) */
  ref: string | null;
  createdAt: string;
};

export type VerifyChecks = {
  /** ① back of a hand */
  backOfHand: boolean;
  /** ② clean & safe content */
  safe: boolean;
  /** ③ live capture, not a screen / printed re-photo */
  spoof: boolean;
};

export type PendingVerification = {
  id: string;
  imageKey: string;
  imageUrl: string;
  country: string;
  ageBand: AgeBand;
  gender: Gender;
  handType: HandType;
  note: string;
  noteLocale: Locale;
  provider: string;
  /** result-card report generated in the same Vision call */
  aiReport?: HandReport | null;
  checks: VerifyChecks;
  /** decoded image size in bytes (enforced <= 500 KB on commit too) */
  imageBytes: number;
  expiresAt: string;
};

/** What the blind screen is allowed to know about a hand before a vote. */
export type PublicHand = {
  code: string;
  imageUrl: string;
  isDemo: boolean;
};

/** What is shown the moment a vote is cast. */
export type RevealHand = {
  code: string;
  country: string;
  gender: Gender;
  ageBand: AgeBand;
  handType: HandType;
  registeredYm: string;
  note: string;
  noteLocale: Locale;
  /** overall win rate (%) — null while the hand has no matches */
  winPct: number | null;
  matches: number;
  isDemo: boolean;
};

export type Progress = {
  /** total votes cast by this visitor */
  votedCount: number;
  /** votes cast today (Asia/Seoul) — drives the daily guaranteed-match reward */
  dailyVotes: number;
  /** effective votes needed to unlock upload (1 for ?ref= visitors, otherwise INITIAL_VOTES_TO_UNLOCK) */
  unlockThreshold: number;
  unlocked: boolean;
  /** true when this session arrived through a shared link (?ref=...) */
  referred: boolean;
  ownHandCode: string | null;
  boostUntil: string | null;
  boostDailyVotes: number;
  /** own hand's remaining guaranteed priority-match exposures */
  guaranteedBoostRemaining: number;
};

export type TopCountry = { country: string; rate: number };

export type ArchiveStats = {
  matches: number;
  winPct: number | null;
  /** 1..100 — percentile among hands of the same gender (active), null when no matches */
  topPercent: number | null;
  amongCount: number;
  pickedPct: number | null;
  pickedBy: 'men' | 'women';
  pickedTotal: number;
  /** opposite-gender voters who chose this hand (raw wins — used by the result card's small-sample guard) */
  pickedWins: number;
  topCountries: TopCountry[];
  /** distinct voter countries for this hand's duels, by vote count (top 5) */
  visitorCountries: { country: string; count: number }[];
  /** how many distinct countries have voted on this hand */
  visitorCountryCount: number;
  boostActive: boolean;
};

export type Archive = {
  hand: Hand;
  stats: ArchiveStats;
};

export type Pair = { a: PublicHand; b: PublicHand };

export type VoteResult = {
  a: RevealHand;
  b: RevealHand;
  progress: Progress;
  boostActivated: boolean;
};

export function isGender(v: unknown): v is Gender {
  return v === 'F' || v === 'M';
}

export function isAgeBand(v: unknown): v is AgeBand {
  return typeof v === 'string' && (AGE_BANDS as readonly string[]).includes(v);
}

export function isHandType(v: unknown): v is HandType {
  return typeof v === 'string' && (HAND_TYPES as readonly string[]).includes(v);
}

export function isLocale(v: unknown): v is Locale {
  return v === 'en' || v === 'ko' || v === 'ja' || v === 'es' || v === 'zh-TW';
}
