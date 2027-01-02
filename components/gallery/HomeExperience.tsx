/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';
import { flagSrc } from '@/lib/gallery/flags';
import type { ParticipationCapsule } from '@/lib/gallery/participation';
import type { HomeSnapshot } from '@/lib/gallery/service';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Wordmark } from './icons';

/** 1.5px line crown — no emoji, no filled block icon. */
function CrownLine({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3.6 8.4l4.3 3.3L12 5.1l4.1 6.6 4.3-3.3-1.5 9.4H5.1L3.6 8.4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M7.4 19.6h9.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function ArrowRight({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4.5 12h14m0 0l-5.2-5.2M18.5 12l-5.2 5.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** `TOP 7%` → { label: 'TOP', value: '7%' } so the numeral can be set in the display serif. */
function splitTop(text: string): { label: string; value: string } {
  const m = text.trim().match(/^(TOP)\s*(.+)$/i);
  return m ? { label: m[1].toUpperCase(), value: m[2] } : { label: '', value: text.trim() };
}

/**
 * First-visit home (`/`, B안 v2 — editorial warm ivory) — one 390×844 screen, no scroll.
 *
 *   · headline: `내 손 호감도, / 전 세계 상위 몇 %일까?`
 *   · ONE dark editorial ticket (the only card on the page): overall `38%` hairline track →
 *     champagne hairline → best league `한국 30대` with a large Instrument Serif `7%` + `TOP`.
 *   · 1-line real participation capsule (real active hands only) under the ticket
 *   · single ink CTA `내 손 올리고 순위 받기` → /upload
 *   · quiet trust line + two text links (`1:1 블라인드 대결` → /play · `랭킹 보드` → /rank)
 */
export function HomeExperience({ locale, t, snapshot }: { locale: Locale; t: Dict; snapshot: HomeSnapshot }) {
  const h = t.home;
  const top = splitTop(h.previewCrownTop);

  return (
    <div className="dhw dhh dhl dhl-home">
      <header className="dhw-top">
        <Link href="/" aria-label={t.common.wordmark}>
          <Wordmark className="dhw-word" />
        </Link>
        <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
      </header>

      <section className="dhl-home-hero">
        <p className="dhl-eyebrow">{h.eyebrow}</p>
        <h1 className="dhl-home-h1">
          {h.title1}
          <br />
          {h.title2}
        </h1>
        <p className="dhl-home-sub">{h.sub}</p>
      </section>

      {/* The one hero ticket — best-title preview (pure graphic, no demo photos) */}
      <section className="dhl-ticket" aria-label={h.previewBadge}>
        <div className="dhl-ticket-head">
          <span className="dhl-ticket-kicker">{h.previewBadge}</span>
          <span className="dhl-ticket-crown" aria-hidden="true">
            <CrownLine size={18} />
          </span>
        </div>

        <div className="dhl-ticket-overall" aria-hidden="true">
          <span className="dhl-ticket-o-lbl">{h.previewOverall}</span>
          <span className="dhl-ticket-o-track">
            <i style={{ width: h.previewOverallPct }} />
          </span>
          <span className="dhl-ticket-o-val">{h.previewOverallPct}</span>
        </div>

        <div className="dhl-ticket-rule" aria-hidden="true" />

        <div className="dhl-ticket-best">
          <div className="dhl-ticket-best-l">
            <span className="dhl-ticket-best-lbl">{h.previewCrownLabel}</span>
            <span className="dhl-ticket-best-league">{h.previewCrownLeague}</span>
          </div>
          <div className="dhl-ticket-top">
            {top.label && <span className="dhl-ticket-top-lbl">{top.label}</span>}
            <span className="dhl-ticket-top-num">{top.value}</span>
          </div>
        </div>

        <p className="dhl-ticket-note">{h.previewNote}</p>
      </section>

      <div className="dhl-home-bottom">
        <ParticipationLine capsule={snapshot.participation} t={t} />

        <Link href="/upload" className="dhl-cta">
          {h.cta}
          <ArrowRight size={18} />
        </Link>

        <p className="dhl-trust">
          {h.chipLive} · {h.chipAi}
        </p>

        <nav className="dhl-home-links" aria-label={t.league.boardTitle}>
          <Link href="/play">{h.play}</Link>
          <span className="dhl-home-links-dot" aria-hidden="true">
            ·
          </span>
          <Link href="/rank">{h.rank}</Link>
        </nav>
      </div>
    </div>
  );
}

function Flag({ country }: { country: string }) {
  return <img className="dhh-flag" src={flagSrc(country)} alt="" width={18} height={12} draggable={false} />;
}

/** 1-line honest participation capsule — empty · flags (1–99) · top counts (100+). */
function ParticipationLine({ capsule, t }: { capsule: ParticipationCapsule; t: Dict }) {
  if (capsule.stage === 'empty') {
    return (
      <div className="dhh-capsule dhh-capsule--empty">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9M12 3C9.5 5.6 8.2 8.6 8.2 12s1.3 6.4 3.8 9" stroke="currentColor" strokeWidth="1.3" />
        </svg>
        <span>{t.home.flagEmpty}</span>
      </div>
    );
  }
  if (capsule.stage === 'flags') {
    // Singular fix: one country reads `1개국 참여 중` / `1 country joined` (never `1 countries`).
    const label =
      capsule.countryCount === 1 ? t.home.flagCountryOne : fmt(t.home.flagCountries, { n: capsule.countryCount });
    return (
      <div className="dhh-capsule">
        <span className="dhh-flags" aria-hidden="true">
          {capsule.countries.map((c) => (
            <Flag key={c} country={c} />
          ))}
        </span>
        <span className="dhh-capsule-text" data-country-count={capsule.countryCount}>
          {label}
        </span>
      </div>
    );
  }
  const label = `${capsule.top.map((r) => `${r.country} ${r.count}`).join(' · ')}${capsule.moreCountries > 0 ? ` +${capsule.moreCountries}` : ''}`;
  return (
    <div className="dhh-capsule dhh-capsule--top" aria-label={label}>
      {capsule.top.map((row, i) => (
        <span className="dhh-capsule-top" key={row.country}>
          {i > 0 && (
            <span className="dhh-capsule-sep" aria-hidden="true">
              ·
            </span>
          )}
          <Flag country={row.country} />
          <b>{row.count}</b>
        </span>
      ))}
      {capsule.moreCountries > 0 && <span className="dhh-capsule-more">+{capsule.moreCountries}</span>}
    </div>
  );
}
