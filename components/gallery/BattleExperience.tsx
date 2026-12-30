'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import { flagSrc } from '@/lib/gallery/flags';
import { countryName, tenOfTen } from '@/lib/gallery/util';
import type { Gender, Locale, Pair, Progress, PublicHand, RevealHand, VoteResult } from '@/lib/gallery/types';
import type { Participation } from '@/lib/gallery/service';
import { LanguageSwitcher } from './LanguageSwitcher';
import { CameraIcon, CheckIcon, RefreshIcon, ShieldIcon, Wordmark } from './icons';

const VG_KEY = 'dh_vg';
const SEEN_MAX = 10;

type Phase = 'blind' | 'revealed' | 'loading' | 'cold';

/** Next-duel prefetch started the moment a vote is tapped (so `다음 손 보기` answers at 0ms). */
type Prefetch = {
  /** round the fetch was started for — a result from an older round is never consumed */
  round: number;
  promise: Promise<{ pair: Pair | null } | null>;
  /** set when the promise settles; stays `undefined` while in flight */
  result?: { pair: Pair | null } | null;
  /** resolves once both photos of the prefetched pair are downloaded AND decoded */
  images?: Promise<void>;
  /** true once `images` resolved — lets `loadNext` swap synchronously inside the tap */
  decoded?: boolean;
  /** strong refs so the decoded bitmaps stay in memory instead of being collected */
  keep?: HTMLImageElement[];
};

/**
 * Download + decode both photos of a pair into the browser's in-memory image cache.
 * The duel is swapped in only after this settles, so the new cards paint the real photo
 * on their very first frame — never a gray surface or the previous hand's photo.
 */
function preloadPairImages(p: Pair): { images: Promise<void>; keep: HTMLImageElement[] } {
  const keep: HTMLImageElement[] = [];
  const one = (url: string) =>
    new Promise<void>((resolve) => {
      if (!url) {
        resolve();
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      const onLoaded = () => {
        // decode() waits for the frame to be ready to paint (not just bytes downloaded)
        if (typeof img.decode === 'function') img.decode().then(finish).catch(finish);
        else finish();
      };
      img.onload = onLoaded;
      img.onerror = finish;
      img.src = url;
      keep.push(img);
      if (img.complete && img.naturalWidth > 0) onLoaded();
    });
  const images = Promise.all([one(p.a.imageUrl), one(p.b.imageUrl)]).then(() => undefined);
  return { images, keep };
}

type Props = {
  locale: Locale;
  t: Dict;
  initialPair: Pair | null;
  initialProgress: Progress;
  refParam?: string | null;
  /** real aggregate of active hands by country — null when fewer than 3 countries are live */
  participation?: Participation | null;
  /** minimum opposite-gender picks before a `10명 중 n명이 끌렸어요` number is shown */
  minPicks?: number;
};

export function BattleExperience({
  locale,
  t,
  initialPair,
  initialProgress,
  refParam = null,
  participation = null,
  minPicks = 10,
}: Props) {
  const [progress, setProgress] = useState<Progress>(initialProgress);
  const [pair, setPair] = useState<Pair | null>(initialPair);
  const [phase, setPhase] = useState<Phase>(initialPair ? 'blind' : 'cold');
  const [reveal, setReveal] = useState<{ a: RevealHand; b: RevealHand } | null>(null);
  const [chosen, setChosen] = useState<'A' | 'B' | null>(null);
  const [voterGender, setVoterGender] = useState<Gender | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  /** Screen 03 — shown the moment the last required pick unlocks upload (covers the blind screen). */
  const [unlockOpen, setUnlockOpen] = useState(false);
  /** after the first swap the next pair is already decoded → skip the card enter fade so it lands at once */
  const [instantSwap, setInstantSwap] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportPhoto, setReportPhoto] = useState<'A' | 'B'>('A');
  const [reportReason, setReportReason] = useState<number | null>(null);
  const [reportSending, setReportSending] = useState(false);
  /** participation sheet (opened from the `지금 {n}개국 참여 중` pill) — my gender · countries · removal contact */
  const [infoOpen, setInfoOpen] = useState(false);

  const seenRef = useRef<string[]>([]);
  const toastTimer = useRef<number | null>(null);
  const aliveRef = useRef(true);
  /** increments every time the shown duel changes — stale vote responses compare against it */
  const roundRef = useRef(0);
  const prefetchRef = useRef<Prefetch | null>(null);
  /** images already downloaded + decoded — held so the browser keeps their decoded frames ready */
  const keepAliveRef = useRef<HTMLImageElement[]>([]);

  const retainImages = useCallback((imgs: HTMLImageElement[]) => {
    if (imgs.length === 0) return;
    keepAliveRef.current = [...keepAliveRef.current, ...imgs].slice(-SEEN_MAX * 2);
  }, []);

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

  useEffect(() => {
    if (!infoOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInfoOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [infoOpen]);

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

  /** Next blind pair; `null` when the request failed (`{ pair: null }` means the pool is drained). */
  const fetchPair = useCallback(async (exclude: string): Promise<{ pair: Pair | null } | null> => {
    try {
      const res = await fetch(`/api/pair?exclude=${encodeURIComponent(exclude)}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = (await res.json()) as { pair?: Pair | null };
      return { pair: data?.pair ?? null };
    } catch {
      return null;
    }
  }, []);

  /** Show a new duel (or the cold screen when the pool is drained) and close the current round. */
  const applyPair = useCallback((p: Pair | null) => {
    roundRef.current += 1;
    prefetchRef.current = null;
    setPair(p);
    setReveal(null);
    setChosen(null);
    setPhase(p ? 'blind' : 'cold');
    setInstantSwap(true);
  }, []);

  const loadNext = useCallback(async () => {
    const pf = prefetchRef.current;
    if (pf && pf.round === roundRef.current) {
      if (pf.result !== undefined) {
        // prefetched while the reveal was on screen → switch in the same frame, no loading state
        prefetchRef.current = null;
        if (pf.result) {
          // wait for the photos to finish decoding (normally already done) before swapping
          if (!pf.decoded && pf.images) await pf.images;
          if (roundRef.current !== pf.round) return;
          applyPair(pf.result.pair);
          return;
        }
      } else {
        // prefetch still in flight (tapped within a few hundred ms of voting) — keep the reveal on screen
        const r = await pf.promise;
        if (roundRef.current === pf.round) {
          prefetchRef.current = null;
          if (r) {
            if (!pf.decoded && pf.images) await pf.images;
            if (roundRef.current !== pf.round) return;
            applyPair(r.pair);
            return;
          }
        } else {
          return;
        }
      }
    }
    const startRound = roundRef.current;
    setPhase('loading');
    const exclude = seenRef.current.slice(-SEEN_MAX).join(',');
    const r = await fetchPair(exclude);
    if (roundRef.current !== startRound) return;
    if (r) {
      if (r.pair) {
        // same guarantee on this path: decode both photos before the new duel appears
        const pre = preloadPairImages(r.pair);
        retainImages(pre.keep);
        await pre.images;
      }
      applyPair(r.pair);
      return;
    }
    // both the prefetch and the direct request failed — go back to the reveal (or cold) and tell the visitor
    setPhase(phase === 'cold' ? 'cold' : 'revealed');
    showToast(t.common.error);
  }, [applyPair, fetchPair, phase, retainImages, showToast, t.common.error]);

  const vote = async (side: 'A' | 'B') => {
    if (!pair || phase !== 'blind') return;
    const curPair = pair;
    const round = roundRef.current;
    const wasUnlocked = progress.unlocked;
    const prevSeen = seenRef.current;

    // Optimistic reveal: the photo is already on the device, so the reveal v2 layout renders at 0ms
    // and only its data slots (meta · note · stat numbers) pulse until POST /api/votes answers.
    setChosen(side);
    setReveal(null);
    setPhase('revealed');
    // short haptic on supported devices (Android Chrome) — ignored elsewhere
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(12);
    } catch {
      /* unsupported */
    }

    // Prefetch the next duel in the background right now → `다음 손 보기` also responds at 0ms.
    const nextSeen = [...prevSeen, curPair.a.code, curPair.b.code].slice(-SEEN_MAX);
    seenRef.current = nextSeen;
    const pf: Prefetch = { round, promise: fetchPair(nextSeen.join(',')) };
    pf.promise = pf.promise.then((r) => {
      pf.result = r;
      if (r?.pair) {
        // the moment the JSON lands, pull both photos into memory and decode them
        const pre = preloadPairImages(r.pair);
        pf.images = pre.images.then(() => {
          pf.decoded = true;
        });
        pf.keep = pre.keep;
        retainImages(pre.keep);
      }
      return r;
    });
    prefetchRef.current = pf;

    try {
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handA: curPair.a.code, handB: curPair.b.code, chosen: side, voterGender }),
      });
      if (!res.ok) throw new Error('vote_failed');
      const data = (await res.json()) as VoteResult;
      if (roundRef.current !== round) {
        // the visitor already moved on to another duel — the reveal is stale, progress is not
        setProgress(data.progress);
        return;
      }
      setReveal({ a: data.a, b: data.b });
      setProgress(data.progress);
      if (data.progress.unlocked && !wasUnlocked) {
        // Screen 03 — unlock moment.
        setUnlockOpen(true);
      }
    } catch {
      if (roundRef.current !== round) return;
      // roll back the optimistic reveal: back to the blind cards + toast
      seenRef.current = prevSeen;
      prefetchRef.current = null;
      setReveal(null);
      setChosen(null);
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
  const frac = threshold > 0 ? Math.min(1, progress.votedCount / threshold) : 1;
  // the mockup keeps a small visible sliver at 0 / 3 so the bar reads as "not started", not "broken"
  const barPct = Math.round((threshold > 0 ? Math.max(0.1, frac) : 1) * 100);

  // While the unlock modal (03) is up, the dimmed background stays on the blind duel like the mockup.
  const revealVisible = phase === 'revealed' && !unlockOpen;
  /** optimistic reveal: the reveal layout is on screen but POST /api/votes hasn't answered yet */
  const revPending = phase === 'revealed' && reveal === null;
  const chosenHand = reveal && chosen ? (chosen === 'A' ? reveal.a : reveal.b) : null;

  // Screen 02 (TDS reveal v2) — picked hand on top at 4:3, the compared hand as one small row below.
  const otherHand = reveal && chosen ? (chosen === 'A' ? reveal.b : reveal.a) : null;
  const chosenPub = pair && chosen ? (chosen === 'A' ? pair.a : pair.b) : null;
  const chosenImage = chosenPub ? chosenPub.imageUrl : '';
  const otherImage = pair && chosen ? (chosen === 'A' ? pair.b.imageUrl : pair.a.imageUrl) : '';
  const chosenIsDemo = chosenHand ? chosenHand.isDemo : Boolean(chosenPub?.isDemo);
  const chosenTen = chosenHand ? tenOfTen(chosenHand.winPct, chosenHand.matches, minPicks) : null;
  const otherTen = otherHand ? tenOfTen(otherHand.winPct, otherHand.matches, minPicks) : null;
  const genderText = (g: Gender) => (g === 'F' ? t.upload.female : t.upload.male);

  // `내 손 결과 카드까지 {n}번 남았어요` — `{n}` gets the Toss-blue bold inline.
  let submeta: ReactNode = null;
  if (revealVisible && !progress.unlocked && threshold > 0) {
    const n = Math.max(0, threshold - progress.votedCount);
    const parts = t.battle.remaining.split('{n}');
    submeta = (
      <>
        {parts[0]}
        <b>
          {n}
          {parts[1] ?? ''}
        </b>
      </>
    );
  }

  // After 3 / 3 the visitor's next step is always one tap away: photograph their own hand,
  // or open their result card once that hand is already up.
  const ownHandCode = progress.ownHandCode;
  const nextStepHref = ownHandCode ? `/h/${ownHandCode}` : '/upload';
  const nextStepLabel = ownHandCode ? t.battle.myCardCta : t.battle.unlockCta;
  const pillLabel = ownHandCode ? t.battle.pillCard : t.battle.pillUpload;

  const renderCard = (side: 'A' | 'B') => {
    if (!pair) return null;
    const pub: PublicHand = side === 'A' ? pair.a : pair.b;
    const rev = reveal ? (side === 'A' ? reveal.a : reveal.b) : null;
    const isRevealed = revealVisible && rev !== null;
    const isSelected = isRevealed && chosen === side;
    const cls = ['dhw-card', isRevealed ? 'revealed' : '', isSelected ? 'selected' : '', isRevealed && !isSelected ? 'dim' : '']
      .filter(Boolean)
      .join(' ');
    const genderLabel = rev ? (rev.gender === 'F' ? t.upload.female : t.upload.male) : '';
    const tenN = rev ? tenOfTen(rev.winPct, rev.matches, minPicks) : null;

    return (
      <button
        type="button"
        // key changes only when the duel pair changes → replays the card enter motion on Next hand
        key={`${side}-${pair.a.code}-${pair.b.code}`}
        className={cls}
        onClick={() => vote(side)}
        disabled={phase !== 'blind'}
        aria-label={isRevealed && rev ? `${countryName(locale, rev.country)} ${t.handTypes[rev.handType]}` : `hand ${side}`}
      >
        <img src={pub.imageUrl} alt="" draggable={false} />
        {pub.isDemo && <span className="dhw-demotag">{t.battle.demoTag}</span>}
        {isSelected && (
          <span className="dhw-pickbadge">
            <CheckIcon size={13} />
            {t.battle.pickedBadge}
          </span>
        )}
        {isRevealed && rev && (
          <div className="dhw-revealbar">
            <span className="dhw-revealbar-info">
              {countryName(locale, rev.country)} · {genderLabel} · {t.ageBands[rev.ageBand]} · {rev.registeredYm}
            </span>
            <span className={`dhw-revealbar-pill ${isSelected ? 'blue' : 'muted'}`}>
              {tenN !== null ? fmt(t.battle.tenWord, { n: tenN }) : t.battle.collecting}
            </span>
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="dhw dhw-battle">
      <header className="dhw-top">
        <Link href="/" aria-label={t.common.wordmark}>
          <Wordmark className="dhw-word" />
        </Link>
        <div className="dhw-top-right">
          {phase !== 'cold' &&
            (progress.unlocked ? (
              // 3 / 3 done → the pill itself is the shortcut to the next step
              <Link href={nextStepHref} className="dhw-count dhw-count-link blue" aria-label={nextStepLabel}>
                {pillLabel}
              </Link>
            ) : (
              <span className={`dhw-count ${phase === 'revealed' ? 'blue' : ''}`} role="status" aria-live="polite">
                {progressText}
              </span>
            ))}
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>

      {phase !== 'cold' && pair && (
        <div className="dhw-progress" aria-hidden="true">
          <i style={{ width: `${barPct}%` }} />
        </div>
      )}

      {phase === 'cold' || !pair ? (
        <div className="dhw-main dhw-cold">
          <h2>{t.battle.coldTitle}</h2>
          <p>{t.battle.coldBody}</p>
          <button type="button" className="dhw-btn-blue" style={{ maxWidth: 220 }} onClick={next}>
            <RefreshIcon className="inline mr-1.5" />
            {t.battle.coldCta}
          </button>
          {progress.unlocked && (
            <Link href={nextStepHref} className="dhw-linkbtn">
              {nextStepLabel}
            </Link>
          )}
          <p className="dhw-privacy">
            {t.common.privacyLabel}: <a href="mailto:privacy@dearhand.com">privacy@dearhand.com</a>
          </p>
        </div>
      ) : revealVisible && chosen ? (
        <div className={`dhw-main dhw-rev2${progress.unlocked ? ' dhw-rev2-done' : ''}`} aria-busy={revPending}>
          <div className="rev2-title">
            <h1 className="dhw-h1">{t.battle.revealTitle}</h1>
          </div>

          <div className="rev2-photo">
            <img
              src={chosenImage}
              alt={chosenHand ? `${countryName(locale, chosenHand.country)} · ${t.handTypes[chosenHand.handType]}` : ''}
              draggable={false}
            />
            {chosenIsDemo && <span className="dhw-demotag rev2-demo">{t.battle.demoTag}</span>}
            <span className="rev2-check" aria-hidden="true">
              <CheckIcon size={16} />
            </span>
          </div>

          <div className="rev2-meta">
            <div className="rev2-meta-l">
              {chosenHand ? (
                <>
                  <div className="rev2-country">
                    {countryName(locale, chosenHand.country)} · {genderText(chosenHand.gender)} · {t.ageBands[chosenHand.ageBand]}
                  </div>
                  <div className="rev2-sub">
                    {t.handTypes[chosenHand.handType]} · {fmt(t.battle.recorded, { ym: chosenHand.registeredYm })}
                  </div>
                </>
              ) : (
                <span className="rev2-sk" aria-hidden="true">
                  <span className="sk sk-meta1" />
                  <span className="sk sk-meta2" />
                </span>
              )}
            </div>
            {chosenHand ? (
              chosenTen !== null ? (
                <div className="rev2-stat">
                  <div className="rev2-num">{fmt(t.result.tenShort, { n: chosenTen })}</div>
                  <div className="rev2-stat-lbl">{t.battle.pickedLabel}</div>
                </div>
              ) : (
                <div className="rev2-stat">
                  <div className="rev2-num collecting">{t.battle.collecting}</div>
                </div>
              )
            ) : (
              <div className="rev2-stat" aria-hidden="true">
                <span className="sk sk-num" />
                <span className="sk sk-lbl" />
              </div>
            )}
          </div>

          <div className="rev2-note">
            <div className="rev2-note-lbl">{t.battle.noteLabel}</div>
            {chosenHand ? (
              <p className="rev2-note-txt">{chosenHand.note}</p>
            ) : (
              <div aria-hidden="true">
                <span className="sk sk-note" />
                <span className="sk sk-note sk-note2" />
              </div>
            )}
          </div>

          <div className="rev2-divider" aria-hidden="true" />
          <div className="rev2-other-lbl">{t.battle.otherLabel}</div>
          <div className="rev2-other">
            <div className="rev2-thumb">
              <img src={otherImage} alt="" draggable={false} />
            </div>
            {otherHand ? (
              <>
                <div className="rev2-other-info">
                  <div className="rev2-other-country">
                    {countryName(locale, otherHand.country)} · {genderText(otherHand.gender)} · {t.ageBands[otherHand.ageBand]}
                  </div>
                  <div className="rev2-other-sub">
                    {t.handTypes[otherHand.handType]} · {fmt(t.battle.recorded, { ym: otherHand.registeredYm })}
                  </div>
                </div>
                <div className={`rev2-other-stat ${otherTen === null ? 'collecting' : ''}`}>
                  {otherTen !== null ? fmt(t.result.tenShort, { n: otherTen }) : t.battle.collecting}
                </div>
              </>
            ) : (
              <>
                <div className="rev2-other-info" aria-hidden="true">
                  <span className="sk sk-other1" />
                  <span className="sk sk-other2" />
                </div>
                <span className="sk sk-ostat" aria-hidden="true" />
              </>
            )}
          </div>

          <div className="rev2-foot">
            {progress.unlocked ? (
              <>
                {/* 3 / 3 done — lead with the visitor's own next step, keep browsing as the quiet option */}
                <Link href={nextStepHref} className="dhw-btn-blue rev2-cta">
                  {nextStepLabel}
                </Link>
                <button type="button" className="rev2-second" onClick={next}>
                  {t.battle.keepExploring}
                </button>
              </>
            ) : (
              <>
                <button type="button" className="dhw-btn-blue rev2-cta" onClick={next}>
                  {t.battle.next}
                </button>
                {chosenHand ? (
                  submeta && <p className="rev2-hint">{submeta}</p>
                ) : (
                  <p className="rev2-hint" aria-hidden="true">
                    <span className="sk sk-hint" />
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="dhw-main">
          <div className="dhw-head">
            <h1 className="dhw-h1">{revealVisible ? t.battle.revealTitle : t.battle.title}</h1>
            <p className="dhw-sub">{revealVisible ? t.battle.revealSub : t.battle.sub}</p>
            {progress.referred && !revealVisible && <p className="dhw-refbanner">{t.battle.refBanner}</p>}
          </div>

          <div className={`dhw-stack${instantSwap ? ' dhw-stack-instant' : ''}`}>
            {renderCard('A')}
            {renderCard('B')}
          </div>

          {revealVisible && chosenHand && (
            <div className="dhw-summary">
              <div className="dhw-summary-lbl">
                {t.battle.summaryLabel} · {t.handTypes[chosenHand.handType]}
              </div>
              <p className="dhw-summary-txt">{chosenHand.note}</p>
            </div>
          )}

          {revealVisible && (
            <button type="button" className="dhw-btn-blue dhw-cta" onClick={next}>
              {t.battle.next}
            </button>
          )}
          {revealVisible && submeta && <p className="dhw-submeta">{submeta}</p>}
          {phase === 'loading' && (
            <button type="button" className="dhw-btn-blue dhw-cta" disabled>
              {t.common.loading}
            </button>
          )}

          <div className="dhw-foot">
            <div className="dhw-foot-row">
              <button
                type="button"
                className="dhw-particip"
                aria-haspopup="dialog"
                aria-expanded={infoOpen}
                onClick={() => setInfoOpen(true)}
              >
                {participation ? fmt(t.battle.participating, { n: participation.totalCountries }) : t.battle.infoPill}
              </button>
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
          </div>
        </div>
      )}

      {/* Participation sheet — opened by the footer pill. Always in the DOM (hidden when closed) so
          the removal contact (privacy@dearhand.com) stays reachable for assistive tech. */}
      <div
        className="dhw-mask"
        role="dialog"
        aria-modal="true"
        aria-label={t.battle.infoTitle}
        hidden={!infoOpen}
        onClick={() => setInfoOpen(false)}
      >
        <div className="dhw-sheet dhw-infosheet" onClick={(e) => e.stopPropagation()}>
          <span className="dhw-sheet-grip" aria-hidden="true" />
          <h3>{t.battle.infoTitle}</h3>
          {participation && <p className="dhw-info-sub">{fmt(t.battle.participating, { n: participation.totalCountries })}</p>}

          <div className="dhw-info-sec">
            <div className="dhw-sheet-label">{t.battle.votingAs}</div>
            <div className="dhw-vg">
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
          </div>

          {participation && (
            <div className="dhw-info-sec">
              <div className="dhw-sheet-label">{t.battle.globalLabel}</div>
              <div className="dhw-global" aria-label={t.battle.globalLabel}>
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
            </div>
          )}

          <p className="dhw-privacy">
            {t.common.privacyLabel}: <a href="mailto:privacy@dearhand.com">privacy@dearhand.com</a>
          </p>

          <button type="button" className="dhw-btn-soft dhw-info-close" onClick={() => setInfoOpen(false)}>
            {t.common.close}
          </button>
        </div>
      </div>

      {/* Screen 03 — unlock modal */}
      {unlockOpen && (
        <div
          className="dhw-mask dhw-mask--center"
          role="dialog"
          aria-modal="true"
          aria-label={t.battle.unlockTitle}
          onClick={() => setUnlockOpen(false)}
        >
          <div className="dhw-modal" onClick={(e) => e.stopPropagation()}>
            <span className="dhw-modal-state">{progressText}</span>
            <div className="dhw-modal-ic" aria-hidden="true">
              <CheckIcon size={28} />
            </div>
            <h2 className="dhw-modal-h">{t.battle.unlockTitle}</h2>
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
            <Link href={nextStepHref} className="dhw-btn-blue dhw-modal-cta">
              {nextStepLabel}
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
