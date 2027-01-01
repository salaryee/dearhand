/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';
import { AXIS_ORDER, axisLabels } from '@/lib/gallery/archetypes';
import { previewReport } from '@/lib/gallery/report';
import { flagSrc } from '@/lib/gallery/flags';
import type { ParticipationCapsule } from '@/lib/gallery/participation';
import type { HomeSnapshot } from '@/lib/gallery/service';
import { LanguageSwitcher } from './LanguageSwitcher';
import { CameraIcon, ReportIcon, Wordmark } from './icons';

/**
 * First-visit home screen (TDS v3, real-only launch) — one 390×844 screen, no scroll.
 *
 * Core value: your hand back's first impression, read by AI right away →
 *   · preview card: `사진 1장 → AI 리포트` flow hint + 4-letter archetype code badge (SCKL)
 *     + fixed archetype name + vivid one-line observation + 3 keyword chips + 4 axis bars
 *     (윤곽·질감·온도감·비례) — built from the locale default of archetype SCKL, never a real
 *     participant's data and never a demo hand photo.
 *   · 1-line flag capsule (real active hands only): 0 → `첫 참여 국가가 되어 보세요`,
 *     1–99 → up to 5 dedup country flags + `N개국 참여 중`, 100+ → top 3 flags + real counts
 *     + `+M`.
 *   · trust chips (`직접 찍은 사진만` · `AI 첫인상 리포트`), blue CTA → `/upload`,
 *     secondary link → `/play` (`1:1 비교 · {n}/10` while the 10-photo gate is closed).
 */
export function HomeExperience({ locale, t, snapshot }: { locale: Locale; t: Dict; snapshot: HomeSnapshot }) {
  const h = t.home;
  const preview = previewReport(locale);
  const axisLabel = axisLabels(locale);
  const compareLabel = snapshot.gate.open ? h.compare : fmt(h.compareLocked, { n: snapshot.gate.count });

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

      {/* AI report preview — fixed archetype sample (SCKL), no demo hand photos */}
      <section className="dhh-report" aria-label={h.previewBadge}>
        <div className="dhh-flow">
          <span className="dhh-flow-step">
            <CameraIcon size={14} />
            {h.flowPhoto}
          </span>
          <span className="dhh-flow-arrow" aria-hidden="true">
            <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
              <path d="M1 5h11m0 0L8.6 1.6M12 5L8.6 8.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="dhh-flow-step dhh-flow-step--ai">
            <ReportIcon size={14} />
            {h.flowReport}
          </span>
          <span className="dhh-code" aria-label={`${t.result.typeSectionTitle} ${preview.archetype}`}>
            {preview.archetype}
          </span>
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
          <span className="dhh-report-balance-title">{t.result.typeSectionTitle}</span>
          <span className="dhh-report-balance-sub">{t.result.balanceSub}</span>
        </div>
        <div className="dhh-bars">
          {AXIS_ORDER.map((key, i) => (
            <div className="dhh-bar-row" key={key}>
              <span className="dhh-bar-label">{axisLabel[key]}</span>
              <span className="dhh-bar-track" aria-hidden="true">
                <span className={`dhh-bar-fill${i === 2 ? ' soft' : ''}`} style={{ width: `${preview.axes[key]}%` }} />
              </span>
              <span className="dhh-bar-val">{preview.axes[key]}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="dhh-bottom">
        <ParticipationLine capsule={snapshot.participation} t={t} />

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
          {compareLabel}
        </Link>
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
    return (
      <div className="dhh-capsule">
        <span className="dhh-flags" aria-hidden="true">
          {capsule.countries.map((c) => (
            <Flag key={c} country={c} />
          ))}
        </span>
        <span className="dhh-capsule-text">{fmt(t.home.flagCountries, { n: capsule.countryCount })}</span>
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
