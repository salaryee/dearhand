'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import type { AgeBand, Gender, Locale } from '@/lib/gallery/types';
import { flagSrc } from '@/lib/gallery/flags';
import {
  LEAGUE_MIN_VOTES,
  leagueCountryName,
  leagueShortLabel,
  rankDeltaText,
  scoreText,
  type LeagueDef,
} from '@/lib/gallery/leagues';
import type { ParticipationCapsule } from '@/lib/gallery/participation';
import type { HomeSnapshot } from '@/lib/gallery/service';
import { forgetMyHand, readMyHand } from '@/lib/gallery/my-hand';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Sparkline } from './Sparkline';
import { ChevronRight, Wordmark } from './icons';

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

/** `/api/hands/[code]?view=card` — only the fields the home hero reads. */
type CardLine = {
  def: LeagueDef;
  status: 'ranked' | 'collecting' | 'locked';
  row: { topPercent: number; delta: number | null } | null;
  votes: number;
  remainingVotes: number;
};
type CardResponse = {
  state?: string;
  crown?: {
    hand: { code: string };
    best: CardLine | null;
    chips: CardLine[];
    trend: { points: number[]; votes: number } | null;
  } | null;
};

/** The visitor's own hand as the home hero shows it (real crown data, never an example). */
type MyHandView =
  | {
      kind: 'ranked';
      code: string;
      /** short league label of the best title — `일본 유저 Pick` */
      league: string;
      topPercent: number;
      delta: number | null;
      deltaTone: 'up' | 'down' | 'flat' | 'new';
      votes: number;
      /** real-vote trend (호감 흐름), oldest → newest */
      points: number[];
    }
  | {
      kind: 'collecting';
      code: string;
      /** votes this hand has received so far (under the 5-vote threshold) */
      votes: number;
      /** fewest votes still needed in any open league — null when every league is still locked */
      remainingVotes: number | null;
    };

type Phase = 'new' | 'checking' | 'mine';

function pctOf(text: string): number {
  const m = text.match(/(\d+)/);
  return m ? Number.parseInt(m[1], 10) : 0;
}

function viewOfCrown(crown: NonNullable<CardResponse['crown']>, locale: Locale, t: Dict): MyHandView | null {
  const code = crown.hand?.code;
  if (!code) return null;
  const best = crown.best;
  if (best && best.status === 'ranked' && best.row) {
    const d = best.row.delta;
    return {
      kind: 'ranked',
      code,
      league: leagueShortLabel(locale, t, best.def),
      topPercent: best.row.topPercent,
      delta: d,
      deltaTone: d === null ? 'new' : d > 0 ? 'up' : d < 0 ? 'down' : 'flat',
      votes: crown.trend?.votes ?? best.votes,
      points: crown.trend ? crown.trend.points : [],
    };
  }
  const collecting = (crown.chips ?? []).filter((c) => c.status === 'collecting' && c.remainingVotes > 0);
  const remainingVotes = collecting.length ? Math.min(...collecting.map((c) => c.remainingVotes)) : null;
  const votes = crown.trend?.votes ?? Math.max(0, ...(crown.chips ?? []).map((c) => c.votes));
  return { kind: 'collecting', code, votes, remainingVotes };
}

/**
 * Home (`/`) — Toss-style live ranking preview, one 390×844 screen, no scroll.
 *
 *   · header: DearHand wordmark + `KO ▾`
 *   · title: `내 손 호감도, / 지금 몇 %일까?` + one-line sub
 *   · one surface module (#F2F4F6, radius 20):
 *       – hero:
 *           · first visit (no remembered hand) → example block (badge `예시`): `내 베스트 리그 · 한국 30대` /
 *             `상위 7%` + `전체 38% → 31%p↑` + example sparkline
 *           · returning visitor (`localStorage.dearhand_my_hand_code`) → the real crown from
 *             `/api/hands/[code]?view=card`: `내 손 순위 · 일본 유저 Pick` / `상위 4%` + `어제보다 ▲7계단 상승` +
 *             real 호감 흐름 sparkline, whole hero taps through to `/h/[code]`. Under 5 votes it
 *             honestly says `첫 순위 집계 중 · N표 더 모이면 열려요`. A gone (404/410) code is dropped
 *             from localStorage and the screen falls back to the first-visit view.
 *       – live block: `실시간 인기 순위` + honest 1-line participation (real hands only) and
 *         the real top 3 rows (rank badge · 34px round hand thumb · flag · league name ·
 *         100-point score · ▲/▼)
 *   · bottom: first visit → blue CTA `내 손 올리고 순위 보기` → /upload;
 *             returning → blue CTA `내 순위 자세히 보기` → /h/[code]; soft `1:1 대결` / `전체 랭킹`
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

  const [phase, setPhase] = useState<Phase>('new');
  const [mine, setMine] = useState<MyHandView | null>(null);

  // Returning visitor: swap the example hero for the visitor's own real crown.
  // The pre-paint boot script in app/page.tsx already hid the example block when a code exists.
  useEffect(() => {
    const code = readMyHand();
    if (!code) return;
    let alive = true;
    setPhase('checking');
    void (async () => {
      let view: MyHandView | null = null;
      try {
        const res = await fetch(`/api/hands/${encodeURIComponent(code)}?view=card`, { cache: 'no-store' });
        if (res.status === 404 || res.status === 410) {
          forgetMyHand(code);
        } else if (res.ok) {
          const data = (await res.json()) as CardResponse;
          if (data.state === 'active' && data.crown) {
            view = viewOfCrown(data.crown, locale, t);
            if (!view) forgetMyHand(code);
          } else {
            // deleted · hidden · unknown → never keep a dead code around
            forgetMyHand(code);
          }
        }
      } catch {
        /* offline — show the first-visit screen and keep the code for next time */
      }
      if (!alive) return;
      if (view) {
        setMine(view);
        setPhase('mine');
      } else {
        document.documentElement.removeAttribute('data-dh-my');
        setPhase('new');
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
          {mine ? (
            <MineHero mine={mine} t={t} />
          ) : phase === 'checking' ? (
            <div className="dhg-mod-skel" aria-hidden="true">
              <span className="dhg-skel dhg-skel--sm" />
              <span className="dhg-skel dhg-skel--lg" />
              <span className="dhg-skel dhg-skel--chart" />
            </div>
          ) : (
            <div className="dhg-mod-ex dhg-mod-new" aria-label={h.previewExample}>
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
          )}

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
          {mine ? (
            <Link href={`/h/${mine.code}`} className="dhw-btn-blue dhg-num">
              {h.myCta}
            </Link>
          ) : phase === 'checking' ? (
            <span className="dhg-cta-skel" aria-hidden="true" />
          ) : (
            <Link href="/upload" className="dhw-btn-blue dhg-num dhg-home-cta-new">
              {h.cta}
            </Link>
          )}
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

/**
 * Returning visitor hero — the visitor's own hand with its real crown data.
 * The whole block is a link to `/h/[code]` (tap → the full result card).
 */
function MineHero({ mine, t }: { mine: MyHandView; t: Dict }) {
  const h = t.home;
  const href = `/h/${mine.code}`;

  if (mine.kind === 'ranked') {
    const topText = fmt(t.league.topPercent, { p: mine.topPercent });
    return (
      <Link href={href} className="dhg-mod-ex dhg-mod-ex--mine dhg-mine" aria-label={`${h.myRankLabel} ${topText}`}>
        <div className="dhg-mod-top">
          <span className="dhg-mod-best">
            <span className="dhg-mod-best-lbl">{h.myRankLabel} ·&nbsp;</span>
            <b className="dhg-mod-best-league">{mine.league}</b>
          </span>
          <span className="dhg-mine-go" aria-hidden="true">
            <ChevronRight size={18} />
          </span>
        </div>
        <div className="dhg-mod-hero">
          <span className="dhg-mod-topval dhg-mod-topval--mine dhg-num">{topText}</span>
          <span className={`dhg-mod-delta dhg-${mine.deltaTone} dhg-num`}>
            <b>{rankDeltaText(t, mine.delta)}</b>
          </span>
        </div>
        <div className="dhg-mine-charthead">
          <span className="dhg-mine-chartlbl">{t.league.chartTitle}</span>
          <span className="dhg-mine-chartvotes dhg-num">{fmt(t.league.votesUnit, { n: mine.votes })}</span>
        </div>
        {mine.points.length >= 2 ? (
          <Sparkline
            className="dhg-mod-chart dhg-mine-chart"
            id="dhg-home-mine-spark"
            points={mine.points}
            width={322}
            height={68}
            padY={8}
          />
        ) : (
          <p className="dhg-mine-note">{t.league.chartNotice}</p>
        )}
      </Link>
    );
  }

  // Ranked leagues need 5 votes on a hand — until then show the honest collecting state.
  const sub =
    mine.remainingVotes !== null ? fmt(h.myCollectingSub, { n: mine.remainingVotes }) : t.league.bestTitleEmptySub;
  const got = Math.min(LEAGUE_MIN_VOTES, Math.max(0, mine.votes));
  return (
    <Link href={href} className="dhg-mod-ex dhg-mod-ex--mine dhg-mine dhg-mine--collecting" aria-label={`${h.myRankLabel} ${t.league.bestTitleEmpty}`}>
      <div className="dhg-mod-top">
        <span className="dhg-mod-best">
          <span className="dhg-mod-best-lbl">{h.myRankLabel}</span>
        </span>
        <span className="dhg-mine-go" aria-hidden="true">
          <ChevronRight size={18} />
        </span>
      </div>
      <div className="dhg-mod-hero">
        <span className="dhg-mod-topval dhg-mod-topval--mine dhg-num">{t.league.bestTitleEmpty}</span>
      </div>
      <p className="dhg-mine-sub dhg-num">{sub}</p>
      <div
        className="dhg-mine-prog"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={LEAGUE_MIN_VOTES}
        aria-valuenow={got}
        aria-label={sub}
      >
        <i style={{ width: `${(got / LEAGUE_MIN_VOTES) * 100}%` }} />
      </div>
      <div className="dhg-mine-progcap dhg-num" aria-hidden="true">
        <span>{fmt(t.league.votesUnit, { n: got })}</span>
        <span>{fmt(t.league.votesUnit, { n: LEAGUE_MIN_VOTES })}</span>
      </div>
    </Link>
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
