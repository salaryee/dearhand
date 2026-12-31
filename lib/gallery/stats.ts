import { GALLERY } from './config';
import { displayNote } from './seed';
import type { ArchiveStats, Hand, Locale, RevealHand, Vote } from './types';

export function tally(handCode: string, votes: Vote[]): { matches: number; wins: number; winPct: number | null } {
  let matches = 0;
  let wins = 0;
  for (const v of votes) {
    if (v.handA !== handCode && v.handB !== handCode) continue;
    matches += 1;
    if (v.chosen === handCode) wins += 1;
  }
  return { matches, wins, winPct: matches > 0 ? Math.round((wins / matches) * 100) : null };
}

export function revealFromHand(hand: Hand, votes: Vote[], locale?: Locale): RevealHand {
  const t = tally(hand.code, votes);
  return {
    code: hand.code,
    country: hand.country,
    gender: hand.gender,
    ageBand: hand.ageBand,
    handType: hand.handType,
    registeredYm: hand.registeredYm,
    note: locale ? displayNote(hand, locale) : hand.note,
    noteLocale: hand.noteLocale,
    winPct: t.winPct,
    matches: t.matches,
    isDemo: hand.isDemo,
  };
}

/**
 * Archive-card metrics for one hand.
 * `sameGenderHands` = all active hands of the same gender (the fair-matchup league),
 * `votes` = every vote involving any of those hands.
 */
export function computeArchiveStats(hand: Hand, sameGenderHands: Hand[], votes: Vote[], now: number = Date.now()): ArchiveStats {
  const league = sameGenderHands.some((h) => h.code === hand.code) ? sameGenderHands : [...sameGenderHands, hand];

  const rows = league.map((h) => {
    const t = tally(h.code, votes);
    // Laplace-smoothed rate: a hand with 0 matches sits at the middle, not the top
    const smoothed = (t.wins + 1) / (t.matches + 2);
    return { code: h.code, matches: t.matches, wins: t.wins, winPct: t.winPct, smoothed };
  });
  rows.sort((a, b) => b.smoothed - a.smoothed || b.matches - a.matches || a.code.localeCompare(b.code));

  const own = rows.find((r) => r.code === hand.code) ?? null;
  const rank = own ? rows.findIndex((r) => r.code === hand.code) + 1 : 0;
  // Minimum-sample guard: a percentile is only shown once the hand has enough duels,
  // so a low sample can't put someone at the bottom (or the top) unfairly.
  const topPercent =
    own && own.matches >= GALLERY.minMatchesForRank && rank > 0
      ? Math.max(1, Math.round((rank / rows.length) * 100))
      : null;

  const opposite: 'F' | 'M' = hand.gender === 'F' ? 'M' : 'F';
  let pickedTotal = 0;
  let pickedWins = 0;
  const byCountry = new Map<string, { n: number; wins: number }>();
  const visits = new Map<string, number>();
  for (const v of votes) {
    if (v.handA !== hand.code && v.handB !== hand.code) continue;
    const won = v.chosen === hand.code;
    if (v.voterGender === opposite) {
      pickedTotal += 1;
      if (won) pickedWins += 1;
    }
    if (v.voterCountry) {
      const c = v.voterCountry.toUpperCase();
      if (/^[A-Z]{2}$/.test(c)) visits.set(c, (visits.get(c) ?? 0) + 1);
      const cur = byCountry.get(c) ?? { n: 0, wins: 0 };
      cur.n += 1;
      if (won) cur.wins += 1;
      byCountry.set(c, cur);
    }
  }
  const pickedPct = pickedTotal >= GALLERY.minOppVotesForPick ? Math.round((pickedWins / pickedTotal) * 100) : null;

  const countryRows = Array.from(byCountry.entries())
    .map(([country, v]) => ({ country, n: v.n, rate: Math.round((v.wins / v.n) * 100) }))
    .filter((c) => c.n >= 2)
    .sort((a, b) => b.rate - a.rate || b.n - a.n || a.country.localeCompare(b.country))
    .slice(0, 3)
    .map(({ country, rate }) => ({ country, rate }));

  const visitRows = Array.from(visits.entries())
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count || a.country.localeCompare(b.country));

  const boostActive = Boolean(hand.boostUntil && new Date(hand.boostUntil).getTime() > now);

  return {
    matches: own?.matches ?? 0,
    winPct: own?.winPct ?? null,
    topPercent,
    amongCount: rows.length,
    pickedPct,
    pickedBy: hand.gender === 'F' ? 'men' : 'women',
    pickedTotal,
    pickedWins,
    topCountries: countryRows,
    visitorCountries: visitRows.slice(0, 5),
    visitorCountryCount: visitRows.length,
    boostActive,
  };
}

/**
 * Result card v2 `사람들의 실제 선택` numbers.
 * Shows `10명 중 {m}명이 끌렸어요` only when at least `GALLERY.minPicksForCard` (5) opposite-gender
 * picks exist; below that the card honestly shows `아직 {n}명 참여 중` instead of extrapolating.
 */
export function cardPickSummary(stats: Pick<ArchiveStats, 'pickedTotal' | 'pickedWins'>): {
  enough: boolean;
  n: number;
  m: number | null;
} {
  const n = stats.pickedTotal;
  if (n >= GALLERY.minPicksForCard && n > 0) {
    const m = Math.max(1, Math.min(10, Math.round((stats.pickedWins / n) * 10)));
    return { enough: true, n, m };
  }
  return { enough: false, n, m: null };
}
