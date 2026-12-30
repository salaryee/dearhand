'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import { flagSrc } from '@/lib/gallery/flags';
import type { Gender, Locale, Pair, Progress, PublicHand, RevealHand, VoteResult } from '@/lib/gallery/types';
import type { Participation } from '@/lib/gallery/service';
import { LanguageSwitcher } from './LanguageSwitcher';
import { FlagIcon, RefreshIcon } from './icons';

const VG_KEY = 'dh_vg';
const SEEN_MAX = 10;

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
      setReveal({ a: data.a, b: data.b });
      setChosen(side);
      setProgress(data.progress);
      setPhase('revealed');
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
  const barPct = threshold > 0 ? Math.min(100, Math.round((progress.votedCount / threshold) * 100)) : 100;

  let subText = t.battle.subBlind;
  if (phase === 'revealed') {
    subText = progress.unlocked
      ? t.battle.subUnlocked
      : fmt(t.battle.subReveal, { n: Math.max(0, threshold - progress.votedCount) });
  }

  const renderCard = (side: 'A' | 'B') => {
    if (!pair) return null;
    const pub: PublicHand = side === 'A' ? pair.a : pair.b;
    const rev = reveal ? (side === 'A' ? reveal.a : reveal.b) : null;
    const isRevealed = phase === 'revealed' && rev !== null;
    const isSelected = isRevealed && chosen === side;
    const cls = [
      'dhw-card',
      isRevealed ? 'revealed' : '',
      isSelected ? 'selected' : '',
      isRevealed && !isSelected ? 'dim' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <button
        type="button"
        // key changes only when the duel pair changes → replays the card enter motion on Next Match
        key={`${side}-${pair.a.code}-${pair.b.code}`}
        className={cls}
        onClick={() => vote(side)}
        disabled={phase !== 'blind'}
        aria-label={isRevealed ? `${rev.country} ${t.handTypes[rev.handType]}` : `hand ${side}`}
      >
        <img src={pub.imageUrl} alt="" draggable={false} />
        {!isRevealed && pub.isDemo && <span className="dhw-demotag">{t.battle.demoTag}</span>}
        {isRevealed && rev && (
          <>
            <span className="dhw-datetag">
              {rev.registeredYm} · {t.ageBands[rev.ageBand]}
            </span>
            {isSelected && <span className="dhw-picktag">{t.battle.picked}</span>}
            <div className="dhw-reveal">
              <div className="dhw-revtop">
                <span className="dhw-revtitle">
                  {rev.country} · {rev.gender} · {t.handTypes[rev.handType]}
                </span>
                <span className={`dhw-revwin ${isSelected ? '' : 'gray'}`}>
                  {rev.winPct === null ? t.battle.newHand : fmt(t.battle.win, { p: rev.winPct })}
                </span>
              </div>
              <p className="dhw-revnote">“{rev.note}”</p>
            </div>
          </>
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
            <div className="dhw-prog" role="status" aria-live="polite">
              <span className="dhw-prog-txt">{progressText}</span>
              <span className="dhw-prog-bar">
                <span className="dhw-prog-fill" style={{ width: `${barPct}%` }} />
              </span>
            </div>
          )}
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>

      {phase === 'cold' || !pair ? (
        <div className="dhw-cold">
          <h2>{t.battle.coldTitle}</h2>
          <p>{t.battle.coldBody}</p>
          <button type="button" className="dhw-btn-ghost" style={{ maxWidth: 220, marginTop: 8 }} onClick={next}>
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
        <>
          <div className="dhw-head">
            <h1 className="dhw-h1">{t.battle.headline}</h1>
            <p className={`dhw-sub ${reveal ? 'accent' : ''}`}>{subText}</p>
            {progress.referred && <p className="dhw-refbanner">{t.battle.refBanner}</p>}
          </div>

          <div className="dhw-stack">
            <span className="dhw-vs" aria-hidden="true">
              VS
            </span>
            {renderCard('A')}
            {renderCard('B')}
          </div>

          {phase === 'revealed' && progress.unlocked && (
            <div className="dhw-unlock">
              <div>
                <div className="dhw-unlock-t">{t.battle.unlockTitle}</div>
                <div className="dhw-unlock-b">{fmt(t.battle.unlockBody, { n: threshold || progress.votedCount })}</div>
              </div>
              <Link href="/upload">{t.battle.unlockCta}</Link>
            </div>
          )}

          {phase === 'revealed' && (
            <button type="button" className="dhw-btn-dark" onClick={next}>
              {t.battle.next}
            </button>
          )}
          {phase === 'loading' && (
            <button type="button" className="dhw-btn-dark" disabled>
              {t.common.loading}
            </button>
          )}

          <div className="dhw-foot">
            <p className="dhw-hint">{t.battle.hint}</p>
            <div className="dhw-footrow">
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
              <button
                type="button"
                className="dhw-reportbtn"
                onClick={() => {
                  setReportPhoto('A');
                  setReportReason(null);
                  setReportOpen(true);
                }}
              >
                <FlagIcon />
                {t.battle.report}
              </button>
            </div>
            {participation && (
              <div className="dhw-global" aria-label={t.battle.globalLabel}>
                <span className="dhw-global-lbl">{t.battle.globalLabel}</span>
                {participation.top.map((c) => (
                  <span className="dhw-global-item" key={c.country} title={`${c.country} · ${c.count}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="dhw-fi" src={flagSrc(c.country)} alt={c.country} width={18} height={13} loading="lazy" />
                    <b>{c.count}</b>
                  </span>
                ))}
                {participation.totalCountries > participation.top.length && (
                  <span className="dhw-global-more">+{participation.totalCountries - participation.top.length}</span>
                )}
              </div>
            )}
            <p className="dhw-privacy">
              {t.common.privacyLabel}:{' '}
              <a href="mailto:privacy@dearhand.com">privacy@dearhand.com</a>
            </p>
          </div>
        </>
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
              <button type="button" className="dhw-btn-ghost" onClick={() => setReportOpen(false)}>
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
