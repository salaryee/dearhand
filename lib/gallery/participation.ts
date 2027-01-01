/**
 * Home `/` 1-line participation flag capsule — honest, real-hand-only aggregate.
 *
 *   · 0 real hands        → `empty`  : no fake flags or numbers (home says "be the first country")
 *   · 1–99 real hands     → `flags`  : up to 5 distinct country flags (dedup) + `{n} countries joined`
 *                                      (individual counts like `KR 1` are hidden — they look thin)
 *   · 100+ real hands     → `top`    : top 3 countries with real counts + `+{m}` more countries
 *
 * Counted rows are active REAL hands only (`isDemo === false`, `status === 'active'`);
 * deleted / hidden / demo rows never contribute. Pure function → unit-tested directly.
 */
import type { Hand } from './types';

export const PARTICIPATION_FLAG_MAX = 5;
export const PARTICIPATION_TOP_THRESHOLD = 100;

export type ParticipationCapsule =
  | { stage: 'empty' }
  | {
      stage: 'flags';
      /** distinct countries, top by count (max 5), ISO alpha-2 upper */
      countries: string[];
      /** number of distinct countries with real hands */
      countryCount: number;
      totalHands: number;
    }
  | {
      stage: 'top';
      top: { country: string; count: number }[];
      /** extra countries beyond the top 3 (`+M`) */
      moreCountries: number;
      totalCountries: number;
      totalHands: number;
    };

export function buildParticipationCapsule(
  hands: Pick<Hand, 'country' | 'isDemo' | 'status'>[],
): ParticipationCapsule {
  const real = hands.filter((h) => !h.isDemo && h.status === 'active');
  if (real.length === 0) return { stage: 'empty' };

  const by = new Map<string, number>();
  for (const h of real) {
    const c = (h.country || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(c)) continue;
    by.set(c, (by.get(c) ?? 0) + 1);
  }
  if (by.size === 0) return { stage: 'empty' };

  const rows = Array.from(by.entries())
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count || a.country.localeCompare(b.country));

  if (real.length >= PARTICIPATION_TOP_THRESHOLD) {
    const top = rows.slice(0, 3);
    return {
      stage: 'top',
      top,
      moreCountries: Math.max(0, rows.length - top.length),
      totalCountries: rows.length,
      totalHands: real.length,
    };
  }

  return {
    stage: 'flags',
    countries: rows.slice(0, PARTICIPATION_FLAG_MAX).map((r) => r.country),
    countryCount: rows.length,
    totalHands: real.length,
  };
}
