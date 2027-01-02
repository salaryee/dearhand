'use client';

/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import { flagSrc } from '@/lib/gallery/flags';
import { LEAGUE_MIN_ENTRIES, leagueCountryName, tierLabel, type LeagueCategory, type RankBoardView, type RankLeagueView } from '@/lib/gallery/leagues';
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

function CrownMini({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.2 5.2L4.9 7.4L8 3L11.1 7.4L13.8 5.2L12.7 12.2H3.3L2.2 5.2Z" fill="#F5A524" />
      <rect x="3.3" y="12.6" width="9.4" height="1.6" rx="0.8" fill="#F5A524" />
    </svg>
  );
}

function LockMini({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="3.4" y="7" width="9.2" height="6.6" rx="2" fill="#B0B8C1" />
      <path d="M5.4 7V5.4a2.6 2.6 0 015.2 0V7" stroke="#B0B8C1" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * B안 — 「다중 리그 랭킹 보드」 (/rank).
 *
 *   · category chips: 전체 · 국가 · 연령 · 성별 · 누구의 시선 + season badge (`2027.01 시즌 1`)
 *   · sub-league chips inside the category (한국 / 일본 / 미국 …, 30대 여성 / 남성 …, 일본 유저 Pick …)
 *   · TOP 5 rows: rank crown/medal · square thumb · flag + age/gender · `N표 · 승률 P%` ·
 *     real percentile `TOP n%` · tier `티어 TOP n%` · rank change `▲2` / `▼1` / `신규`
 *   · locked leagues (below sample threshold): `미국 20대 · 4장 더 모이면 오픈` + `6/10` — honest, no fake rows.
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
                const tier = tierLabel(t, r.tier);
                return (
                  <li className="dhl-row" key={r.code}>
                    <span className={`dhl-rankno dhl-rankno--${r.rank}`} aria-label={`${r.rank}`}>
                      {r.rank === 1 ? <CrownMini size={17} /> : r.rank}
                    </span>
                    <span className="dhl-thumb">
                      <img src={r.imageUrl} alt="" draggable={false} />
                    </span>
                    <span className="dhl-row-info">
                      <span className="dhl-row-who">
                        <img className="dhl-miniflag" src={flagSrc(r.country)} alt="" width={17} height={13} draggable={false} />
                        {leagueCountryName(locale, r.country)} · {t.ageBands[r.ageBand]} {gender}
                      </span>
                      <span className="dhl-row-meta">{fmt(t.league.winVotes, { n: r.votes, p: r.winPct })}</span>
                    </span>
                    <span className="dhl-row-right">
                      <span className={`dhl-pct dhl-pct--${r.tier ?? 'none'}`}>{fmt(t.league.topPercent, { p: r.topPercent })}</span>
                      <span className="dhl-row-tags">
                        {tier && <span className="dhl-tier-chip">{fmt(t.league.tierNow, { to: tier })}</span>}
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
                  <LockMini size={15} />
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
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M7.5 4.5L13 10L7.5 15.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </div>
  );
}
