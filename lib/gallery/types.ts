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
  /** explicit demo placeholder (never a real user's hand) */
  isDemo: boolean;
  status: HandStatus;
  reportCount: number;
  /** ISO string — 2x visibility boost while in the future */
  boostUntil: string | null;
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
  reason: string | null;
  createdAt: string;
};

export type Session = {
  voterId: string;
  ownHandCode: string | null;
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
  checks: VerifyChecks;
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
  /** votes cast today (Asia/Seoul) — drives the 2x boost loop */
  dailyVotes: number;
  unlockThreshold: number;
  unlocked: boolean;
  ownHandCode: string | null;
  boostUntil: string | null;
  boostDailyVotes: number;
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
  topCountries: TopCountry[];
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
