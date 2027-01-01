/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { type Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';
import { defaultReport } from '@/lib/gallery/report';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Wordmark } from './icons';

/**
 * First-visit home screen (TDS v2, real-only launch) — one 390×844 screen, no scroll.
 *
 * Core value: your hand back’s first impression, read by AI right away — a nickname, a
 * one-line impression, 3 keyword chips and 3 mood-balance bars, unlocked the moment a real
 * photo is uploaded (no votes or comparison needed first).
 *
 * The preview is a clean AI-report card built from the locale default report — never a demo
 * hand photo — and is labelled as a preview so it cannot be mistaken for a real participant.
 * Primary CTA → `/upload`, small secondary link → `/play` (1:1 comparison).
 */
export function HomeExperience({ locale, t }: { locale: Locale; t: Dict }) {
  const h = t.home;
  const preview = defaultReport(locale);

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

      {/* AI report preview — clean card, no demo hand photos */}
      <section className="dhh-report" aria-label={h.previewBadge}>
        <div className="dhh-report-head">
          <span className="dhh-report-badge">{h.previewBadge}</span>
        </div>
        <div className="dhh-report-title">{preview.title}</div>
        <p className="dhh-report-note">{preview.note}</p>
        <div className="dhh-report-tags">
          {preview.keywords.map((k, i) => (
            <span className="dhh-report-tag" key={`${k}-${i}`}>
              #{k}
            </span>
          ))}
        </div>
        <div className="dhh-report-divider" aria-hidden="true" />
        <div className="dhh-report-balance">
          <span className="dhh-report-balance-title">{t.result.balanceTitle}</span>
          <span className="dhh-report-balance-sub">{t.result.balanceSub}</span>
        </div>
        <div className="dhh-bars">
          {preview.moodBars.map((b, i) => (
            <div className="dhh-bar-row" key={`${b.label}-${i}`}>
              <span className="dhh-bar-label">{b.label}</span>
              <span className="dhh-bar-track" aria-hidden="true">
                <span className={`dhh-bar-fill${i === 2 ? ' soft' : ''}`} style={{ width: `${b.score}%` }} />
              </span>
              <span className="dhh-bar-val">{b.score}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="dhh-trust">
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

      <Link href="/upload" className="dhh-cta">
        {h.cta}
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M7.5 4.5L13 10L7.5 15.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      <Link href="/play" className="dhh-compare">
        {h.compare}
      </Link>
    </div>
  );
}
