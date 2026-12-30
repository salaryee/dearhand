/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Wordmark } from './icons';

/**
 * First-visit home screen (TDS v2) — one 390×844 screen, no scroll.
 * Matches `downloads/dearhand-home-tds-mockup.html`: white background, 2 overlapping sample
 * hand cards, a single quote bubble, two trust chips, the blue `시작하기 ›` CTA to `/play`.
 */
export function HomeExperience({ locale, t, countryCount }: { locale: Locale; t: Dict; countryCount: number }) {
  const h = t.home;
  return (
    <div className="dhw dhh">
      <header className="dhh-top">
        <Link href="/" aria-label={t.common.wordmark} className="dhh-logo-link">
          <Wordmark className="dhh-logo" />
        </Link>
        <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
      </header>

      <section className="dhh-hero">
        <div className="dhh-eyebrow">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="6.2" stroke="#1B64DA" strokeWidth="1.4" />
            <path
              d="M2 8h12M8 1.8c1.7 1.8 2.6 3.9 2.6 6.2S9.7 12.4 8 14.2M8 1.8C6.3 3.6 5.4 5.7 5.4 8s.9 4.4 2.6 6.2"
              stroke="#1B64DA"
              strokeWidth="1.2"
            />
          </svg>
          {h.eyebrow}
        </div>
        <h1 className="dhh-h1">
          {h.title1}
          <br />
          {h.title2}
        </h1>
        <p className="dhh-sub">{h.sub}</p>
      </section>

      {/* the whole sample-card zone is a tap target to `/play` — same box as the old <section>, so nothing moves */}
      <Link href="/play" className="dhh-visual" aria-label={h.sampleLabel}>
        <div className="dhh-card dhh-card--back">
          <img src="/demo/hand-03.webp" alt="" draggable={false} />
          <span className="dhh-tag">{h.sampleTag}</span>
        </div>

        <div className="dhh-card dhh-card--front">
          <img src="/demo/hand-04.webp" alt="" draggable={false} />
          <div className="dhh-scrim" aria-hidden="true" />
          <div className="dhh-pill">
            <span className="dhh-meta">{h.cardMeta}</span>
            <span className="dhh-stat">{fmt(t.result.tenShort, { n: 7 })}</span>
          </div>
        </div>

        <div className="dhh-quote">
          <span className="dhh-quote-dot" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
              <path d="M8 2.5L9.5 6.2L13.5 6.5L10.4 9.1L11.4 13L8 10.9L4.6 13L5.6 9.1L2.5 6.5L6.5 6.2L8 2.5Z" fill="#3182F6" />
            </svg>
          </span>
          <span className="dhh-quote-text">{h.quote}</span>
        </div>
      </Link>

      <div className="dhh-trust">
        <span className="dhh-chip">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3.2 8.2L6.5 11.5L12.8 4.8" stroke="#3182F6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {h.chipLive}
        </span>
        <span className="dhh-chip">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="6" stroke="#4E5968" strokeWidth="1.4" />
            <path
              d="M2.4 8h11.2M8 2c1.6 1.7 2.4 3.7 2.4 6S9.6 12.3 8 14M8 2C6.4 3.7 5.6 5.7 5.6 8s.8 4.3 2.4 6"
              stroke="#4E5968"
              strokeWidth="1.2"
            />
          </svg>
          {fmt(h.countries, { n: countryCount })}
        </span>
      </div>

      <Link href="/play" className="dhh-cta">
        {h.cta}
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M7.5 4.5L13 10L7.5 15.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      <p className="dhh-footnote">{h.footNote}</p>
    </div>
  );
}
