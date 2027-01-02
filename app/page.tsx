import { redirect } from 'next/navigation';
import { HomeExperience, type HomeTopRow } from '@/components/gallery/HomeExperience';
import { getDict } from '@/lib/gallery/i18n';
import { buildRankBoard } from '@/lib/gallery/leagues';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { getHomeSnapshot, getLeagueInputs } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * Pre-paint hint for returning visitors: when this device remembers a hand
 * (`localStorage.dearhand_my_hand_code`), mark <html> before the first paint so the example
 * hero never flashes — CSS keeps `html[data-dh-my="1"] .dhg-mod-new / .dhg-home-cta-new` hidden
 * until HomeExperience swaps in the real crown (or clears the mark on a gone code).
 */
const MY_HAND_BOOT_SCRIPT =
  "try{if(localStorage.getItem('dearhand_my_hand_code'))document.documentElement.setAttribute('data-dh-my','1')}catch(e){}";

/**
 * First-visit home (Toss-style live ranking preview, real-only).
 * Core value: your hand back's first impression → ranks build from 1:1 blind picks → `/upload`.
 *
 * The server snapshot carries the 1-line participation strip (real hands only) and the
 * 10-photo gate; the live top 3 rows come from the real global league standings with each
 * hand's real photo thumbnail (same as `/rank`; empty state stays photo-free).
 * Shared links (`/?ref=...`) skip the home and go straight to `/play?ref=...`.
 */
export default async function HomePage({ searchParams }: { searchParams?: { ref?: string | string[] } }) {
  const refRaw = Array.isArray(searchParams?.ref) ? searchParams?.ref[0] : searchParams?.ref;
  const refParam = typeof refRaw === 'string' ? refRaw.slice(0, 40) : null;
  if (refParam) redirect(`/play?ref=${encodeURIComponent(refParam)}`);

  const locale = getServerLocale();
  const t = getDict(locale);
  const [snapshot, { hands, votes }] = await Promise.all([getHomeSnapshot(), getLeagueInputs()]);
  const board = buildRankBoard(hands, votes, locale, t);
  const globalLeague = board.leagues.find((l) => l.id === 'global');
  const top: HomeTopRow[] =
    globalLeague && globalLeague.open
      ? globalLeague.top.slice(0, 3).map((r) => ({
          code: r.code,
          imageUrl: r.imageUrl,
          country: r.country,
          gender: r.gender,
          ageBand: r.ageBand,
          score: r.score,
          delta: r.delta,
        }))
      : [];

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: MY_HAND_BOOT_SCRIPT }} />
      <HomeExperience locale={locale} t={t} snapshot={snapshot} top={top} />
    </>
  );
}
