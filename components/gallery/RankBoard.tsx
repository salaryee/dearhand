'use client';

/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import { flagSrc } from '@/lib/gallery/flags';
import { LEAGUE_MIN_ENTRIES, leagueCountryName, type LeagueCategory, type RankBoardView, type RankLeagueView } from '@/lib/gallery/leagues';
import type { Locale } from '@/lib/gallery/types';

const CATEGORY_KEYS: LeagueCategory[] = ['global', 'country', 'age', 'gender', 'pick'];

function categoryLabel(t: Dict, cat: LeagueCategory): string {
  switch (cat) {
    case 'global':
      return t.league.catGlobal;
    case 'country':
      return t.league.catCountry;
    case 'age':
      return t.league.catAge;
    case 'gender':
      return t.league.catGender;
    default:
      return t.league.catPick;
  }
}

/** 1.5px line lock — matches the editorial line-icon family. */
function LockMini({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8.4 10.5V8.2a3.6 3.6 0 017.2 0v2.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * B안 v2 — 「다중 리그 랭킹 보드」 (/rank), editorial ivory board.
 *
 *   · underline category tabs: 전체 · 국가 · 연령 · 성별 · 누구의 시선 + season (`2027.01 시즌 1`)
 *   · hairline sub-league pills inside the category (한국 / 일본 / 미국 …, 30대 여성 / 남성 …)
 *   · TOP 5 rows: Instrument Serif rank numeral (#1 in bronze) · square thumb · flag + age/gender ·
 *     `N표 · 승률 P%` · right-aligned `TOP n%` (no duplicate tier label) with `▲2` / `▼1` / `–`
 *   · locked leagues: minimal line-lock list with honest progress (`6/10`)
 */
export function RankBoard({ view, t, locale }: { view: RankBoardView; t: Dict; locale: Locale }) {
  const [cat, setCat] = useState<LeagueCategory>('global');
  const byCat = useMemo(() => view.leagues.filter((l) => l.category === cat), [view.leagues, cat]);
  const [leagueId, setLeagueId] = useState<string>('global');

  const pickCategory = (next: LeagueCategory) => {
    setCat(next);
    const first = view.leagues.find((l) => l.category === next);
    setLeagueId(first ? first.id : '');
  };

  const selected: RankLeagueView | null = byCat.find((l) => l.id === leagueId) ?? byCat[0] ?? null;

  const locked = useMemo(
    () =>
      view.leagues
        .filter((l) => !l.open)
        .slice()
        .sort((a, b) => a.remaining - b.remaining || b.entries - a.entries || a.id.localeCompare(b.id))
        .slice(0, 4),
    [view.leagues],
  );

  return (
    <div className="dhl-rankboard">
      <section className="dhl-rank-head">
        <div className="dhl-rank-head-top">
          <h1 className="dhl-rank-h1">{t.league.boardTitle}</h1>
          <span className="dhl-season-pill">{fmt(t.league.season, { ym: view.season.ym, n: view.season.no })}</span>
        </div>
        <p className="dhl-rank-sub">{t.league.boardSub}</p>
      </section>

      <div className="dhl-cats" role="tablist" aria-label={t.league.boardTitle}>
        {CATEGORY_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={cat === key}
            className={`dhl-cat${cat === key ? ' on' : ''}`}
            onClick={() => pickCategory(key)}
          >
            {categoryLabel(t, key)}
          </button>
        ))}
      </div>

      {byCat.length > 1 && (
        <div className="dhl-subs" role="tablist" aria-label={categoryLabel(t, cat)}>
          {byCat.map((l) => (
            <button
              key={l.id}
              type="button"
              role="tab"
              aria-selected={selected?.id === l.id}
              className={`dhl-sub${selected?.id === l.id ? ' on' : ''}${l.open ? '' : ' locked'}`}
              onClick={() => setLeagueId(l.id)}
            >
              {l.label}
              {!l.open && <span className="dhl-sub-lock"> · {l.remaining}</span>}
            </button>
          ))}
        </div>
      )}

      {selected && (
        <section className="dhl-board" aria-label={selected.label}>
          <div className="dhl-board-head">
            <h2 className="dhl-board-title">{selected.label}</h2>
            <span className="dhl-board-sub">{fmt(t.league.top5Sub, { n: selected.rankedCount, v: selected.totalVotes })}</span>
          </div>

          {selected.open && selected.top.length > 0 ? (
            <ol className="dhl-rows">
              {selected.top.map((r) => {
                const tone = r.delta === null ? 'new' : r.delta > 0 ? 'up' : r.delta < 0 ? 'down' : 'flat';
                const shortDelta =
                  r.delta === null ? t.league.rankNew : r.delta > 0 ? `▲${r.delta}` : r.delta < 0 ? `▼${-r.delta}` : '–';
                const gender = r.gender === 'F' ? t.upload.female : t.upload.male;
                return (
                  <li className="dhl-row" key={r.code}>
                    <span className={`dhl-rankno dhl-rankno--${r.rank}`} aria-label={`${r.rank}`}>
                      {r.rank}
                    </span>
                    <span className="dhl-thumb">
                      <img src={r.imageUrl} alt="" draggable={false} />
                    </span>
                    <span className="dhl-row-info">
                      <span className="dhl-row-who">
                        <img className="dhl-miniflag" src={flagSrc(r.country)} alt="" width={15} height={11} draggable={false} />
                        {leagueCountryName(locale, r.country)} · {t.ageBands[r.ageBand]} {gender}
                      </span>
                      <span className="dhl-row-meta">{fmt(t.league.winVotes, { n: r.votes, p: r.winPct })}</span>
                    </span>
                    <span className="dhl-row-right">
                      <span className={`dhl-pct dhl-pct--${r.tier ?? 'none'}`}>{fmt(t.league.topPercent, { p: r.topPercent })}</span>
                      <span className="dhl-row-tags">
                        <span className={`dhl-delta dhl-delta--${tone}`}>{shortDelta}</span>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : selected.open ? (
            <div className="dhl-board-empty">
              <p className="dhl-board-empty-t">{t.league.boardEmpty}</p>
              <p className="dhl-board-empty-s">{t.league.boardEmptySub}</p>
            </div>
          ) : (
            <div className="dhl-board-empty">
              <p className="dhl-board-empty-t">{selected.label}</p>
              <p className="dhl-board-empty-s">
                {selected.remainingKind === 'photos'
                  ? fmt(t.league.lockedNeedPhotos, { n: selected.remaining })
                  : fmt(t.league.lockedNeedVoters, { n: selected.remaining })}
              </p>
            </div>
          )}
        </section>
      )}

      {locked.length > 0 && (
        <section className="dhl-locked" aria-label={t.league.lockedTitle}>
          <h3 className="dhl-locked-title">{t.league.lockedTitle}</h3>
          <ul className="dhl-lockrows">
            {locked.map((l) => (
              <li className="dhl-lockrow" key={l.id}>
                <span className="dhl-lock-ic">
                  <LockMini size={14} />
                </span>
                <span className="dhl-lock-info">
                  <span className="dhl-lock-name">{l.label}</span>
                  <span className="dhl-lock-need">
                    {l.remainingKind === 'photos'
                      ? fmt(t.league.lockedNeedPhotos, { n: l.remaining })
                      : fmt(t.league.lockedNeedVoters, { n: l.remaining })}
                  </span>
                </span>
                <span className="dhl-lock-prog">
                  <b>{l.entries}</b>/{LEAGUE_MIN_ENTRIES}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link href="/upload" className="dhl-board-cta">
        <span>{t.home.cta}</span>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4.5 12h14m0 0l-5.2-5.2M18.5 12l-5.2 5.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </div>
  );
}
