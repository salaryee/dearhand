import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { BoostCard } from '@/components/gallery/BoostCard';
import { CountUpValue } from '@/components/gallery/CountUpValue';
import { LanguageSwitcher } from '@/components/gallery/LanguageSwitcher';
import { ResultActions } from '@/components/gallery/ResultActions';
import { COOKIE_VID, GALLERY } from '@/lib/gallery/config';
import { fmt, getDict } from '@/lib/gallery/i18n';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { isValidVid } from '@/lib/gallery/server-cookies';
import { getArchive, getProgress } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

type Params = { code: string };

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = getServerLocale();
  const t = getDict(locale);
  const archive = await getArchive(params.code);
  if (!archive) {
    return { title: 'DearHand', robots: { index: false, follow: false } };
  }
  const { hand } = archive;
  const typeLabel = t.handTypes[hand.handType];
  const title = `#${hand.code.toUpperCase()} · ${typeLabel} · ${hand.country}`;
  const description = hand.note.slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/h/${hand.code}` },
    openGraph: {
      url: `/h/${hand.code}`,
      title: `${title} — DearHand Archive`,
      description,
      images: [{ url: hand.imageUrl, alt: typeLabel }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [hand.imageUrl] },
    // Personal archive cards stay out of search indexes; links are still followed back to the gallery.
    robots: { index: false, follow: true },
  };
}

/** Screen 4 — shareable archive result card (/h/[code]). Deleted codes are answered with 410 by middleware.ts. */
export default async function ArchivePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: { new?: string; ref?: string };
}) {
  const locale = getServerLocale();
  const t = getDict(locale);
  const archive = await getArchive(params.code);
  // Hidden / deleted / unknown → 404 (deleted is intercepted earlier as 410 Gone in middleware).
  if (!archive) notFound();

  const vidRaw = cookies().get(COOKIE_VID)?.value;
  const vid = isValidVid(vidRaw) ? vidRaw : null;
  const progress = await getProgress(vid);

  const { hand, stats } = archive;
  const genderLabel = hand.gender === 'F' ? t.upload.female : t.upload.male;
  const amongLabel = hand.gender === 'F' ? t.result.amongF : t.result.amongM;
  const pickedLabel = stats.pickedBy === 'men' ? t.result.pickedByMen : t.result.pickedByWomen;

  // Minimum-sample guard: show a percentile only after MIN_MATCHES_FOR_RANK duels,
  // and a picked-by percentage only after MIN_OPP_VOTES_FOR_PICK opposite-gender votes.
  const minMatches = GALLERY.minMatchesForRank;
  const minPicks = GALLERY.minOppVotesForPick;
  const collectingTop = stats.matches < minMatches;
  const collectingPick = stats.pickedTotal < minPicks;
  const topText = collectingTop
    ? fmt(t.result.collectingTop, { n: stats.matches, need: minMatches })
    : stats.topPercent === null
      ? t.result.emptyStat
      : fmt(t.result.top, { p: stats.topPercent });
  const pickedText = collectingPick
    ? fmt(t.result.collectingPick, { m: stats.pickedTotal, need: minPicks })
    : stats.pickedPct === null
      ? t.result.emptyStat
      : `${stats.pickedPct}%`;
  const matchesText = String(stats.matches);
  const countryLine = stats.topCountries.length
    ? stats.topCountries.map((c) => `${c.country} ${c.rate}%`).join(' · ')
    : null;
  const stamp = `${hand.country} · ${hand.registeredYm} · ${t.ageBands[hand.ageBand]}`;
  const justAdded = searchParams?.new === '1';
  const refParam = typeof searchParams?.ref === 'string' ? searchParams.ref.slice(0, 40) : null;

  return (
    <div className="dhw dhw-result">
      <header className="dhw-top">
        <Link href="/" className="dhw-word">
          {t.common.wordmark}
        </Link>
        <div className="dhw-top-right">
          <span className="dhw-edition">
            {t.result.archiveLabel} · #{hand.code.toUpperCase()}
          </span>
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>

      {justAdded && <p className="dhw-justadded">{t.result.justAdded}</p>}

      <article className="dhw-poster">
        <div className="dhw-pframe">
          <div className="dhw-pinner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hand.imageUrl} alt={`${t.handTypes[hand.handType]} · ${genderLabel}`} />
            <span className="dhw-stamp">{stamp}</span>
            <span className="dhw-verified">{t.result.liveCamera}</span>
          </div>
        </div>
        <div className="dhw-pbody">
          <div className="dhw-metaline">
            <strong>{t.handTypes[hand.handType]}</strong>
            <span>· {genderLabel}</span>
            {hand.isDemo && <span className="dhw-demochip">{t.result.demoTag}</span>}
          </div>
          <div className="dhw-quotelabel">{t.result.quoteLabel}</div>
          <blockquote className="dhw-quote">“{hand.note}”</blockquote>

          <div className="dhw-divider" />

          <div className="dhw-metrics">
            <div className="dhw-metric">
              {collectingTop ? (
                <div className="dhw-metric-val pending collecting">{topText}</div>
              ) : (
                <CountUpValue className="dhw-metric-val accent" text={topText} />
              )}
              <div className="dhw-metric-lbl">{amongLabel}</div>
            </div>
            <div className="dhw-metric">
              {collectingPick ? (
                <div className="dhw-metric-val pending collecting">{pickedText}</div>
              ) : (
                <CountUpValue className="dhw-metric-val" text={pickedText} />
              )}
              <div className="dhw-metric-lbl">{pickedLabel}</div>
            </div>
            <div className="dhw-metric">
              <CountUpValue className="dhw-metric-val" text={matchesText} />
              <div className="dhw-metric-lbl">{t.result.matches}</div>
            </div>
          </div>

          {countryLine ? (
            <div className="dhw-cstrip">
              <span>{t.result.resonant}</span>
              <strong>{countryLine}</strong>
            </div>
          ) : (
            <div className="dhw-cstrip empty">
              <span>{t.result.resonantEmpty}</span>
            </div>
          )}
        </div>
      </article>

      <BoostCard
        t={t}
        dailyVotes={progress.dailyVotes}
        boostDailyVotes={progress.boostDailyVotes}
        guaranteedRemaining={hand.guaranteedBoostRemaining ?? 0}
      />

      <ResultActions
        t={t}
        locale={locale}
        code={hand.code}
        imageUrl={hand.imageUrl}
        isDemo={hand.isDemo}
        metaType={t.handTypes[hand.handType]}
        metaGender={genderLabel}
        quote={hand.note}
        stamp={stamp}
        metrics={{
          top: topText,
          topLabel: amongLabel,
          picked: pickedText,
          pickedLabel,
          matches: matchesText,
          matchesLabel: t.result.matches,
        }}
        countryLine={countryLine}
        refParam={refParam}
      />

      <p className="dhw-privacy">
        {t.common.privacyLabel}:{' '}
        <a href="mailto:privacy@dearhand.com">privacy@dearhand.com</a>
      </p>
    </div>
  );
}
