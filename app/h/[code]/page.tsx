import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { BoostCard } from '@/components/gallery/BoostCard';
import { CountUpValue } from '@/components/gallery/CountUpValue';
import { LanguageSwitcher } from '@/components/gallery/LanguageSwitcher';
import { Wordmark } from '@/components/gallery/icons';
import { ResultActions, type ResultMetric } from '@/components/gallery/ResultActions';
import { COOKIE_VID, GALLERY } from '@/lib/gallery/config';
import { storeMode } from '@/lib/gallery/db';
import { fmt, getDict, type Dict } from '@/lib/gallery/i18n';
import { resolveHandReport } from '@/lib/gallery/report';
import { fetchInternalJson } from '@/lib/gallery/server-api';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { isValidVid } from '@/lib/gallery/server-cookies';
import { getArchive, getProgress } from '@/lib/gallery/service';
import { cardPickSummary } from '@/lib/gallery/stats';
import type { Archive, Hand, Locale, Progress } from '@/lib/gallery/types';
import { countryName, tenOfTen } from '@/lib/gallery/util';

export const dynamic = 'force-dynamic';

type Params = { code: string };

type CardData = { archive: Archive | null; progress: Progress | null };

/**
 * Archive card data for /h/[code].
 * Mock store on serverless: new uploads and votes live in the API function only, so the page
 * reads them through `GET /api/hands/[code]?view=card` (see lib/gallery/server-api.ts).
 * Supabase mode shares one database → reads the store directly, as before.
 */
async function loadCard(code: string, vid: string | null): Promise<CardData> {
  if (storeMode() === 'mock') {
    const data = await fetchInternalJson<{ state?: string; archive?: Archive | null; progress?: Progress }>(
      `/api/hands/${encodeURIComponent(code)}?view=card`,
      vid,
    );
    if (data) {
      return {
        archive: data.state === 'active' ? data.archive ?? null : null,
        progress: data.progress ?? null,
      };
    }
  }
  return { archive: await getArchive(code), progress: vid ? await getProgress(vid) : null };
}

/** Result-card meta line: `대한민국 · 남성 · 40대 · 2026.12` (localized country name + viewer locale). */
function reportMetaLine(locale: Locale, hand: Hand, t: Dict): string {
  const genderLabel = hand.gender === 'F' ? t.upload.female : t.upload.male;
  return `${countryName(locale, hand.country)} · ${genderLabel} · ${t.ageBands[hand.ageBand]} · ${hand.registeredYm}`;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = getServerLocale();
  const t = getDict(locale);
  const { archive } = await loadCard(params.code, null);
  if (!archive) {
    return { title: 'DearHand', robots: { index: false, follow: false } };
  }
  const { hand } = archive;
  const typeLabel = t.handTypes[hand.handType];
  const report = resolveHandReport(hand, locale);
  const title = `#${hand.code.toUpperCase()} · ${report.title || typeLabel} · ${hand.country}`;
  const description = report.note.slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/h/${hand.code}` },
    openGraph: {
      url: `/h/${hand.code}`,
      title: `${title} — DearHand`,
      description,
      images: [{ url: hand.imageUrl, alt: typeLabel }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [hand.imageUrl] },
    // Personal archive cards stay out of search indexes; links are still followed back to the gallery.
    robots: { index: false, follow: true },
  };
}

/** Screen 06 — shareable result card (/h/[code], TDS report v2). Deleted codes are answered with 410 by middleware.ts. */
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
  const { archive, progress: cardProgress } = await loadCard(params.code, vid);
  // Hidden / deleted / unknown → 404 (deleted is intercepted earlier as 410 Gone in middleware).
  if (!archive) notFound();

  const progress = cardProgress ?? (await getProgress(vid));

  const { hand, stats } = archive;
  const genderLabel = hand.gender === 'F' ? t.upload.female : t.upload.male;
  const amongLabel = hand.gender === 'F' ? t.result.amongF : t.result.amongM;
  const pickedLabel = stats.pickedBy === 'men' ? t.result.pickedByMen : t.result.pickedByWomen;

  // Result card report: AI report from `hands.ai_report`, otherwise the clean locale default.
  const report = resolveHandReport(hand, locale);
  const metaLine = reportMetaLine(locale, hand, t);
  const pick = cardPickSummary(stats);

  // Secondary stats (below the fold) keep the P0/P1 minimum-sample guards:
  // a percentile only after MIN_MATCHES_FOR_RANK duels, and `10명 중 n명` only after MIN_OPP_VOTES_FOR_PICK picks.
  const minMatches = GALLERY.minMatchesForRank;
  const minPicks = GALLERY.minOppVotesForPick;
  const collectingTop = stats.matches < minMatches || stats.topPercent === null;
  const collectingPick = stats.pickedTotal < minPicks || stats.pickedPct === null;
  const tenN = tenOfTen(stats.pickedPct, stats.pickedTotal, minPicks);

  const metrics: [ResultMetric, ResultMetric, ResultMetric] = [
    collectingTop
      ? { value: null, label: `${amongLabel} ${stats.matches}/${minMatches}`, collecting: t.result.collectingEarly }
      : { value: fmt(t.result.top, { p: stats.topPercent ?? 0 }), label: amongLabel, collecting: null },
    collectingPick || tenN === null
      ? { value: null, label: `${pickedLabel} ${stats.pickedTotal}/${minPicks}`, collecting: t.result.collectingEarly, dense: true }
      : { value: fmt(t.result.tenShort, { n: tenN }), label: pickedLabel, collecting: null, dense: true },
    { value: String(stats.matches), label: t.result.matches, collecting: null },
  ];

  const visitsLabel = stats.visitorCountryCount > 0 ? fmt(t.result.visitedCountries, { n: stats.visitorCountryCount }) : null;
  const moreCount = Math.max(0, stats.visitorCountryCount - stats.visitorCountries.length);
  const moreLabel = moreCount > 0 ? fmt(t.result.moreCountries, { n: moreCount }) : null;

  const noText = `NO. ${hand.code.toUpperCase()} · ${hand.registeredYm}`;
  const justAdded = searchParams?.new === '1';
  const refParam = typeof searchParams?.ref === 'string' ? searchParams.ref.slice(0, 40) : null;

  return (
    <div className="dhw dhw-result">
      <header className="dhw-top">
        <Link href="/" aria-label={t.common.wordmark}>
          <Wordmark className="dhw-word" />
        </Link>
        <div className="dhw-top-right">
          <span className="dhw-codepill dhw-codepill--result">NO. {hand.code.toUpperCase()}</span>
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>

      <div className="dhw-main dhw-result-main">
        {justAdded && <p className="dhw-justadded">{t.result.justAdded}</p>}

        <article className="dhw-report" data-report-source={report.source}>
          <div className="dhw-report-head">
            <span className="dhw-report-meta">{metaLine}</span>
            <span className="dhw-report-badge">{t.result.impressionBadge}</span>
          </div>

          <div className="dhw-report-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hand.imageUrl} alt={`${t.handTypes[hand.handType]} · ${genderLabel}`} />
            {hand.isDemo && <span className="dhw-report-demo">{t.result.demoTag}</span>}
          </div>

          <h1 className="dhw-report-title">{report.title}</h1>
          <p className="dhw-report-note">{report.note}</p>

          <div className="dhw-report-tags">
            {report.keywords.map((k, i) => (
              <span className="dhw-report-tag" key={`${k}-${i}`}>
                #{k}
              </span>
            ))}
          </div>

          <div className="dhw-report-divider" aria-hidden="true" />

          <div className="dhw-balance-head">
            <span className="dhw-balance-title">{t.result.balanceTitle}</span>
            <span className="dhw-balance-sub">{t.result.balanceSub}</span>
          </div>

          <div className="dhw-bars">
            {report.moodBars.map((b, i) => (
              <div className="dhw-bar-row" key={`${b.label}-${i}`}>
                <span className="dhw-bar-label">{b.label}</span>
                <span className="dhw-bar-track" aria-hidden="true">
                  <span className={`dhw-bar-fill${i === 2 ? ' soft' : ''}`} style={{ width: `${b.score}%` }} />
                </span>
                <span className="dhw-bar-val">{b.score}</span>
              </div>
            ))}
          </div>

          <div className={`dhw-live${pick.enough ? '' : ' dhw-live--waiting'}`}>
            <div className="dhw-live-l">
              <div className="dhw-live-title">{t.result.liveTitle}</div>
              <div className="dhw-live-sub">
                {pick.enough ? fmt(t.result.tenWord, { n: pick.m ?? 0 }) : t.result.liveSub}
              </div>
            </div>
            {pick.enough ? (
              <div className="dhw-live-r">
                <div className="dhw-live-big">{pick.m} / 10</div>
                <div className="dhw-live-unit">{t.result.liveUnit}</div>
              </div>
            ) : (
              <div className="dhw-live-wait">{fmt(t.result.waiting, { n: pick.n })}</div>
            )}
          </div>
        </article>

        <ResultActions
          t={t}
          locale={locale}
          code={hand.code}
          imageUrl={hand.imageUrl}
          isDemo={hand.isDemo}
          noText={noText}
          title={report.title}
          profile={{
            title: report.title,
            note: report.note,
            keywords: report.keywords,
            moodBars: report.moodBars,
          }}
          live={pick}
          metrics={metrics}
          visits={stats.visitorCountries}
          visitsLabel={visitsLabel}
          moreLabel={moreLabel}
          refParam={refParam}
        />

        <BoostCard
          t={t}
          dailyVotes={progress.dailyVotes}
          boostDailyVotes={progress.boostDailyVotes}
          guaranteedRemaining={hand.guaranteedBoostRemaining ?? 0}
        />

        <section className="dhw-substats">
          <div className="dhw-metrics">
            {metrics.map((m, i) => (
              <div className="dhw-metric" key={i}>
                {m.collecting ? (
                  <div className="dhw-metric-val collecting">{m.collecting}</div>
                ) : m.dense ? (
                  <div className="dhw-metric-val dense">{m.value ?? '—'}</div>
                ) : (
                  <CountUpValue className={`dhw-metric-val ${i === 0 ? 'accent' : ''}`} text={m.value ?? '—'} />
                )}
                <div className="dhw-metric-lbl">{m.label}</div>
              </div>
            ))}
          </div>

          <div className="dhw-visits">
            {visitsLabel ? (
              <>
                <span className="dhw-visits-lbl">{visitsLabel}</span>
                <span className="dhw-visits-pills">
                  {stats.visitorCountries.map((c) => (
                    <span className="dhw-vpill" key={c.country}>
                      <b>{c.country}</b> {c.count}
                    </span>
                  ))}
                  {moreLabel && <span className="dhw-vpill more">{moreLabel}</span>}
                </span>
              </>
            ) : (
              <span className="dhw-visits-empty">{t.result.resonantEmpty}</span>
            )}
          </div>
        </section>

        <p className="dhw-privacy">
          {t.common.privacyLabel}: <a href="mailto:privacy@dearhand.com">privacy@dearhand.com</a>
        </p>
      </div>
    </div>
  );
}
