'use client';

/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import { flagSrc } from '@/lib/gallery/flags';
import {
  LEAGUE_MIN_ENTRIES,
  leagueCountryName,
  scoreText,
  type LeagueCategory,
  type RankBoardView,
  type RankLeagueView,
} from '@/lib/gallery/leagues';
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

/** 1.5px line lock — Toss line-icon family. */
function LockMini({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.6" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.4 10.5V8.2a3.6 3.6 0 017.2 0v2.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Live hand ranking board (`/rank`) — Toss stock-list rhythm.
 *
 *   · title `실시간 손등 랭킹` + gray season capsule (`2027.01 시즌 1`)
 *   · underline category tabs: 전체 · 국가 · 연령 · 성별 · 누구의 시선 (active ink + 2px bar)
 *   · soft sub-league pills inside a category when it has more than one league
 *   · TOP 5 rows: rank numeral (#1 rise red, 2–5 ink-2) · 44px round thumb · `일본 · 20대 여성` /
 *     `승률 80% · 41표` · right 100-point score `79.1점` + `▲1` (rise) / `▼1` (fall) / `–` (flat), no tier chip
 *   · one locked league row on surface (#F2F4F6): `미국 20대 · 4장 더 모이면 오픈` · `6/10`
 *   · bottom blue CTA `내 손 올리고 순위 보기` → /upload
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
        .slice(0, 1),
    [view.leagues],
  );

  return (
    <div className="dhg-rankboard">
      <section className="dhg-rank-head">
        <h1 className="dhg-rank-h1">{t.league.boardTitle}</h1>
        <span className="dhg-season dhg-num">{fmt(t.league.season, { ym: view.season.ym, n: view.season.no })}</span>
      </section>
      <p className="dhg-rank-sub">{t.league.boardSub}</p>

      <div className="dhg-tabs" role="tablist" aria-label={t.league.boardTitle}>
        {CATEGORY_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={cat === key}
            className={`dhg-tab${cat === key ? ' on' : ''}`}
            onClick={() => pickCategory(key)}
          >
            {categoryLabel(t, key)}
          </button>
        ))}
      </div>

      {byCat.length > 1 && (
        <div className="dhg-subs" role="tablist" aria-label={categoryLabel(t, cat)}>
          {byCat.map((l) => (
            <button
              key={l.id}
              type="button"
              role="tab"
              aria-selected={selected?.id === l.id}
              className={`dhg-sub dhg-num${selected?.id === l.id ? ' on' : ''}${l.open ? '' : ' locked'}`}
              onClick={() => setLeagueId(l.id)}
            >
              {l.label}
              {!l.open && <span> · {l.remaining}</span>}
            </button>
          ))}
        </div>
      )}

      {selected && (
        <>
          <div className="dhg-rank-meta">
            <b>{selected.label}</b>
            <span className="dhg-num">{fmt(t.league.top5Sub, { n: selected.rankedCount, v: selected.totalVotes })}</span>
          </div>

          {selected.open && selected.top.length > 0 ? (
            <ol className="dhg-rows" aria-label={selected.label}>
              {selected.top.map((r) => {
                const tone = r.delta === null ? 'flat' : r.delta > 0 ? 'up' : r.delta < 0 ? 'down' : 'flat';
                const shortDelta =
                  r.delta === null
                    ? t.league.rankNew
                    : r.delta > 0
                      ? `▲${r.delta}`
                      : r.delta < 0
                        ? `▼${-r.delta}`
                        : '–';
                const gender = r.gender === 'F' ? t.upload.female : t.upload.male;
                return (
                  <li className="dhg-row" key={r.code}>
                    <span className={`dhg-rk dhg-num${r.rank === 1 ? ' dhg-rk--1' : ''}`} aria-label={`${r.rank}`}>
                      {r.rank}
                    </span>
                    <span className="dhg-thumb">
                      <img src={r.imageUrl} alt="" draggable={false} />
                    </span>
                    <span className="dhg-row-info">
                      <span className="dhg-row-name">
                        <img className="dhg-flag" src={flagSrc(r.country)} alt="" width={16} height={12} draggable={false} />
                        {leagueCountryName(locale, r.country)} · {t.ageBands[r.ageBand]} {gender}
                      </span>
                      <span className="dhg-row-meta dhg-num">{fmt(t.league.winVotes, { n: r.votes, p: r.winPct })}</span>
                    </span>
                    <span className="dhg-row-right">
                      <span className="dhg-top dhg-num">{scoreText(t, r.score)}</span>
                      <span className={`dhg-row-delta dhg-num dhg-${tone}`}>{shortDelta}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="dhg-board-empty">
              <p className="dhg-board-empty-t">{selected.open ? t.league.boardEmpty : selected.label}</p>
              <p className="dhg-board-empty-s">
                {selected.open
                  ? t.league.boardEmptySub
                  : selected.remainingKind === 'photos'
                    ? fmt(t.league.lockedNeedPhotos, { n: selected.remaining })
                    : fmt(t.league.lockedNeedVoters, { n: selected.remaining })}
              </p>
            </div>
          )}
        </>
      )}

      {locked.length > 0 && (
        <section className="dhg-locked" aria-label={t.league.lockedTitle}>
          {locked.map((l) => (
            <div className="dhg-lockrow" key={l.id}>
              <span className="dhg-lock-ic">
                <LockMini size={14} />
              </span>
              <span className="dhg-lock-name">{l.label}</span>
              <span className="dhg-lock-sep" aria-hidden="true">
                ·
              </span>
              <span className="dhg-lock-need">
                {l.remainingKind === 'photos'
                  ? fmt(t.league.lockedNeedPhotos, { n: l.remaining })
                  : fmt(t.league.lockedNeedVoters, { n: l.remaining })}
              </span>
              <span className="dhg-lock-prog dhg-num">
                <b>{l.entries}</b>/{LEAGUE_MIN_ENTRIES}
              </span>
            </div>
          ))}
        </section>
      )}

      <div className="dhg-rank-cta">
        <Link href="/upload" className="dhw-btn-blue">
          {t.home.cta}
        </Link>
      </div>
    </div>
  );
}
