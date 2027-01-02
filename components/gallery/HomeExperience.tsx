/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';
import { flagSrc } from '@/lib/gallery/flags';
import type { ParticipationCapsule } from '@/lib/gallery/participation';
import type { HomeSnapshot } from '@/lib/gallery/service';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Wordmark } from './icons';

function CrownSvg({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.2 5.2L4.9 7.4L8 3L11.1 7.4L13.8 5.2L12.7 12.2H3.3L2.2 5.2Z" fill="#F5A524" />
      <rect x="3.3" y="12.6" width="9.4" height="1.6" rx="0.8" fill="#F5A524" />
    </svg>
  );
}

/**
 * First-visit home (`/`, B안 · multi-league ranking & gamification) — one 390×844 screen, no scroll.
 *
 *   · headline: `내 손 호감도, / 전 세계 상위 몇 %일까?`
 *   · best-title preview card (graphic only — 0 demo photos): `전체 38%` ↔ `한국 30대 TOP 7%`
 *     crown, so the multi-league promise reads in half a second.
 *   · 1-line real participation capsule (real active hands only): 0 → `첫 참여 국가가 되어 보세요`,
 *     1 country → `1개국 참여 중` (`1 country joined` in EN — singular), 1–99 → flags + `N개국 참여 중`,
 *     100+ → top counts.
 *   · trust chips (`100% 실제 손등` · `실측 투표 순위`), blue CTA `내 손 올리고 순위 받기` → /upload,
 *     secondary buttons `1:1 블라인드 대결` → /play and `랭킹 보드` → /rank.
 */
export function HomeExperience({ locale, t, snapshot }: { locale: Locale; t: Dict; snapshot: HomeSnapshot }) {
  const h = t.home;

  return (
    <div className="dhw dhh dhl">
      <header className="dhh-top">
        <Link href="/" aria-label={t.common.wordmark} className="dhh-logo-link">
          <Wordmark className="dhh-logo" />
        </Link>
        <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
      </header>

      <section className="dhl-home-hero">
        <div className="dhl-home-eyebrow">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="6.2" stroke="#1B64DA" strokeWidth="1.4" />
            <path
              d="M2 8h12M8 1.8c1.7 1.8 2.6 3.9 2.6 6.2S9.7 12.4 8 14.2M8 1.8C6.3 3.6 5.4 5.7 5.4 8s.9 4.4 2.6 6.2"
              stroke="#1B64DA"
              strokeWidth="1.2"
            />
          </svg>
          {h.eyebrow}
        </div>
        <h1 className="dhl-home-h1">
          {h.title1}
          <br />
          {h.title2}
        </h1>
        <p className="dhl-home-sub">{h.sub}</p>
      </section>

      {/* Best-title preview — pure graphic, no demo hand photos */}
      <section className="dhl-preview" aria-label={h.previewBadge}>
        <div className="dhl-preview-head">
          <span className="dhl-preview-badge">
            <CrownSvg size={14} />
            {h.previewBadge}
          </span>
        </div>

        <div className="dhl-pv-row" aria-hidden="true">
          <span className="dhl-pv-lbl">{h.previewOverall}</span>
          <span className="dhl-pv-track">
            <i style={{ width: h.previewOverallPct }} />
          </span>
          <span className="dhl-pv-val">{h.previewOverallPct}</span>
        </div>

        <div className="dhl-pv-swap" aria-hidden="true">
          <svg width="14" height="16" viewBox="0 0 14 16" fill="none">
            <path d="M7 1v13m0 0L2.6 9.6M7 14l4.4-4.4" stroke="#B0B8C1" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div className="dhl-pv-crown">
          <span className="dhl-pv-crown-ic" aria-hidden="true">
            <CrownSvg size={22} />
          </span>
          <span className="dhl-pv-crown-mid">
            <span className="dhl-pv-crown-lbl">{h.previewCrownLabel}</span>
            <span className="dhl-pv-crown-league">{h.previewCrownLeague}</span>
          </span>
          <span className="dhl-pv-crown-top">{h.previewCrownTop}</span>
        </div>

        <div className="dhl-pv-more" aria-hidden="true">
          {h.previewMore.split('·').map((item) => (
            <span className="dhl-pv-morechip" key={item}>
              {item.trim()}
            </span>
          ))}
        </div>

        <p className="dhl-preview-note">{h.previewNote}</p>
        <div className="dhl-preview-tags">
          {h.previewTags.split('·').map((tag) => (
            <span className="dhl-ptag" key={tag}>
              {tag.trim()}
            </span>
          ))}
        </div>
      </section>

      <div className="dhl-home-bottom">
        <ParticipationLine capsule={snapshot.participation} t={t} />

        <div className="dhl-home-trust">
          <span className="dhh-chip">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3.2 8.2L6.5 11.5L12.8 4.8" stroke="#3182F6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {h.chipLive}
          </span>
          <span className="dhh-chip">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 2.2L9.6 6.1L13.6 6.4L10.5 9.1L11.5 13L8 10.8L4.5 13L5.5 9.1L2.4 6.4L6.4 6.1L8 2.2Z" fill="#3182F6" />
            </svg>
            {h.chipAi}
          </span>
        </div>

        <Link href="/upload" className="dhh-cta dhl-home-cta">
          {h.cta}
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M7.5 4.5L13 10L7.5 15.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>

        <div className="dhl-home-alt">
          <Link href="/play" className="dhl-alt-btn">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="1.8" y="2.8" width="5.2" height="10.4" rx="1.6" fill="#3182F6" />
              <rect x="9" y="2.8" width="5.2" height="10.4" rx="1.6" fill="#C7DCFB" />
            </svg>
            {h.play}
          </Link>
          <Link href="/rank" className="dhl-alt-btn">
            <CrownSvg size={16} />
            {h.rank}
          </Link>
        </div>
      </div>
    </div>
  );
}

function Flag({ country }: { country: string }) {
  return <img className="dhh-flag" src={flagSrc(country)} alt="" width={19} height={14} draggable={false} />;
}

/** 1-line honest participation capsule — empty · flags (1–99) · top counts (100+). */
function ParticipationLine({ capsule, t }: { capsule: ParticipationCapsule; t: Dict }) {
  if (capsule.stage === 'empty') {
    return (
      <div className="dhh-capsule dhh-capsule--empty">
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M2 8h12M8 1.8c1.7 1.8 2.6 3.9 2.6 6.2S9.7 12.4 8 14.2" stroke="currentColor" strokeWidth="1.2" />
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
