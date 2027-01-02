/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import type { AgeBand, Gender, Locale } from '@/lib/gallery/types';
import { flagSrc } from '@/lib/gallery/flags';
import { leagueCountryName, scoreText } from '@/lib/gallery/leagues';
import type { ParticipationCapsule } from '@/lib/gallery/participation';
import type { HomeSnapshot } from '@/lib/gallery/service';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Sparkline } from './Sparkline';
import { Wordmark } from './icons';

/** One live top-3 row — real standings only (real hand photo thumbnail, same as `/rank`). */
export type HomeTopRow = {
  code: string;
  imageUrl: string;
  country: string;
  gender: Gender;
  ageBand: AgeBand;
  /** 100점 만점 보정 점수 (소수 1자리) */
  score: number;
  delta: number | null;
};

/** Example preview curve (labelled `예시` on screen — never presented as real data). */
const EXAMPLE_CURVE = [9, 15, 12, 21, 26, 24, 33, 41, 52];

function pctOf(text: string): number {
  const m = text.match(/(\d+)/);
  return m ? Number.parseInt(m[1], 10) : 0;
}

/**
 * First-visit home (`/`) — Toss-style live ranking preview, one 390×844 screen, no scroll.
 *
 *   · header: DearHand wordmark + `KO ▾`
 *   · title: `내 손 호감도, / 지금 몇 %일까?` + one-line sub
 *   · one surface module (#F2F4F6, radius 20):
 *       – example block (badge `예시`): `내 베스트 리그 · 한국 30대` / `상위 7%` (KO) in rise red +
 *         `전체 38% → 31%p↑` + a smooth red sparkline with soft gradient fill
 *       – live block: `실시간 인기 순위` + honest 1-line participation (real hands only) and
 *         the real top 3 rows (rank badge · 34px round hand thumb · flag · league name ·
 *         100-point score · ▲/▼)
 *   · bottom: blue CTA `내 손 올리고 순위 보기` → /upload + soft `1:1 대결` / `전체 랭킹`
 */
export function HomeExperience({
  locale,
  t,
  snapshot,
  top,
}: {
  locale: Locale;
  t: Dict;
  snapshot: HomeSnapshot;
  top: HomeTopRow[];
}) {
  const h = t.home;
  const overall = pctOf(h.previewOverallPct);
  const best = pctOf(h.previewCrownTop);
  const diff = Math.max(0, overall - best);

  return (
    <div className="dhw dhg dhg-home">
      <header className="dhw-top">
        <Link href="/" aria-label={t.common.wordmark}>
          <Wordmark className="dhw-word" />
        </Link>
        <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
      </header>

      <main className="dhg-main dhg-home-main">
        <section className="dhg-home-head">
          <h1 className="dhg-home-h1">
            {h.title1}
            <br />
            {h.title2}
          </h1>
          <p className="dhg-home-sub">{h.sub}</p>
        </section>

        <section className="dhg-module" aria-label={h.popularTitle}>
          <div className="dhg-mod-ex" aria-label={h.previewExample}>
            <div className="dhg-mod-top">
              <span className="dhg-mod-best">
                <span className="dhg-mod-best-lbl">{h.previewCrownLabel} ·&nbsp;</span>
                <b className="dhg-mod-best-league">{h.previewCrownLeague}</b>
              </span>
              <span className="dhg-exbadge">{h.previewExample}</span>
            </div>
            <div className="dhg-mod-hero">
              <span className="dhg-mod-topval dhg-num">{h.previewCrownTop}</span>
              <span className="dhg-mod-delta dhg-num">
                <span className="from">
                  {h.previewOverall} {h.previewOverallPct} →{' '}
                </span>
                <b>{fmt(h.previewDeltaUp, { diff })}</b>
              </span>
            </div>
            <Sparkline
              className="dhg-mod-chart"
              id="dhg-home-spark"
              points={EXAMPLE_CURVE}
              width={322}
              height={68}
              padY={8}
            />
          </div>

          <div className="dhg-mod-div" aria-hidden="true" />

          <div className="dhg-mod-pop">
            <div className="dhg-mod-pophead">
              <h2 className="dhg-mod-poptitle">{h.popularTitle}</h2>
              <ParticipationInline capsule={snapshot.participation} t={t} />
            </div>

            {top.length > 0 ? (
              <ol className="dhg-poprows">
                {top.map((r, i) => {
                  const tone = r.delta === null || r.delta === 0 ? 'flat' : r.delta > 0 ? 'up' : 'down';
                  const deltaTxt = r.delta === null || r.delta === 0 ? '–' : r.delta > 0 ? `▲${r.delta}` : `▼${-r.delta}`;
                  return (
                    <li className={`dhg-poprow${i === 0 ? ' dhg-poprow--1' : ''}`} key={r.code || `${r.country}-${r.gender}-${r.ageBand}-${i}`}>
                      <span className="dhg-poprk dhg-num">{i + 1}</span>
                      <span className="dhg-popthumb">
                        <img src={r.imageUrl} alt="" draggable={false} />
                      </span>
                      <span className="dhg-popname">
                        <img className="dhg-flag" src={flagSrc(r.country)} alt="" width={16} height={12} draggable={false} />
                        {leagueCountryName(locale, r.country)} · {t.ageBands[r.ageBand]}{' '}
                        {r.gender === 'F' ? t.upload.female : t.upload.male}
                      </span>
                      <span className="dhg-popright">
                        <span className="dhg-poptop dhg-num">{scoreText(t, r.score)}</span>
                        <span className={`dhg-popdelta dhg-num dhg-${tone}`}>{deltaTxt}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="dhg-popempty">{h.popularEmpty}</p>
            )}
          </div>
        </section>

        <div className="dhg-home-foot">
          <Link href="/upload" className="dhw-btn-blue dhg-num">
            {h.cta}
          </Link>
          <nav className="dhg-home-links" aria-label={h.rank}>
            <Link href="/play" className="dhw-btn-soft dhg-num">
              {h.play}
            </Link>
            <Link href="/rank" className="dhw-btn-soft">
              {h.rank}
            </Link>
          </nav>
          <p className="dhg-home-trust">
            {h.chipLive} · {h.chipAi}
          </p>
        </div>
      </main>
    </div>
  );
}

function Flag({ country }: { country: string }) {
  return <img className="dhg-part-flag" src={flagSrc(country)} alt="" width={15} height={11} draggable={false} />;
}

/** 1-line honest participation — empty · flags (1–99 hands) · top counts (100+ hands). */
function ParticipationInline({ capsule, t }: { capsule: ParticipationCapsule; t: Dict }) {
  if (capsule.stage === 'empty') {
    return <span className="dhg-part dhg-part--empty">{t.home.flagEmpty}</span>;
  }
  if (capsule.stage === 'flags') {
    // Singular fix: one country reads `1개국 참여 중` / `1 country joined` (never `1 countries`).
    const label =
      capsule.countryCount === 1 ? t.home.flagCountryOne : fmt(t.home.flagCountries, { n: capsule.countryCount });
    return (
      <span className="dhg-part" data-country-count={capsule.countryCount}>
        <span className="dhg-part-flags" aria-hidden="true">
          {capsule.countries.map((c) => (
            <Flag key={c} country={c} />
          ))}
        </span>
        <span className="dhg-part-text">{label}</span>
      </span>
    );
  }
  const aria = `${capsule.top.map((r) => `${r.country} ${r.count}`).join(' · ')}${capsule.moreCountries > 0 ? ` +${capsule.moreCountries}` : ''}`;
  return (
    <span className="dhg-part" aria-label={aria}>
      {capsule.top.map((row, i) => (
        <span className="dhg-part-top" key={row.country}>
          {i > 0 && (
            <span className="dhg-part-sep" aria-hidden="true">
              ·
            </span>
          )}
          <Flag country={row.country} />
          <b>{row.count}</b>
        </span>
      ))}
      {capsule.moreCountries > 0 && <span className="dhg-part-more">+{capsule.moreCountries}</span>}
    </span>
  );
}
