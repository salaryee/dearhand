import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { BoostCard } from '@/components/gallery/BoostCard';
import { LanguageSwitcher } from '@/components/gallery/LanguageSwitcher';
import { ResultActions } from '@/components/gallery/ResultActions';
import { COOKIE_VID } from '@/lib/gallery/config';
import { fmt, getDict, type Dict } from '@/lib/gallery/i18n';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { isValidVid } from '@/lib/gallery/server-cookies';
import { getArchive, getProgress } from '@/lib/gallery/service';
import type { Locale } from '@/lib/gallery/types';

export const dynamic = 'force-dynamic';

type Params = { code: string };

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = getServerLocale();
  const t = getDict(locale);
  const archive = await getArchive(params.code);
  if (!archive) {
    return { title: 'DearHand', robots: { index: false, follow: false } };
  }
  const { hand, stats } = archive;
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
    robots: { index: true, follow: true },
  };
}

function Missing({ locale, t }: { locale: Locale; t: Dict }) {
  return (
    <div className="dhw dhw-result">
      <header className="dhw-top">
        <Link href="/" className="dhw-word">
          {t.common.wordmark}
        </Link>
        <div className="dhw-top-right">
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>
      <div className="dhw-notfound">
        <h2>{t.result.notFoundTitle}</h2>
        <p>{t.result.notFoundBody}</p>
        <Link href="/" className="dhw-btn-dark" style={{ maxWidth: 250, marginTop: 10 }}>
          {t.result.notFoundCta}
        </Link>
      </div>
    </div>
  );
}

/** Screen 4 — shareable archive result card (/h/[code]). */
export default async function ArchivePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: { new?: string };
}) {
  const locale = getServerLocale();
  const t = getDict(locale);
  const archive = await getArchive(params.code);
  if (!archive) return <Missing locale={locale} t={t} />;

  const vidRaw = cookies().get(COOKIE_VID)?.value;
  const vid = isValidVid(vidRaw) ? vidRaw : null;
  const progress = await getProgress(vid);

  const { hand, stats } = archive;
  const genderLabel = hand.gender === 'F' ? t.upload.female : t.upload.male;
  const amongLabel = hand.gender === 'F' ? t.result.amongF : t.result.amongM;
  const pickedLabel = stats.pickedBy === 'men' ? t.result.pickedByMen : t.result.pickedByWomen;
  const topText = stats.topPercent === null ? t.result.emptyStat : fmt(t.result.top, { p: stats.topPercent });
  const pickedText = stats.pickedPct === null ? t.result.emptyStat : `${stats.pickedPct}%`;
  const matchesText = String(stats.matches);
  const countryLine = stats.topCountries.length
    ? stats.topCountries.map((c) => `${c.country} ${c.rate}%`).join(' · ')
    : null;
  const stamp = `${hand.country} · ${hand.registeredYm} · ${t.ageBands[hand.ageBand]}`;
  const justAdded = searchParams?.new === '1';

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
              <div className={`dhw-metric-val ${stats.topPercent === null ? 'pending' : 'accent'}`}>{topText}</div>
              <div className="dhw-metric-lbl">{amongLabel}</div>
            </div>
            <div className="dhw-metric">
              <div className={`dhw-metric-val ${stats.pickedPct === null ? 'pending' : ''}`}>{pickedText}</div>
              <div className="dhw-metric-lbl">{pickedLabel}</div>
            </div>
            <div className="dhw-metric">
              <div className="dhw-metric-val">{matchesText}</div>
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
              <span>{t.result.resonant} · {t.result.emptyStat}</span>
            </div>
          )}
        </div>
      </article>

      <BoostCard
        t={t}
        locale={locale}
        dailyVotes={progress.dailyVotes}
        boostDailyVotes={progress.boostDailyVotes}
        boostUntil={hand.boostUntil}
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
      />
    </div>
  );
}
