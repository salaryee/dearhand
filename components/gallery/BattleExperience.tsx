'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import { flagSrc } from '@/lib/gallery/flags';
import type { Gender, Locale, Pair, Progress, PublicHand, RevealHand, VoteResult } from '@/lib/gallery/types';
import type { Participation } from '@/lib/gallery/service';
import { LanguageSwitcher } from './LanguageSwitcher';
import { CameraIcon, RefreshIcon, ShieldIcon } from './icons';

const VG_KEY = 'dh_vg';
const SEEN_MAX = 10;
const RING_R = 46;
const RING_C = 2 * Math.PI * RING_R;

type Phase = 'blind' | 'voting' | 'revealed' | 'loading' | 'cold';

type Props = {
  locale: Locale;
  t: Dict;
  initialPair: Pair | null;
  initialProgress: Progress;
  refParam?: string | null;
  /** real aggregate of active hands by country — null when fewer than 3 countries are live */
  participation?: Participation | null;
};

export function BattleExperience({ locale, t, initialPair, initialProgress, refParam = null, participation = null }: Props) {
  const [progress, setProgress] = useState<Progress>(initialProgress);
  const [pair, setPair] = useState<Pair | null>(initialPair);
  const [phase, setPhase] = useState<Phase>(initialPair ? 'blind' : 'cold');
  const [reveal, setReveal] = useState<{ a: RevealHand; b: RevealHand } | null>(null);
  const [chosen, setChosen] = useState<'A' | 'B' | null>(null);
  const [voterGender, setVoterGender] = useState<Gender | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  /** Screen 03 — shown the moment the last required pick unlocks upload (covers the blind screen). */
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [ringPlayed, setRingPlayed] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportPhoto, setReportPhoto] = useState<'A' | 'B'>('A');
  const [reportReason, setReportReason] = useState<number | null>(null);
  const [reportSending, setReportSending] = useState(false);

  const seenRef = useRef<string[]>([]);
  const toastTimer = useRef<number | null>(null);
  const aliveRef = useRef(true);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    try {
      const v = localStorage.getItem(VG_KEY);
      if (v === 'F' || v === 'M') setVoterGender(v);
    } catch {
      /* private mode */
    }
    fetch(`/api/session${refParam ? `?ref=${encodeURIComponent(refParam)}` : ''}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (aliveRef.current && data?.progress) setProgress(data.progress as Progress);
      })
      .catch(() => undefined);
    return () => {
      aliveRef.current = false;
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const toggleGender = (g: Gender) => {
    setVoterGender((cur) => {
      const next = cur === g ? null : g;
      try {
        if (next) localStorage.setItem(VG_KEY, next);
        else localStorage.removeItem(VG_KEY);
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  // draw the UNLOCKED progress ring once the modal is on screen
  useEffect(() => {
    if (!unlockOpen) return;
    const id = window.requestAnimationFrame(() => window.requestAnimationFrame(() => setRingPlayed(true)));
    return () => window.cancelAnimationFrame(id);
  }, [unlockOpen]);

  const loadNext = useCallback(async () => {
    setPhase('loading');
    const exclude = seenRef.current.slice(-SEEN_MAX).join(',');
    try {
      const res = await fetch(`/api/pair?exclude=${encodeURIComponent(exclude)}`, { cache: 'no-store' });
      const data = (await res.json()) as { pair?: Pair | null };
      if (data?.pair) {
        setPair(data.pair);
        setReveal(null);
        setChosen(null);
        setPhase('blind');
      } else {
        setPair(null);
        setReveal(null);
        setPhase('cold');
      }
    } catch {
      setPhase('blind');
      showToast(t.common.error);
    }
  }, [showToast, t.common.error]);

  const vote = async (side: 'A' | 'B') => {
    if (!pair || phase !== 'blind') return;
    setPhase('voting');
    try {
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handA: pair.a.code, handB: pair.b.code, chosen: side, voterGender }),
      });
      if (!res.ok) throw new Error('vote_failed');
      const data = (await res.json()) as VoteResult;
      seenRef.current = [...seenRef.current, pair.a.code, pair.b.code].slice(-SEEN_MAX);
      const wasUnlocked = progress.unlocked;
      setReveal({ a: data.a, b: data.b });
      setChosen(side);
      setProgress(data.progress);
      setPhase('revealed');
      if (data.progress.unlocked && !wasUnlocked) {
        // Screen 03 — unlock moment: the modal takes over the blind screen before the reveal.
        setRingPlayed(false);
        setUnlockOpen(true);
      }
      // short haptic on supported devices (Android Chrome) — ignored elsewhere
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(12);
      } catch {
        /* unsupported */
      }
    } catch {
      setPhase('blind');
      showToast(t.common.error);
    }
  };

  const next = () => {
    if (phase === 'revealed' || phase === 'cold') void loadNext();
  };

  const submitReport = async () => {
    if (!pair || reportSending) return;
    setReportSending(true);
    try {
      const handCode = reportPhoto === 'A' ? pair.a.code : pair.b.code;
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          handCode,
          reason: reportReason !== null ? t.report.reasons[reportReason] : null,
        }),
      });
      if (!res.ok) throw new Error('report_failed');
      setReportOpen(false);
      showToast(t.report.done);
    } catch {
      showToast(t.common.error);
    } finally {
      setReportSending(false);
    }
  };

  const threshold = progress.unlockThreshold;
  const shownVotes = threshold > 0 ? Math.min(progress.votedCount, threshold) : progress.votedCount;
  const progressText = threshold > 0 ? `${shownVotes} / ${threshold}` : `${progress.votedCount} ✓`;
  const ringFrac = threshold > 0 ? Math.min(1, progress.votedCount / threshold) : 1;

  // While the unlock modal (03) is up, the dimmed background stays on the blind duel like the mockup.
  const revealVisible = phase === 'revealed' && !unlockOpen;
  const chosenHand = reveal && chosen ? (chosen === 'A' ? reveal.a : reveal.b) : null;

  let hintText = t.battle.hint;
  if (revealVisible) {
    hintText = progress.unlocked
      ? t.battle.subUnlocked
      : fmt(t.battle.subReveal, { n: Math.max(0, threshold - progress.votedCount) });
  }

  const renderCard = (side: 'A' | 'B') => {
    if (!pair) return null;
    const pub: PublicHand = side === 'A' ? pair.a : pair.b;
    const rev = reveal ? (side === 'A' ? reveal.a : reveal.b) : null;
    const isRevealed = revealVisible && rev !== null;
    const isSelected = isRevealed && chosen === side;
    const cls = ['dhw-card', isRevealed ? 'revealed' : '', isSelected ? 'selected' : ''].filter(Boolean).join(' ');
    const genderLabel = rev ? (rev.gender === 'F' ? t.upload.female : t.upload.male) : '';

    return (
      <button
        type="button"
        // key changes only when the duel pair changes → replays the card enter motion on Next Match
        key={`${side}-${pair.a.code}-${pair.b.code}`}
        className={cls}
        onClick={() => vote(side)}
        disabled={phase !== 'blind'}
        aria-label={isRevealed && rev ? `${rev.country} ${t.handTypes[rev.handType]}` : `hand ${side}`}
      >
        <img src={pub.imageUrl} alt="" draggable={false} />
        {!isRevealed && pub.isDemo && <span className="dhw-demotag">{t.battle.demoTag}</span>}
        <span className={`dhw-badge ${isSelected ? 'on' : ''}`}>
          {isSelected ? fmt(t.battle.pickedBadge, { s: side }) : side}
        </span>
        {isRevealed && rev && (
          <div className="dhw-revealbar">
            <span className="dhw-revealbar-info">
              {rev.country} · {genderLabel} · {t.ageBands[rev.ageBand]} · {rev.registeredYm}
            </span>
            <span className={`dhw-revealbar-pill ${isSelected ? 'accent' : 'gray'}`}>
              {rev.winPct === null ? t.battle.collecting : fmt(t.battle.win, { p: rev.winPct })}
            </span>
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="dhw dhw-battle">
      <header className="dhw-top">
        <span className="dhw-word">{t.common.wordmark}</span>
        <div className="dhw-top-right">
          {phase !== 'cold' && (
            <span className={`dhw-count ${progress.unlocked ? 'full' : ''}`} role="status" aria-live="polite">
              {progressText}
            </span>
          )}
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>

      {phase === 'cold' || !pair ? (
        <div className="dhw-main dhw-cold">
          <h2>{t.battle.coldTitle}</h2>
          <p>{t.battle.coldBody}</p>
          <button type="button" className="dhw-pill-outline" style={{ maxWidth: 220 }} onClick={next}>
            <RefreshIcon className="inline mr-1.5" />
            {t.battle.coldCta}
          </button>
          {progress.unlocked && (
            <Link href="/upload" className="dhw-linkbtn">
              {t.battle.unlockCta}
            </Link>
          )}
          <p className="dhw-privacy">
            {t.common.privacyLabel}: <a href="mailto:privacy@dearhand.com">privacy@dearhand.com</a>
          </p>
        </div>
      ) : (
        <div className="dhw-main">
          <div className="dhw-head">
            <div className="dhw-eyebrow">{revealVisible ? t.battle.revealEyebrow : t.battle.eyebrow}</div>
            <h1 className="dhw-h1">{revealVisible ? t.battle.revealTitle : t.battle.headline}</h1>
            {progress.referred && !revealVisible && <p className="dhw-refbanner">{t.battle.refBanner}</p>}
          </div>

          <div className={`dhw-stack ${revealVisible ? 'revealed' : ''}`}>
            <span className="dhw-vs" aria-hidden="true">
              VS
            </span>
            {renderCard('A')}
            {renderCard('B')}
          </div>

          {revealVisible && chosenHand && (
            <div className="dhw-quote-card">
              <div className="dhw-quote-lbl">
                HAND {chosen} · {t.battle.quoteLabel}
              </div>
              <p className="dhw-quote-txt">{chosenHand.note}</p>
              <div className="dhw-quote-chips">
                <span className="dhw-qchip">{t.handTypes[chosenHand.handType]}</span>
                <span className="dhw-qchip">{t.result.liveCamera}</span>
              </div>
            </div>
          )}

          {revealVisible && (
            <button type="button" className="dhw-pill-dark dhw-cta" onClick={next}>
              {t.battle.next}
            </button>
          )}
          {phase === 'loading' && (
            <button type="button" className="dhw-pill-dark dhw-cta" disabled>
              {t.common.loading}
            </button>
          )}

          <div className="dhw-foot">
            <div className="dhw-foot-hintrow">
              <p className="dhw-hint">{hintText}</p>
              <button
                type="button"
                className="dhw-reportbtn"
                onClick={() => {
                  setReportPhoto('A');
                  setReportReason(null);
                  setReportOpen(true);
                }}
              >
                {t.battle.report}
              </button>
            </div>

            <div className="dhw-meta">
              <div className="dhw-vg">
                <span>{t.battle.votingAs}</span>
                <button
                  type="button"
                  className={`dhw-vgbtn ${voterGender === 'F' ? 'on' : ''}`}
                  aria-pressed={voterGender === 'F'}
                  onClick={() => toggleGender('F')}
                >
                  {t.battle.woman}
                </button>
                <button
                  type="button"
                  className={`dhw-vgbtn ${voterGender === 'M' ? 'on' : ''}`}
                  aria-pressed={voterGender === 'M'}
                  onClick={() => toggleGender('M')}
                >
                  {t.battle.man}
                </button>
              </div>
              {participation && (
                <div className="dhw-global" aria-label={t.battle.globalLabel}>
                  <span className="dhw-global-lbl">{t.battle.globalLabel}</span>
                  {participation.top.map((c) => (
                    <span className="dhw-global-item" key={c.country} title={`${c.country} · ${c.count}`}>
                      <img className="dhw-fi" src={flagSrc(c.country)} alt={c.country} width={16} height={12} loading="lazy" />
                      <b>{c.count}</b>
                    </span>
                  ))}
                  {participation.totalCountries > participation.top.length && (
                    <span className="dhw-global-more">+{participation.totalCountries - participation.top.length}</span>
                  )}
                </div>
              )}
            </div>

            <p className="dhw-privacy">
              {t.common.privacyLabel}: <a href="mailto:privacy@dearhand.com">privacy@dearhand.com</a>
            </p>
          </div>
        </div>
      )}

      {/* Screen 03 — UNLOCKED modal */}
      {unlockOpen && (
        <div
          className="dhw-mask dhw-mask--center"
          role="dialog"
          aria-modal="true"
          aria-label={t.battle.unlockEyebrow}
          onClick={() => setUnlockOpen(false)}
        >
          <div className="dhw-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dhw-modal-eyebrow">{t.battle.unlockEyebrow}</div>
            <div className="dhw-ring" role="img" aria-label={progressText}>
              <svg viewBox="0 0 104 104" aria-hidden="true">
                <circle className="track" cx="52" cy="52" r={RING_R} />
                <circle
                  className={`bar ${ringPlayed ? 'drawn' : ''}`}
                  cx="52"
                  cy="52"
                  r={RING_R}
                  strokeDasharray={RING_C}
                  strokeDashoffset={ringPlayed ? RING_C * (1 - ringFrac) : RING_C}
                />
              </svg>
              <span className="dhw-ring-txt">{progressText}</span>
            </div>
            <h2 className="dhw-modal-h">{t.battle.unlockTitle}</h2>
            <p className="dhw-modal-b">{t.battle.unlockBody}</p>
            <ul className="dhw-modal-rows">
              <li className="dhw-modal-row">
                <CameraIcon size={18} />
                <span>{t.battle.unlockRow1}</span>
              </li>
              <li className="dhw-modal-row">
                <ShieldIcon size={18} />
                <span>{t.battle.unlockRow2}</span>
              </li>
            </ul>
            <Link href="/upload" className="dhw-pill-dark dhw-modal-cta">
              {t.battle.unlockCta}
            </Link>
            <button type="button" className="dhw-modal-later" onClick={() => setUnlockOpen(false)}>
              {t.battle.unlockLater}
            </button>
          </div>
        </div>
      )}

      {reportOpen && pair && (
        <div className="dhw-mask" role="dialog" aria-modal="true" aria-label={t.report.title} onClick={() => setReportOpen(false)}>
          <div className="dhw-sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{t.report.title}</h3>
            <p>{t.report.body}</p>

            <div className="dhw-sheet-label">{t.report.pickPhoto}</div>
            <div className="dhw-pick">
              <button type="button" className={reportPhoto === 'A' ? 'on' : ''} onClick={() => setReportPhoto('A')}>
                {t.report.photoA}
              </button>
              <button type="button" className={reportPhoto === 'B' ? 'on' : ''} onClick={() => setReportPhoto('B')}>
                {t.report.photoB}
              </button>
            </div>

            <div className="dhw-reasons">
              {t.report.reasons.map((r, i) => (
                <button
                  key={r}
                  type="button"
                  className={reportReason === i ? 'on' : ''}
                  onClick={() => setReportReason((cur) => (cur === i ? null : i))}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="dhw-sheet-actions">
              <button type="button" className="dhw-pill-outline" onClick={() => setReportOpen(false)}>
                {t.report.cancel}
              </button>
              <button type="button" className="dhw-btn-accent" disabled={reportSending} onClick={() => void submitReport()}>
                {t.report.submit}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="dhw-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
