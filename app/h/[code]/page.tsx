import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { LanguageSwitcher } from '@/components/gallery/LanguageSwitcher';
import { Wordmark } from '@/components/gallery/icons';
import { ResultActions } from '@/components/gallery/ResultActions';
import { COOKIE_VID } from '@/lib/gallery/config';
import { storeMode } from '@/lib/gallery/db';
import { fmt, getDict, type Dict } from '@/lib/gallery/i18n';
import { resolveHandReport } from '@/lib/gallery/report';
import { fetchInternalJson } from '@/lib/gallery/server-api';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { isValidVid } from '@/lib/gallery/server-cookies';
import { getArchive, getProgress } from '@/lib/gallery/service';
import { cardPickSummary } from '@/lib/gallery/stats';
import type { Archive, Hand, Locale, Progress } from '@/lib/gallery/types';
import { countryName } from '@/lib/gallery/util';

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

/**
 * Screen 06 — shareable result card (/h/[code], TDS report v2).
 * Real-only launch: the card is the AI first-impression report (nickname · one-line note ·
 * 3 keyword chips · 3 mood-balance bars · live choice) + share/save actions. Everything below
 * the actions (boost card, sub-stats, removal footer) is intentionally not shown.
 * Deleted codes are answered with 410 by middleware.ts; demo/seed codes are not served (404).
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
  const { archive } = await loadCard(params.code, vid);
  // Hidden / deleted / unknown / demo → 404 (deleted is intercepted earlier as 410 Gone in middleware).
  if (!archive) notFound();

  const { hand, stats } = archive;
  const genderLabel = hand.gender === 'F' ? t.upload.female : t.upload.male;

  // Result card report: AI report from `hands.ai_report`, otherwise the clean locale default.
  const report = resolveHandReport(hand, locale);
  const metaLine = reportMetaLine(locale, hand, t);
  const pick = cardPickSummary(stats);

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
          code={hand.code}
          imageUrl={hand.imageUrl}
          noText={noText}
          profile={{
            title: report.title,
            note: report.note,
            keywords: report.keywords,
            moodBars: report.moodBars,
          }}
          live={pick}
          refParam={refParam}
        />
      </div>
    </div>
  );
}
