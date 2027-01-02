/**
 * DearHand — Multi-League Ranking engine (B안 · 다중 리그 랭킹 & 게이미피케이션).
 *
 * Pure functions only (no I/O, no node-only imports) so the same code runs on the server
 * (standings, result crown) and can be unit-tested without a database.
 *
 * 정직 규칙 (모든 숫자는 실측):
 *   · 입력은 `active` + `isDemo === false` 손등과 그 손등이 참여한 실제 투표뿐이다 (demo 0%).
 *   · 리그는 손등(장)이 `LEAGUE_MIN_ENTRIES`(10)장 이상 모여야 열린다 — 모자라면 `locked` +
 *     `remainingEntries`(더 모여야 하는 장 수)를 그대로 돌려준다. 가짜 숫자로 채우지 않는다.
 *   · 리그가 열려 있어도 손등별 표가 `LEAGUE_MIN_VOTES`(5)표 미만이면 공식 순위가 아니다 —
 *     `collecting` + `remainingVotes`(더 모여야 하는 표 수)를 돌려준다.
 *   · 백분위는 공식 순위가 잡힌 손등들(rankedCount) 안에서의 실제 순위로만 계산한다:
 *       topPercent = max(1, round(rank / rankedCount * 100))
 *     티어는 실측 백분위가 넘어선 기준선(TOP 1% / 3% / 10% / 20% / 50%)을 그대로 쓴다.
 *   · 순위 변동(▲/▼)은 "어제까지의 표"로 만든 직전 순위와 오늘 순위의 차이다 (별도 스냅샷 없음).
 *   · 티어 승급은 직전 티어와 지금 티어를 비교해 실제로 올라갔을 때만 표시한다.
 *
 * 순위 점수: Laplace-smoothed 승률 `(wins + 1) / (votes + 2)` — 표가 적은 손등이 1위로
 * 튀지 않게 하면서, 표가 같으면 많은 표를 우선하고, 그래도 같으면 코드 순으로 안정 정렬한다.
 * 화면에는 이 값을 100점 만점 소수 1자리(`(score * 100).toFixed(1)` — 예: `79.1점` / `79.1 pts`)로
 * 보여 준다. 정렬은 반올림 전 원래 score로 하므로 1~5위 표시 점수는 엄격한 내림차순이 된다.
 */
import { fmt } from './i18n';
import type { Dict } from './i18n';
import type { AgeBand, Gender, Hand, Locale, Vote } from './types';
import { countryName, startOfTodayKstIso, todayYm } from './util';

export const LEAGUE_MIN_ENTRIES = 10;
export const LEAGUE_MIN_VOTES = 5;
export const ENERGY_TARGET = 3;
/** 시즌 1의 기준 월 — 2027.01 */
const SEASON_BASE_YEAR = 2027;
const SEASON_BASE_MONTH = 1;

export type AgeGroup = '10s' | '20s' | '30s' | '40s+';

/** 연령대 리그 순서 — 10대부터 40대+까지 */
const AGE_GROUPS: readonly AgeGroup[] = ['10s', '20s', '30s', '40s+'];

export type Audience =
  | { kind: 'all' }
  | { kind: 'opposite' }
  | { kind: 'same' }
  | { kind: 'country'; country: string };

export type LeagueCategory = 'global' | 'country' | 'age' | 'gender' | 'pick';

export type LeagueDef = {
  id: string;
  category: LeagueCategory;
  /** pool scope — null = no filter */
  gender: Gender | null;
  country: string | null;
  age: AgeGroup | null;
  audience: Audience;
  minEntries: number;
};

export type Tier = 'top1' | 'top3' | 'top10' | 'top20' | 'top50' | null;

export type LeagueRow = {
  code: string;
  rank: number;
  topPercent: number;
  tier: Tier;
  votes: number;
  wins: number;
  winPct: number;
  /** 100점 만점 보정 점수 (소수 1자리) — `score100(wins, votes)` */
  score: number;
  /** rank change vs yesterday's standings (+ up) — null when the hand was not ranked before */
  delta: number | null;
  prevRank: number | null;
  prevTopPercent: number | null;
  prevTier: Tier;
  /** true when the tier actually moved up compared with yesterday (실측 티어 승급) */
  tierUp: boolean;
};

export type LeagueStanding = {
  def: LeagueDef;
  /** 손등 장 수 (pick 리그는 해당 시선의 표를 1표 이상 받은 손등 수) */
  entries: number;
  open: boolean;
  /** open 전까지 더 모여야 하는 장(또는 손등) 수 */
  remainingEntries: number;
  /** 공식 순위가 잡힌 손등 수 (votes >= LEAGUE_MIN_VOTES) */
  rankedCount: number;
  /** 이 리그에서 집계된 투표 수 */
  totalVotes: number;
  rows: LeagueRow[];
};

export type HandLeagueLine = {
  def: LeagueDef;
  open: boolean;
  status: 'ranked' | 'collecting' | 'locked';
  row: LeagueRow | null;
  /** 이 손등이 이 리그에서 받은 유효 표 수 */
  votes: number;
  /** 공식 순위까지 더 필요한 표 수 (open && collecting) */
  remainingVotes: number;
  /** 리그 오픈까지 더 필요한 장 수 (locked) */
  remainingEntries: number;
  entries: number;
  rankedCount: number;
  totalVotes: number;
};

export type Season = { ym: string; no: number };

export type VoteEnergy = {
  /** 맞힌(고른) 오늘 표 수 */
  dailyVotes: number;
  target: number;
  /** 지금 사이클에서 채워진 칸 0..target */
  filled: number;
  /** 방금 target번째 표를 채워 순위 새로고침이 막 완료된 상태 */
  justCompleted: boolean;
};

// ---------------------------------------------------------------------------
// basics
// ---------------------------------------------------------------------------

export function ageGroupOf(band: AgeBand | string): AgeGroup {
  if (band === '10s' || band === '20s' || band === '30s') return band;
  return '40s+';
}

function ageElements(group: AgeGroup): AgeBand[] {
  return group === '40s+' ? ['40s', '50s+'] : [group];
}

function oppositeOf(g: Gender): Gender {
  return g === 'F' ? 'M' : 'F';
}

export function realHands(hands: Hand[]): Hand[] {
  return hands.filter((h) => !h.isDemo && h.status === 'active');
}

/** Only votes cast on (and between) active real hands — demo rows never enter a league. */
export function realVotes(votes: Vote[], hands: Hand[]): Vote[] {
  const codes = new Set(realHands(hands).map((h) => h.code));
  return votes.filter((v) => !v.isDemo && codes.has(v.handA) && codes.has(v.handB));
}

export function tierFor(topPercent: number): Tier {
  if (topPercent <= 1) return 'top1';
  if (topPercent <= 3) return 'top3';
  if (topPercent <= 10) return 'top10';
  if (topPercent <= 20) return 'top20';
  if (topPercent <= 50) return 'top50';
  return null;
}

function tierScore(tier: Tier): number {
  switch (tier) {
    case 'top1':
      return 5;
    case 'top3':
      return 4;
    case 'top10':
      return 3;
    case 'top20':
      return 2;
    case 'top50':
      return 1;
    default:
      return 0;
  }
}

export function tierLabel(t: Dict, tier: Tier): string {
  switch (tier) {
    case 'top1':
      return t.league.tierTop1;
    case 'top3':
      return t.league.tierTop3;
    case 'top10':
      return t.league.tierTop10;
    case 'top20':
      return t.league.tierTop20;
    case 'top50':
      return t.league.tierTop50;
    default:
      return '';
  }
}

export function seasonOf(now: Date = new Date()): Season {
  const ym = todayYm(now);
  const [y, m] = ym.split('.').map((n) => Number.parseInt(n, 10));
  const no = Math.max(1, (y - SEASON_BASE_YEAR) * 12 + (m - SEASON_BASE_MONTH) + 1);
  return { ym, no };
}

/**
 * 3-vote energy loop: every 3 votes in a day (Asia/Seoul) completes a cycle, which is the
 * moment the visitor's own rank is refreshed. `dailyVotes` counts votes cast today.
 */
export function voteEnergy(dailyVotes: number, target: number = ENERGY_TARGET): VoteEnergy {
  const done = Math.max(0, Math.floor(dailyVotes));
  const mod = done % target;
  const justCompleted = done > 0 && mod === 0;
  return { dailyVotes: done, target, filled: justCompleted ? target : mod, justCompleted };
}

/**
 * 100점 만점 보정 점수 — Laplace-smoothed win rate `(wins + 1) / (votes + 2)` × 100, 소수 1자리.
 * e.g. 33 wins / 41 votes → 34 / 43 = 0.7907 → 79.1
 */
export function score100(wins: number, votes: number): number {
  return Math.round(((wins + 1) / (votes + 2)) * 1000) / 10;
}

/** `79.1점` / `79.1 pts` / `79.1点` / `79.1 pts` / `79.1分` — display helper for the 100-point score. */
export function scoreText(t: Dict, score: number): string {
  return fmt(t.league.scorePts, { s: score.toFixed(1) });
}

export function rankDeltaText(t: Dict, delta: number | null): string {
  if (delta === null) return t.league.rankNew;
  if (delta > 0) return fmt(t.league.rankUp, { n: delta });
  if (delta < 0) return fmt(t.league.rankDown, { n: -delta });
  return t.league.rankSame;
}

/** Compact form of the rank delta for tight badges (story card `▲7계단 상승`). */
export function rankDeltaShort(t: Dict, delta: number | null): string {
  if (delta === null) return t.league.rankNew;
  if (delta > 0) return fmt(t.league.rankUpShort, { n: delta });
  if (delta < 0) return fmt(t.league.rankDownShort, { n: -delta });
  return t.league.rankSame;
}

/**
 * Real-vote trend of one hand: after each of its votes (oldest → newest) the share of votes
 * received so far, in percent. Sampled to at most `maxPoints` points (the newest is kept).
 * Returns null while the hand has fewer than LEAGUE_MIN_VOTES votes — nothing to draw honestly.
 */
export type HandTrend = {
  /** cumulative share (%) after each sampled vote, oldest → newest */
  points: number[];
  /** votes the hand has received so far */
  votes: number;
  /** how many of them picked this hand */
  wins: number;
};

export function handTrend(votes: Vote[], code: string, maxPoints = 9): HandTrend | null {
  const mine = votes
    .filter((v) => !v.isDemo && (v.handA === code || v.handB === code))
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id.localeCompare(b.id)));
  if (mine.length < LEAGUE_MIN_VOTES) return null;
  const all: number[] = [];
  let wins = 0;
  for (let i = 0; i < mine.length; i += 1) {
    if (mine[i].chosen === code) wins += 1;
    all.push(Math.round((wins / (i + 1)) * 100));
  }
  let points = all;
  if (all.length > maxPoints) {
    points = [];
    for (let k = 0; k < maxPoints; k += 1) {
      points.push(all[Math.round((k * (all.length - 1)) / (maxPoints - 1))]);
    }
  }
  return { points, votes: mine.length, wins };
}

/** `티어 승급 · TOP 20% → TOP 10%` — null when the tier did not move up. */
export function tierUpText(t: Dict, row: Pick<LeagueRow, 'tierUp' | 'tier' | 'prevTier'>): string | null {
  if (!row.tierUp || !row.tier) return null;
  if (row.prevTier) {
    return fmt(t.league.tierPromoted, { from: tierLabel(t, row.prevTier), to: tierLabel(t, row.tier) });
  }
  return fmt(t.league.tierPromotedFromNone, { to: tierLabel(t, row.tier) });
}

// ---------------------------------------------------------------------------
// labels
// ---------------------------------------------------------------------------

const COUNTRY_SHORT: Partial<Record<Locale, Record<string, string>>> = {
  ko: {
    KR: '한국', JP: '일본', US: '미국', ES: '스페인', TW: '대만', CN: '중국', VN: '베트남', TH: '태국',
    GB: '영국', DE: '독일', FR: '프랑스', CA: '캐나다', AU: '호주', PH: '필리핀', ID: '인도네시아',
    MY: '말레이시아', SG: '싱가포르', IN: '인도', BR: '브라질', MX: '멕시코', IT: '이탈리아', HK: '홍콩',
  },
  en: {
    KR: 'Korea', JP: 'Japan', US: 'US', ES: 'Spain', TW: 'Taiwan', CN: 'China', VN: 'Vietnam', TH: 'Thailand',
    GB: 'UK', DE: 'Germany', FR: 'France', CA: 'Canada', AU: 'Australia', PH: 'Philippines',
    ID: 'Indonesia', MY: 'Malaysia', SG: 'Singapore', IN: 'India', BR: 'Brazil', MX: 'Mexico', IT: 'Italy',
    HK: 'Hong Kong',
  },
  ja: {
    KR: '韓国', JP: '日本', US: 'アメリカ', ES: 'スペイン', TW: '台湾', CN: '中国', VN: 'ベトナム', TH: 'タイ',
    GB: 'イギリス', DE: 'ドイツ', FR: 'フランス', CA: 'カナダ', AU: 'オーストラリア', PH: 'フィリピン',
    ID: 'インドネシア', MY: 'マレーシア', SG: 'シンガポール', IN: 'インド', BR: 'ブラジル', MX: 'メキシコ', IT: 'イタリア',
    HK: '香港',
  },
  es: {
    KR: 'Corea', JP: 'Japón', US: 'EE. UU.', ES: 'España', TW: 'Taiwán', CN: 'China', VN: 'Vietnam', TH: 'Tailandia',
    GB: 'Reino Unido', DE: 'Alemania', FR: 'Francia', CA: 'Canadá', AU: 'Australia', PH: 'Filipinas',
    ID: 'Indonesia', MY: 'Malasia', SG: 'Singapur', IN: 'India', BR: 'Brasil', MX: 'México', IT: 'Italia',
    HK: 'Hong Kong',
  },
  'zh-TW': {
    KR: '韓國', JP: '日本', US: '美國', ES: '西班牙', TW: '台灣', CN: '中國', VN: '越南', TH: '泰國',
    GB: '英國', DE: '德國', FR: '法國', CA: '加拿大', AU: '澳洲', PH: '菲律賓', ID: '印尼', MY: '馬來西亞',
    SG: '新加坡', IN: '印度', BR: '巴西', MX: '墨西哥', IT: '義大利', HK: '香港',
  },
};

export function leagueCountryName(locale: Locale, code: string): string {
  const c = (code || '').toUpperCase();
  return COUNTRY_SHORT[locale]?.[c] ?? countryName(locale, c);
}

export function ageGroupLabel(t: Dict, group: AgeGroup): string {
  if (group === '40s+') return t.league.age40plus;
  return t.ageBands[group];
}

function genderLabel(t: Dict, g: Gender): string {
  return g === 'F' ? t.upload.female : t.upload.male;
}

export function cohortLabel(locale: Locale, t: Dict, def: Pick<LeagueDef, 'gender' | 'country' | 'age'>): string {
  const { gender, country, age } = def;
  const ageTxt = age ? ageGroupLabel(t, age) : '';
  const genderTxt = gender ? genderLabel(t, gender) : '';
  const countryTxt = country ? leagueCountryName(locale, country) : '';
  if (country && age && !gender) return fmt(t.league.cohortCountryAge, { country: countryTxt, age: ageTxt });
  if (age && gender && !country) return fmt(t.league.cohortAgeGender, { age: ageTxt, gender: genderTxt });
  if (country) return countryTxt;
  if (age && gender) return fmt(t.league.cohortAgeGender, { age: ageTxt, gender: genderTxt });
  if (age) return ageTxt;
  if (gender) return genderTxt;
  return t.league.global;
}

export function audienceLabel(locale: Locale, t: Dict, audience: Audience): string {
  switch (audience.kind) {
    case 'opposite':
      return t.league.pickOpposite;
    case 'same':
      return t.league.pickSame;
    case 'country':
      return fmt(t.league.pickCountryUser, { country: leagueCountryName(locale, audience.country) });
    default:
      return '';
  }
}

/** Full league name shown on the ranking board / crown title. */
export function leagueLabel(locale: Locale, t: Dict, def: LeagueDef): string {
  const cohort = cohortLabel(locale, t, def);
  if (def.audience.kind === 'all') return cohort;
  return `${audienceLabel(locale, t, def.audience)} · ${cohort}`;
}

/** Compact label for the result-card comparison chips (`일본 유저 Pick`, `한국`, `30대 여성`, `전체`). */
export function leagueShortLabel(locale: Locale, t: Dict, def: LeagueDef): string {
  if (def.audience.kind !== 'all') return audienceLabel(locale, t, def.audience);
  if (def.category === 'global') return t.league.chipOverall;
  return cohortLabel(locale, t, def);
}

// ---------------------------------------------------------------------------
// league definitions (the multi-league matrix)
// ---------------------------------------------------------------------------

function validCountry(v: string | null | undefined): string | null {
  const c = (v ?? '').toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : null;
}

/**
 * The league matrix generated from the hands/votes we actually have:
 *   · 전체 (global)
 *   · 성별 (여성/남성) · 연령 (20대/30대/40대+) · 연령×성별 (30대 여성 …)
 *   · 국가 (한국/일본/미국 …) · 국가×연령 (한국 30대, 미국 20대 …)
 *   · 누구의 시선 (pick): 연령×성별 코호트마다 이성 Pick · 동성 Pick · 국가별 유저 Pick
 * Every league — open or not — is returned; the caller shows locked ones honestly.
 */
export function buildLeagueDefs(hands: Hand[], votes: Vote[]): LeagueDef[] {
  const real = realHands(hands);
  const byCountry = new Map<string, number>();
  for (const h of real) {
    const c = validCountry(h.country);
    if (c) byCountry.set(c, (byCountry.get(c) ?? 0) + 1);
  }
  const countries = Array.from(byCountry.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map((e) => e[0]);

  const byVoterCountry = new Map<string, number>();
  for (const v of votes) {
    if (v.isDemo) continue;
    const c = validCountry(v.voterCountry);
    if (c) byVoterCountry.set(c, (byVoterCountry.get(c) ?? 0) + 1);
  }
  const voterCountries = Array.from(byVoterCountry.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map((e) => e[0]);

  const defs: LeagueDef[] = [];
  const add = (d: Omit<LeagueDef, 'minEntries'> & { minEntries?: number }) => {
    defs.push({ ...d, minEntries: d.minEntries ?? LEAGUE_MIN_ENTRIES });
  };

  add({ id: 'global', category: 'global', gender: null, country: null, age: null, audience: { kind: 'all' } });

  for (const g of ['F', 'M'] as Gender[]) {
    add({ id: `gender:${g}`, category: 'gender', gender: g, country: null, age: null, audience: { kind: 'all' } });
  }
  for (const a of AGE_GROUPS) {
    add({ id: `age:${a}`, category: 'age', gender: null, country: null, age: a, audience: { kind: 'all' } });
  }
  for (const g of ['F', 'M'] as Gender[]) {
    for (const a of AGE_GROUPS) {
      const n = real.filter((h) => h.gender === g && ageGroupOf(h.ageBand) === a).length;
      if (n > 0) add({ id: `ag:${a}:${g}`, category: 'gender', gender: g, country: null, age: a, audience: { kind: 'all' } });
    }
  }

  for (const c of countries) {
    add({ id: `country:${c}`, category: 'country', gender: null, country: c, age: null, audience: { kind: 'all' } });
    for (const a of AGE_GROUPS) {
      const n = real.filter((h) => validCountry(h.country) === c && ageGroupOf(h.ageBand) === a).length;
      if (n > 0) add({ id: `ca:${c}:${a}`, category: 'country', gender: null, country: c, age: a, audience: { kind: 'all' } });
    }
  }

  for (const g of ['F', 'M'] as Gender[]) {
    for (const a of AGE_GROUPS) {
      const cohortN = real.filter((h) => h.gender === g && ageGroupOf(h.ageBand) === a).length;
      if (cohortN === 0) continue;
      add({ id: `pick:opposite:${a}:${g}`, category: 'pick', gender: g, country: null, age: a, audience: { kind: 'opposite' } });
      add({ id: `pick:same:${a}:${g}`, category: 'pick', gender: g, country: null, age: a, audience: { kind: 'same' } });
      for (const c of voterCountries) {
        add({
          id: `pick:${c}:${a}:${g}`,
          category: 'pick',
          gender: g,
          country: null,
          age: a,
          audience: { kind: 'country', country: c },
        });
      }
    }
  }
  return defs;
}

// ---------------------------------------------------------------------------
// standings
// ---------------------------------------------------------------------------

type Tally = { votes: number; wins: number };

function poolMatches(def: LeagueDef, h: Hand): boolean {
  if (def.gender && h.gender !== def.gender) return false;
  if (def.country && validCountry(h.country) !== def.country) return false;
  if (def.age && !ageElements(def.age).includes(h.ageBand)) return false;
  return true;
}

/**
 * Tally audience-filtered votes for every hand in the pool.
 * `totalVotes` counts each vote once (a vote between two pool hands is one vote for the league).
 */
function tallyPool(pool: Hand[], votes: Vote[], audience: Audience): { byCode: Map<string, Tally>; totalVotes: number } {
  const byCode = new Map<string, Tally>();
  for (const h of pool) byCode.set(h.code, { votes: 0, wins: 0 });
  const poolGender = pool.length > 0 ? pool[0].gender : null;
  let totalVotes = 0;
  for (const v of votes) {
    if (v.isDemo) continue;
    if (audience.kind === 'opposite') {
      if (!poolGender || v.voterGender !== oppositeOf(poolGender)) continue;
    } else if (audience.kind === 'same') {
      if (!poolGender || v.voterGender !== poolGender) continue;
    } else if (audience.kind === 'country') {
      if (validCountry(v.voterCountry) !== audience.country) continue;
    }
    const ta = byCode.get(v.handA);
    const tb = byCode.get(v.handB);
    if (!ta && !tb) continue;
    totalVotes += 1;
    if (ta) {
      ta.votes += 1;
      if (v.chosen === v.handA) ta.wins += 1;
    }
    if (tb) {
      tb.votes += 1;
      if (v.chosen === v.handB) tb.wins += 1;
    }
  }
  return { byCode, totalVotes };
}

type RankedCore = { code: string; votes: number; wins: number; winPct: number; score: number; rank: number; topPercent: number };

function rankPool(pool: Hand[], byCode: Map<string, Tally>): RankedCore[] {
  const ranked: { code: string; votes: number; wins: number; winPct: number; score: number }[] = [];
  for (const h of pool) {
    const t = byCode.get(h.code) ?? { votes: 0, wins: 0 };
    if (t.votes < LEAGUE_MIN_VOTES) continue;
    ranked.push({
      code: h.code,
      votes: t.votes,
      wins: t.wins,
      winPct: Math.round((t.wins / t.votes) * 100),
      score: (t.wins + 1) / (t.votes + 2),
    });
  }
  ranked.sort((a, b) => b.score - a.score || b.votes - a.votes || a.code.localeCompare(b.code));
  const total = ranked.length;
  return ranked.map((r, i) => {
    const rank = i + 1;
    return { ...r, rank, topPercent: Math.max(1, Math.round((rank / total) * 100)) };
  });
}

function standingFor(def: LeagueDef, hands: Hand[], votes: Vote[], prevVotes: Vote[]): LeagueStanding {
  const pool = hands.filter((h) => poolMatches(def, h));
  const { byCode, totalVotes } = tallyPool(pool, votes, def.audience);

  let entries: number;
  if (def.audience.kind === 'all') {
    entries = pool.length;
  } else {
    entries = pool.filter((h) => (byCode.get(h.code)?.votes ?? 0) >= 1).length;
  }
  const open = entries >= def.minEntries;
  const remainingEntries = Math.max(0, def.minEntries - entries);

  const nowRanked = open ? rankPool(pool, byCode) : [];
  const prev = open ? tallyPool(pool, prevVotes, def.audience) : null;
  const prevRanked = prev ? rankPool(pool, prev.byCode) : [];
  const prevByCode = new Map(prevRanked.map((r) => [r.code, r]));

  const rows: LeagueRow[] = nowRanked.map((r) => {
    const p = prevByCode.get(r.code) ?? null;
    const tier = tierFor(r.topPercent);
    const prevTier = p ? tierFor(p.topPercent) : null;
    return {
      code: r.code,
      rank: r.rank,
      topPercent: r.topPercent,
      tier,
      votes: r.votes,
      wins: r.wins,
      winPct: r.winPct,
      score: score100(r.wins, r.votes),
      delta: p ? p.rank - r.rank : null,
      prevRank: p ? p.rank : null,
      prevTopPercent: p ? p.topPercent : null,
      prevTier,
      tierUp: tierScore(tier) > tierScore(prevTier),
    };
  });

  return {
    def,
    entries,
    open,
    remainingEntries,
    rankedCount: rows.length,
    totalVotes,
    rows,
  };
}

/** All league standings for a hand/vote set (uses yesterday's votes to derive ▲/▼ and tier moves). */
export function computeLeagueStandings(hands: Hand[], votes: Vote[], now: Date = new Date()): LeagueStanding[] {
  const real = realHands(hands);
  const rv = realVotes(votes, real);
  const dayStart = startOfTodayKstIso(now);
  const prevVotes = rv.filter((v) => v.createdAt < dayStart);
  const defs = buildLeagueDefs(real, rv);
  return defs.map((def) => standingFor(def, real, rv, prevVotes));
}

/** The leagues a single hand belongs to — the ones that can become its crown. */
export function handLeagueLines(hands: Hand[], votes: Vote[], code: string, now: Date = new Date()): HandLeagueLine[] {
  const real = realHands(hands);
  const hand = real.find((h) => h.code === code);
  if (!hand) return [];
  const rv = realVotes(votes, real);
  const dayStart = startOfTodayKstIso(now);
  const prevVotes = rv.filter((v) => v.createdAt < dayStart);
  const age = ageGroupOf(hand.ageBand);
  const defs = buildLeagueDefs(real, rv).filter((def) => {
    if (!poolMatches(def, hand)) return false;
    if (def.category === 'pick' && (def.gender !== hand.gender || def.age !== age)) return false;
    return true;
  });

  const lines: HandLeagueLine[] = [];
  for (const def of defs) {
    const st = standingFor(def, real, rv, prevVotes);
    const pool = real.filter((h) => poolMatches(def, h));
    const { byCode } = tallyPool(pool, rv, def.audience);
    const t = byCode.get(hand.code) ?? { votes: 0, wins: 0 };
    const row = st.rows.find((r) => r.code === hand.code) ?? null;
    let status: HandLeagueLine['status'];
    if (!st.open) status = 'locked';
    else if (row) status = 'ranked';
    else status = 'collecting';
    lines.push({
      def,
      open: st.open,
      status,
      row,
      votes: t.votes,
      remainingVotes: status === 'collecting' ? Math.max(0, LEAGUE_MIN_VOTES - t.votes) : 0,
      remainingEntries: st.remainingEntries,
      entries: st.entries,
      rankedCount: st.rankedCount,
      totalVotes: st.totalVotes,
    });
  }
  return lines;
}

function specificity(def: LeagueDef): number {
  let n = 0;
  if (def.gender) n += 1;
  if (def.country) n += 1;
  if (def.age) n += 1;
  return n;
}

/**
 * Best title auto-selection: the hand's highest-ranked league (lowest topPercent).
 * Ties prefer the more specific league, then the smaller (more exclusive) pool.
 */
export function selectBestTitle(lines: HandLeagueLine[]): HandLeagueLine | null {
  const ranked = lines.filter((l) => l.status === 'ranked' && l.row);
  if (ranked.length === 0) return null;
  ranked.sort((a, b) => {
    const ra = a.row as LeagueRow;
    const rb = b.row as LeagueRow;
    return (
      ra.topPercent - rb.topPercent ||
      specificity(b.def) - specificity(a.def) ||
      a.entries - b.entries ||
      a.def.id.localeCompare(b.def.id)
    );
  });
  return ranked[0];
}

/**
 * Result-card comparison chips: 전체 · 국가 · 연령×성별 · 누구의 시선(가장 잘 나온 pick 리그) 4개.
 * Pick line preference: ranked(낮은 백분위) → collecting(표 많은 순) → locked.
 */
export function selectChips(lines: HandLeagueLine[], hand: Pick<Hand, 'country' | 'gender' | 'ageBand'>): HandLeagueLine[] {
  const byId = new Map(lines.map((l) => [l.def.id, l]));
  const cc = validCountry(hand.country);
  const age = ageGroupOf(hand.ageBand);
  const out: HandLeagueLine[] = [];
  const global = byId.get('global');
  if (global) out.push(global);
  if (cc) {
    const country = byId.get(`country:${cc}`);
    if (country) out.push(country);
  }
  const ag = byId.get(`ag:${age}:${hand.gender}`);
  if (ag) out.push(ag);

  const picks = lines.filter((l) => l.def.category === 'pick');
  picks.sort((a, b) => {
    const sa = a.status === 'ranked' ? 0 : a.status === 'collecting' ? 1 : 2;
    const sb = b.status === 'ranked' ? 0 : b.status === 'collecting' ? 1 : 2;
    if (sa !== sb) return sa - sb;
    if (a.status === 'ranked' && b.status === 'ranked') {
      return (a.row as LeagueRow).topPercent - (b.row as LeagueRow).topPercent || b.votes - a.votes;
    }
    return b.votes - a.votes || a.def.id.localeCompare(b.def.id);
  });
  if (picks[0]) out.push(picks[0]);
  return out;
}

// ---------------------------------------------------------------------------
// ranking board view (serialisable → /rank client filters)
// ---------------------------------------------------------------------------

export type RankRowView = {
  code: string;
  imageUrl: string;
  country: string;
  gender: Gender;
  ageBand: AgeBand;
  rank: number;
  topPercent: number;
  tier: Tier;
  votes: number;
  wins: number;
  winPct: number;
  /** 100점 만점 보정 점수 (소수 1자리) */
  score: number;
  delta: number | null;
};

export type RankLeagueView = {
  id: string;
  category: LeagueCategory;
  label: string;
  shortLabel: string;
  entries: number;
  open: boolean;
  remaining: number;
  remainingKind: 'photos' | 'voters';
  rankedCount: number;
  totalVotes: number;
  top: RankRowView[];
};

export type RankBoardView = {
  season: Season;
  counts: { hands: number; votes: number; countries: number };
  leagues: RankLeagueView[];
};

const CATEGORY_ORDER: LeagueCategory[] = ['global', 'country', 'age', 'gender', 'pick'];

export function buildRankBoard(
  hands: Hand[],
  votes: Vote[],
  locale: Locale,
  t: Dict,
  now: Date = new Date(),
): RankBoardView {
  const real = realHands(hands);
  const rv = realVotes(votes, real);
  const standings = computeLeagueStandings(real, rv, now);
  const byCode = new Map(real.map((h) => [h.code, h]));

  const views: RankLeagueView[] = standings.map((st) => {
    const top: RankRowView[] = st.open
      ? st.rows.slice(0, 5).flatMap((r) => {
          const h = byCode.get(r.code);
          if (!h) return [];
          return [
            {
              code: h.code,
              imageUrl: h.imageUrl,
              country: h.country,
              gender: h.gender,
              ageBand: h.ageBand,
              rank: r.rank,
              topPercent: r.topPercent,
              tier: r.tier,
              votes: r.votes,
              wins: r.wins,
              winPct: r.winPct,
              score: r.score,
              delta: r.delta,
            },
          ];
        })
      : [];
    return {
      id: st.def.id,
      category: st.def.category,
      label: leagueLabel(locale, t, st.def),
      shortLabel: leagueShortLabel(locale, t, st.def),
      entries: st.entries,
      open: st.open,
      remaining: st.remainingEntries,
      remainingKind: st.def.audience.kind === 'all' ? 'photos' : 'voters',
      rankedCount: st.rankedCount,
      totalVotes: st.totalVotes,
      top,
    };
  });

  // category order, then open first (more ranked / more entries), locked last (closest to open)
  views.sort((a, b) => {
    const ca = CATEGORY_ORDER.indexOf(a.category);
    const cb = CATEGORY_ORDER.indexOf(b.category);
    if (ca !== cb) return ca - cb;
    if (a.open !== b.open) return a.open ? -1 : 1;
    if (a.open) return b.rankedCount - a.rankedCount || b.entries - a.entries || a.id.localeCompare(b.id);
    return a.remaining - b.remaining || b.entries - a.entries || a.id.localeCompare(b.id);
  });

  const countries = new Set<string>();
  for (const h of real) {
    const c = validCountry(h.country);
    if (c) countries.add(c);
  }

  return {
    season: seasonOf(now),
    counts: { hands: real.length, votes: rv.length, countries: countries.size },
    leagues: views,
  };
}
