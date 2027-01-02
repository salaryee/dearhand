import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { LanguageSwitcher } from '@/components/gallery/LanguageSwitcher';
import { ChevronLeft, Wordmark } from '@/components/gallery/icons';
import { CrownCard, type CrownChip, type CrownStory } from '@/components/gallery/CrownCard';
import { RememberOwnHand } from '@/components/gallery/MyHandSync';
import { COOKIE_VID } from '@/lib/gallery/config';
import { storeMode } from '@/lib/gallery/db';
import { fmt, getDict } from '@/lib/gallery/i18n';
import {
  leagueLabel,
  leagueShortLabel,
  rankDeltaShort,
  rankDeltaText,
  tierLabel,
  tierUpText,
} from '@/lib/gallery/leagues';
import { fetchInternalJson } from '@/lib/gallery/server-api';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { isValidVid } from '@/lib/gallery/server-cookies';
import { getArchive, getHandCrown, getProgress, type HandCrown } from '@/lib/gallery/service';
import type { Archive, Locale, Progress } from '@/lib/gallery/types';
import { countryName } from '@/lib/gallery/util';

export const dynamic = 'force-dynamic';

type Params = { code: string };

type CardData = { archive: Archive | null; progress: Progress | null; crown: HandCrown | null };

/**
 * Result crown data for /h/[code].
 * Mock store on serverless: new uploads and votes live in the API function only, so the page
 * reads them through `GET /api/hands/[code]?view=card` (see lib/gallery/server-api.ts).
 * Supabase mode shares one database → reads the store directly, as before.
 */
async function loadCard(code: string, vid: string | null): Promise<CardData> {
  if (storeMode() === 'mock') {
    const data = await fetchInternalJson<{
      state?: string;
      archive?: Archive | null;
      crown?: HandCrown | null;
      progress?: Progress;
    }>(`/api/hands/${encodeURIComponent(code)}?view=card`, vid);
    if (data) {
      return {
        archive: data.state === 'active' ? data.archive ?? null : null,
        crown: data.state === 'active' ? data.crown ?? null : null,
        progress: data.progress ?? null,
      };
    }
  }
  const [archive, crown, progress] = await Promise.all([
    getArchive(code),
    getHandCrown(code),
    vid ? getProgress(vid) : Promise.resolve(null),
  ]);
  return { archive, crown, progress };
}

function genderText(locale: Locale, gender: 'F' | 'M', t: ReturnType<typeof getDict>): string {
  return gender === 'F' ? t.upload.female : t.upload.male;
}

function ownerMeta(locale: Locale, country: string, gender: 'F' | 'M', ageBand: '20s' | '30s' | '40s' | '50s+', t: ReturnType<typeof getDict>): string {
  return `${countryName(locale, country)} · ${genderText(locale, gender, t)} · ${t.ageBands[ageBand]}`;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = getServerLocale();
  const t = getDict(locale);
  const { archive, crown } = await loadCard(params.code, null);
  if (!archive || !crown) {
    return { title: 'DearHand', robots: { index: false, follow: false } };
  }
  const { hand } = archive;
  const bestRow = crown.best?.row ?? null;
  const bestLabel = crown.best ? leagueLabel(locale, t, crown.best.def) : null;
  const headline =
    bestRow && bestLabel
      ? `${fmt(t.league.topPercent, { p: bestRow.topPercent })} · ${bestLabel}`
      : `${countryName(locale, hand.country)} ${t.ageBands[hand.ageBand]} · ${t.league.boardTitle}`;
  const description = hand.note.slice(0, 160) || t.league.boardSub;
  return {
    title: headline,
    description,
    alternates: { canonical: `/h/${hand.code}` },
    openGraph: {
      url: `/h/${hand.code}`,
      title: `${headline} — DearHand`,
      description,
      images: [{ url: hand.imageUrl, alt: `${countryName(locale, hand.country)} ${t.ageBands[hand.ageBand]}` }],
    },
    twitter: { card: 'summary_large_image', title: headline, description, images: [hand.imageUrl] },
    // Personal result cards stay out of search indexes; links are still followed back to the ranking.
    robots: { index: false, follow: true },
  };
}

/**
 * Toss-style ranking card (`/h/[code]`, 390×844 one screen, no scroll).
 *
 *   · best title auto-selected from every league the hand belongs to (lowest real percentile)
 *   · league comparison cells: 전체 · 국가 · 연령×성별 · 누구의 시선
 *   · `순위 카드 저장하기` → 1080×1920 dark story card (sticker zone empty, 0 codes)
 *   · `전체 랭킹 보기` → /rank
 *   · 4-letter type codes, boost card, removal footer and everything below stay removed
 *     (the DELETE API remains available).
 */
export default async function ArchivePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: { new?: string; ref?: string };
}) {
  const locale = getServerLocale();
  const t = getDict(locale);
  const vidRaw = cookies().get(COOKIE_VID)?.value;
  const vid = isValidVid(vidRaw) ? vidRaw : null;
  const { archive, crown } = await loadCard(params.code, vid);
  // Hidden / deleted / unknown / demo → 404 (deleted is intercepted earlier as 410 Gone in middleware).
  if (!archive || !crown) notFound();

  const { hand } = archive;
  const best = crown.best;
  const bestRow = best?.row ?? null;
  const crownTitle = best ? leagueLabel(locale, t, best.def) : null;
  const topText = bestRow ? fmt(t.league.topPercent, { p: bestRow.topPercent }) : null;
  // 9:16 story card is shared globally — always `TOP n%` regardless of locale.
  const storyTop = bestRow ? fmt(t.league.topPercentStory, { p: bestRow.topPercent }) : null;
  const delta = bestRow ? rankDeltaText(t, bestRow.delta) : null;
  const deltaShort = bestRow ? rankDeltaShort(t, bestRow.delta) : null;
  const deltaTone: CrownStory['deltaTone'] = bestRow
    ? bestRow.delta === null
      ? 'new'
      : bestRow.delta > 0
        ? 'up'
        : bestRow.delta < 0
          ? 'down'
          : 'flat'
    : 'flat';
  const tierText = bestRow
    ? tierUpText(t, bestRow) ?? (bestRow.tier ? fmt(t.league.tierNow, { to: tierLabel(t, bestRow.tier) }) : null)
    : null;

  const metaLine = ownerMeta(locale, hand.country, hand.gender, hand.ageBand, t);

  const chips: CrownChip[] = crown.chips.map((line) => {
    const label = leagueShortLabel(locale, t, line.def);
    const highlight = Boolean(best && best.def.id === line.def.id);
    if (line.status === 'ranked' && line.row) {
      return {
        key: line.def.id,
        label,
        value: `${line.row.topPercent}%`,
        sub: fmt(t.league.votesUnit, { n: line.votes }),
        state: 'ranked' as const,
        highlight,
      };
    }
    if (line.status === 'collecting') {
      return {
        key: line.def.id,
        label,
        value: fmt(t.league.collectingShort, { n: line.remainingVotes }),
        sub: fmt(t.league.votesUnit, { n: line.votes }),
        state: 'collecting' as const,
        highlight: false,
      };
    }
    return {
      key: line.def.id,
      label,
      value: fmt(t.league.lockedShort, { n: line.remainingEntries }),
      sub: fmt(t.league.lockedCount, { n: line.entries, min: line.def.minEntries }),
      state: 'locked' as const,
      highlight: false,
    };
  });

  const overall = crown.chips.find((l) => l.def.id === 'global');
  const overallPct = overall && overall.status === 'ranked' && overall.row ? overall.row.topPercent : null;
  const comparison =
    bestRow && overallPct !== null && best && best.def.id !== 'global' && bestRow.topPercent < overallPct
      ? fmt(t.league.comparisonLine, { overall: overallPct, best: bestRow.topPercent })
      : null;

  const collecting = crown.chips.filter((l) => l.status === 'collecting');
  const emptySub = collecting.length
    ? fmt(t.league.collectingVotes, { n: Math.min(...collecting.map((l) => l.remainingVotes)) })
    : t.league.bestTitleEmptySub;

  const story: CrownStory = {
    eyebrow: t.league.storyEyebrow,
    title: crownTitle ?? t.league.bestTitleEmpty,
    top: storyTop,
    delta: deltaShort,
    deltaTone,
    tier: tierText,
    sub: emptySub,
    points: crown.trend?.points ?? null,
  };

  const justAdded = searchParams?.new === '1';

  return (
    <div className="dhw dhg dhg-result">
      <RememberOwnHand code={hand.code} />
      <header className="dhw-top dhg-topbar">
        <div className="dhg-top-l">
          <Link href="/" className="dhg-back" aria-label={t.common.backHome}>
            <ChevronLeft size={22} />
          </Link>
          <Link href="/" aria-label={t.common.wordmark}>
            <Wordmark className="dhw-word" />
          </Link>
        </div>
        <div className="dhw-top-right">
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>

      <div className="dhg-main dhg-result-main">
        {justAdded && <p className="dhg-justadded">{t.result.justAdded}</p>}
        <CrownCard
          t={t}
          locale={locale}
          code={hand.code}
          imageUrl={hand.imageUrl}
          alt={`${countryName(locale, hand.country)} · ${genderText(locale, hand.gender, t)} · ${t.ageBands[hand.ageBand]}`}
          crownTitle={crownTitle}
          topText={topText}
          delta={delta}
          deltaTone={deltaTone}
          tier={tierText}
          comparison={comparison}
          metaLine={metaLine}
          chips={chips}
          trend={crown.trend}
          story={story}
          emptyTitle={t.league.bestTitleEmpty}
          emptySub={emptySub}
        />
      </div>
    </div>
  );
}
