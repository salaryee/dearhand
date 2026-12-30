'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import { AGE_BANDS, HAND_TYPES, type AgeBand, type Gender, type HandType, type Locale } from '@/lib/gallery/types';
import { LanguageSwitcher } from './LanguageSwitcher';
import { HandGuide } from './HandGuide';
import { CheckIcon, ChevronDown, CircleIcon, CloseIcon, DotIcon, FailIcon, LockIcon, TimerIcon, Wordmark } from './icons';

type Props = {
  locale: Locale;
  t: Dict;
  threshold: number;
  votedCount: number;
  unlocked: boolean;
  initialCountry: string;
  /** `?ref=` source for a visitor without a session cookie yet (recorded via /api/session) */
  refCode?: string | null;
};

const MAX_SIDE = 720;
const WEBP_QUALITY = 0.78;
const JPEG_FALLBACK_QUALITY = 0.72;
const TIMER_SECONDS = 3;
const IN_APP_RE = /instagram|threads|kakaotalk|twitter|\bx\/[\d.]+/i;

type DeviceMode = 'pending' | 'qr' | 'camera';
type CamState = 'idle' | 'starting' | 'live' | 'captured' | 'denied' | 'error';
type VerifyState = 'idle' | 'verifying' | 'pass' | 'rejected';

const COUNTRY_CODES = [
  'KR', 'JP', 'US', 'GB', 'CA', 'AU', 'SG', 'PH', 'TH', 'VN', 'ID', 'MY', 'IN', 'TW', 'HK', 'CN',
  'ES', 'MX', 'AR', 'CO', 'CL', 'PE', 'FR', 'DE', 'IT', 'PT', 'NL', 'BE', 'CH', 'AT', 'SE', 'NO',
  'DK', 'FI', 'PL', 'CZ', 'RO', 'GR', 'TR', 'IL', 'AE', 'SA', 'EG', 'ZA', 'NG', 'KE', 'BR', 'NZ', 'IE', 'HU',
];

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export function UploadExperience({ locale, t, threshold, votedCount, unlocked, initialCountry, refCode = null }: Props) {
  const router = useRouter();
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('pending');
  const [camState, setCamState] = useState<CamState>('idle');
  const [captured, setCaptured] = useState<string | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [ageBand, setAgeBand] = useState<AgeBand | null>(null);
  const [handType, setHandType] = useState<HandType | null>(null);
  const [country, setCountry] = useState<string>(initialCountry);
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [verify, setVerify] = useState<VerifyState>('idle');
  const [stage, setStage] = useState(0);
  const [verifyId, setVerifyId] = useState<string | null>(null);
  const [verifyKey, setVerifyKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [rejectReasons, setRejectReasons] = useState<string[]>([]);
  const [rejectOverride, setRejectOverride] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [timerOn, setTimerOn] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [inApp, setInApp] = useState(false);
  const [safariHref, setSafariHref] = useState<string | null>(null);

  // A visitor landing on /upload?ref=... without a cookie yet: mint the session + ref, then reload the gate.
  useEffect(() => {
    if (!refCode) return;
    let alive = true;
    fetch(`/api/session?ref=${encodeURIComponent(refCode)}`, { cache: 'no-store' })
      .then(() => {
        if (alive) router.refresh();
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [refCode, router]);

  // In-app browsers (Threads / Instagram / KakaoTalk / X) only: offer the "open in Safari" hint.
  useEffect(() => {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    if (IN_APP_RE.test(ua)) {
      setInApp(true);
      try {
        setSafariHref(`x-safari-${window.location.href}`);
      } catch {
        setSafariHref(null);
      }
    }
  }, []);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const keyRef = useRef('');
  const inflightRef = useRef<{ key: string; promise: Promise<string | null> } | null>(null);
  const autoTriedRef = useRef(false);
  const countdownTimerRef = useRef<number | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startCamera = useCallback(async () => {
    setCamState('starting');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        const err = new Error('unsupported');
        err.name = 'NotSupportedError';
        throw err;
      }
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1080 },
          height: { ideal: 1440 },
        },
      });
      streamRef.current = stream;
      setCamState('live');
    } catch (e) {
      const err = e as { name?: string };
      if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') {
        setCamState('denied');
      } else if (err?.name === 'NotSupportedError') {
        // no camera API on this device → offer the phone QR if we can, otherwise show the error
        if (typeof window !== 'undefined' && window.innerWidth >= 720) {
          setDeviceMode('qr');
          setCamState('idle');
        } else {
          setCamState('error');
        }
      } else {
        setCamState('error');
      }
    }
  }, [stopStream]);

  // decide mobile vs desktop once on the client
  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    const desktop = !coarse && window.innerWidth >= 720;
    setDeviceMode(desktop ? 'qr' : 'camera');
    return () => {
      stopStream();
      if (countdownTimerRef.current) window.clearInterval(countdownTimerRef.current);
    };
  }, [stopStream]);

  // attach the stream once it is live
  useEffect(() => {
    if (camState === 'live' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => undefined);
    }
  }, [camState]);

  // start the camera as soon as we're in camera mode (and not yet captured)
  useEffect(() => {
    if (deviceMode === 'camera' && camState === 'idle' && !captured) void startCamera();
  }, [deviceMode, camState, captured, startCamera]);

  // QR code for the "open this page on your phone" panel (desktop only)
  useEffect(() => {
    if (deviceMode !== 'qr') return;
    let alive = true;
    const url = `${window.location.origin}/upload`;
    import('qrcode')
      .then(async (mod) => {
        const QR = mod as unknown as {
          default?: { toDataURL: (t: string, o?: object) => Promise<string> };
          toDataURL?: (t: string, o?: object) => Promise<string>;
        };
        const fn = QR.default?.toDataURL ?? QR.toDataURL;
        if (!fn) return;
        const dataUrl = await fn(url, {
          width: 380,
          margin: 1,
          color: { dark: '#1C1B18', light: '#FFFDF9' },
        });
        if (alive) setQrUrl(dataUrl);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [deviceMode]);

  const countryNames = useMemo(() => {
    let dn: Intl.DisplayNames | null = null;
    try {
      dn = new Intl.DisplayNames([locale], { type: 'region' });
    } catch {
      dn = null;
    }
    const codes = COUNTRY_CODES.includes(initialCountry) ? COUNTRY_CODES : [initialCountry, ...COUNTRY_CODES];
    return codes.map((c) => ({
      code: c,
      name: dn?.of(c) ?? c,
      label: c === initialCountry ? `${dn?.of(c) ?? c} (${c}) · ${t.upload.countryAuto}` : `${dn?.of(c) ?? c} (${c})`,
    }));
  }, [locale, initialCountry, t.upload.countryAuto]);

  const capture = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    // Resize so the longest side is at most 720px, then encode as WebP 0.78 (≈40–80 KB).
    // Browsers without WebP encoding fall back to JPEG 0.72.
    const scale = Math.min(1, MAX_SIDE / Math.max(v.videoWidth, v.videoHeight));
    const w = Math.max(1, Math.round(v.videoWidth * scale));
    const h = Math.max(1, Math.round(v.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, w, h);
    let dataUrl = canvas.toDataURL('image/webp', WEBP_QUALITY);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', JPEG_FALLBACK_QUALITY);
    }
    stopStream();
    autoTriedRef.current = false;
    inflightRef.current = null;
    setVerify('idle');
    setStage(0);
    setVerifyId(null);
    setVerifyKey(null);
    setSubmitting(false);
    setRejectReasons([]);
    setRejectOverride(null);
    setCountdown(null);
    setCaptured(dataUrl);
    setCamState('captured');
  }, [stopStream]);

  const onShutter = () => {
    if (camState !== 'live' || countdown !== null) return;
    if (!timerOn) {
      capture();
      return;
    }
    // 3s timer — 3 · 2 · 1 countdown, then capture automatically.
    let left = TIMER_SECONDS;
    setCountdown(left);
    if (countdownTimerRef.current) window.clearInterval(countdownTimerRef.current);
    countdownTimerRef.current = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        if (countdownTimerRef.current) window.clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
        setCountdown(null);
        capture();
      } else {
        setCountdown(left);
      }
    }, 1000);
  };

  const retake = () => {
    autoTriedRef.current = false;
    inflightRef.current = null;
    setCaptured(null);
    setRejectReasons([]);
    setRejectOverride(null);
    setVerify('idle');
    setStage(0);
    setVerifyId(null);
    setVerifyKey(null);
    setSubmitting(false);
    setCountdown(null);
    setCamState('idle'); // effect restarts the camera
  };

  const eligible = Boolean(captured && gender && ageBand && handType && country && adultConfirmed);
  const payloadKey = captured ? `${captured.length}:${country}:${gender ?? ''}:${ageBand ?? ''}:${handType ?? ''}` : '';
  keyRef.current = payloadKey;

  // Any field change after a verify result invalidates it (the pending row holds the old profile).
  useEffect(() => {
    if (verify !== 'idle' && verifyKey !== payloadKey) {
      setVerify('idle');
      setStage(0);
      setVerifyId(null);
      setVerifyKey(null);
      setSubmitting(false);
      setRejectReasons([]);
      setRejectOverride(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payloadKey]);

  const runVerify = useCallback(
    (key: string, body: Record<string, unknown>): Promise<string | null> => {
      setVerify('verifying');
      setStage(0);
      setRejectReasons([]);
      setRejectOverride(null);
      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const timers = [
        window.setTimeout(() => setStage((s) => Math.max(s, 1)), 420),
        window.setTimeout(() => setStage((s) => Math.max(s, 2)), 900),
      ];

      const promise = (async (): Promise<string | null> => {
        try {
          const res = await fetch('/api/hands/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          });
          const data = (await res.json().catch(() => ({}))) as {
            pass?: boolean;
            verifyId?: string;
            reasons?: string[];
            error?: string;
            message?: string;
          };
          if (keyRef.current !== key) return null; // the form changed while checking → drop this result
          if (!res.ok) {
            if (data?.message) {
              setRejectReasons([data.error ?? 'limit']);
              setRejectOverride(data.message);
            } else {
              setRejectReasons(['generic']);
            }
            setVerify('rejected');
            setSubmitting(false);
            return null;
          }
          if (!data.pass) {
            setRejectReasons(data.reasons ?? []);
            setVerify('rejected');
            setSubmitting(false);
            return null;
          }
          // Let the three-step status play out briefly (✓ hand photo → ✓ safety → ● writing the line).
          const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
          const wait = Math.max(0, 1350 - (now - t0));
          if (wait > 0) await sleep(wait);
          if (keyRef.current !== key) return null;
          setStage(3);
          setVerify('pass');
          setVerifyId(data.verifyId ?? null);
          setVerifyKey(key);
          return data.verifyId ?? null;
        } catch {
          if (keyRef.current === key) {
            setRejectReasons(['generic']);
            setVerify('rejected');
            setSubmitting(false);
          }
          return null;
        } finally {
          timers.forEach((id) => window.clearTimeout(id));
          if (inflightRef.current?.key === key) inflightRef.current = null;
        }
      })();

      inflightRef.current = { key, promise };
      return promise;
    },
    [],
  );

  const verifyBody = useCallback(
    () => ({ imageDataUrl: captured, country, ageBand, gender, handType, locale, adultConfirmed }),
    [captured, country, ageBand, gender, handType, locale, adultConfirmed],
  );

  // Background verify as soon as the form is complete (adult confirmation included) — the form
  // stays fully editable while the Vision check runs, and the button only commits the result.
  useEffect(() => {
    if (!eligible || verify !== 'idle' || autoTriedRef.current) return;
    const key = keyRef.current;
    if (inflightRef.current && inflightRef.current.key === key) return;
    autoTriedRef.current = true;
    void runVerify(key, verifyBody());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eligible, verify, runVerify]);

  const commit = async (vid: string) => {
    const res2 = await fetch('/api/hands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verifyId: vid }),
    });
    const data2 = (await res2.json().catch(() => ({}))) as { code?: string; deleteToken?: string; error?: string };
    if (!res2.ok || !data2.code || !data2.deleteToken) throw new Error(data2?.error ?? 'commit_failed');
    try {
      const raw = localStorage.getItem('dh_own');
      const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
      map[data2.code] = data2.deleteToken;
      localStorage.setItem('dh_own', JSON.stringify(map));
    } catch {
      /* private mode — the card still works, delete just needs the upload device's storage */
    }
    router.push(`/h/${data2.code}?new=1`);
  };

  const submit = async () => {
    if (!eligible || submitting || verify === 'rejected') return;
    setSubmitting(true);
    try {
      const key = payloadKey;
      let vid: string | null = null;
      if (verify === 'pass' && verifyKey === key && verifyId) {
        vid = verifyId;
      } else if (inflightRef.current && inflightRef.current.key === key) {
        vid = await inflightRef.current.promise;
      } else {
        vid = await runVerify(key, verifyBody());
      }
      if (!vid) {
        setSubmitting(false);
        return;
      }
      await commit(vid);
    } catch {
      setSubmitting(false);
      setRejectReasons(['generic']);
      setVerify('rejected');
    }
  };

  const rejectMessage =
    rejectOverride ??
    (rejectReasons.includes('not_hand_back')
      ? t.upload.rejNotHand
      : rejectReasons.includes('unsafe')
        ? t.upload.rejUnsafe
        : rejectReasons.includes('spoof')
          ? t.upload.rejSpoof
          : t.upload.rejGeneric);

  // step status for the 05 status card: 0 hand photo · 1 safety/spoof · 2 one-line note
  const stepState = (i: 0 | 1 | 2): 'done' | 'active' | 'pending' | 'fail' => {
    if (verify === 'pass' || stage === 3) return 'done';
    if (verify === 'verifying') return i < stage ? 'done' : i === stage ? 'active' : 'pending';
    if (verify === 'rejected') {
      const safeFail = rejectReasons.includes('unsafe') || rejectReasons.includes('spoof');
      if (i === (safeFail ? 1 : 0)) return 'fail';
      return 'pending';
    }
    return 'pending';
  };

  const stepText = (i: 0 | 1 | 2): string => {
    const st = stepState(i);
    if (i === 0) return st === 'done' ? t.upload.stepHandDone : t.upload.stepHandPending;
    if (i === 1) return st === 'done' ? t.upload.stepSafeDone : t.upload.stepSafePending;
    if (st === 'done') return t.upload.stepNoteDone;
    return st === 'active' ? t.upload.stepNoteDoing : t.upload.stepNotePending;
  };

  const stepIcon = (i: 0 | 1 | 2) => {
    const st = stepState(i);
    if (st === 'done') return <CheckIcon size={15} />;
    if (st === 'fail') return <FailIcon size={15} />;
    if (st === 'active') {
      if (i === 2) return <DotIcon size={12} className="dhw-step-dot" />;
      return <span className="dhw-step-spin" aria-hidden="true" />;
    }
    return <CircleIcon size={14} />;
  };

  // ---------------- locked (not enough votes yet) ----------------
  if (!unlocked) {
    const pct = threshold > 0 ? Math.min(100, Math.round((votedCount / threshold) * 100)) : 0;
    return (
      <div className="dhw dhw-upload">
        <header className="dhw-top">
          <Link href="/" aria-label={t.common.wordmark}>
            <Wordmark className="dhw-word" />
          </Link>
          <div className="dhw-top-right">
            <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
          </div>
        </header>
        <div className="dhw-main dhw-lock">
          <span className="dhw-lockicon">
            <LockIcon />
          </span>
          <h2>{fmt(t.upload.lockedTitle, { n: threshold })}</h2>
          <p>{t.upload.lockedBody}</p>
          <span className="dhw-lockbar" aria-hidden="true">
            <i style={{ width: `${pct}%` }} />
          </span>
          <span className="dhw-lockcount">{fmt(t.upload.lockedProgress, { v: votedCount, n: threshold })}</span>
          <Link href="/play" className="dhw-btn-blue" style={{ maxWidth: 260, marginTop: 12 }}>
            {t.upload.lockedCta}
          </Link>
        </div>
      </div>
    );
  }

  // ---------------- Screen 04 — live camera (mobile) ----------------
  if (deviceMode === 'camera' && !captured) {
    return (
      <div className="dhw dhw-upload dhw-cam-screen">
        <header className="dhw-cam-top">
          <Link href="/" aria-label={t.common.wordmark}>
            <Wordmark className="dhw-cam-word" />
          </Link>
          <span className="dhw-cam-mode">{t.upload.camBack}</span>
          <button type="button" className="dhw-cam-close" aria-label={t.common.close} onClick={() => router.push('/play')}>
            <CloseIcon size={18} />
          </button>
        </header>

        <div className="dhw-cam-view">
          <video ref={videoRef} playsInline muted autoPlay />

          {camState === 'live' && (
            <>
              <div className="dhw-cam-tip">{t.upload.camTip}</div>
              <HandGuide />
              {countdown !== null && (
                <div className="dhw-cam-count" role="status" aria-live="assertive">
                  {countdown}
                </div>
              )}
              {inApp && safariHref && (
                <a className="dhw-cam-safari" href={safariHref}>
                  {t.upload.safariHint}
                </a>
              )}
            </>
          )}

          {camState !== 'live' && (
            <div className="dhw-cam-state">
              <span>
                {camState === 'starting' || camState === 'idle'
                  ? t.common.loading
                  : camState === 'denied'
                    ? t.upload.camDenied
                    : t.upload.camError}
              </span>
              {(camState === 'denied' || camState === 'error') && (
                <button type="button" className="dhw-cam-retry" onClick={() => void startCamera()}>
                  {t.upload.camRetry}
                </button>
              )}
              {inApp && safariHref && (
                <a className="dhw-cam-safari dhw-cam-safari--static" href={safariHref}>
                  {t.upload.safariHint}
                </a>
              )}
            </div>
          )}
        </div>

        <footer className="dhw-cam-bot">
          <button
            type="button"
            className={`dhw-timer-btn ${timerOn ? 'on' : ''}`}
            aria-pressed={timerOn}
            onClick={() => setTimerOn((v) => !v)}
          >
            <TimerIcon size={14} />
            {t.upload.timer}
          </button>
          <button
            type="button"
            className="dhw-cam-shutter"
            onClick={onShutter}
            disabled={camState !== 'live' || countdown !== null}
            aria-label={t.upload.capture}
          >
            <span className="dhw-cam-shutter-in" />
          </button>
          {/* mobile: no QR button here — the QR panel is a separate desktop screen */}
          <span className="dhw-cam-bot-space" aria-hidden="true" />
        </footer>
      </div>
    );
  }

  const stepCard = (withRetake: boolean) => (
    <section className="dhw-stepcard" aria-live="polite">
      <div className="dhw-stepthumb">
        {captured && <img src={captured} alt="" />}
        {withRetake && (
          <button type="button" className="dhw-retake-link" onClick={retake}>
            {t.upload.retake}
          </button>
        )}
      </div>
      <ul className="dhw-steps">
        {([0, 1, 2] as const).map((i) => {
          const st = stepState(i);
          return (
            <li key={i} className={`dhw-step ${st}`}>
              <span className="dhw-step-ic">{stepIcon(i)}</span>
              <span className="dhw-step-txt">{stepText(i)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );

  // ---------------- /upload (light) : QR (desktop) or step 2/2 form ----------------
  const isForm = deviceMode === 'camera' && Boolean(captured);

  return (
    <div className="dhw dhw-upload">
      <header className="dhw-top">
        <Link href="/" aria-label={t.common.wordmark}>
          <Wordmark className="dhw-word" />
        </Link>
        <div className="dhw-top-right">
          {isForm && <span className="dhw-step-pill">{t.upload.step}</span>}
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>

      {deviceMode === 'pending' && <div className="dhw-main" />}

      {deviceMode === 'qr' && (
        <div className="dhw-main dhw-qr-main">
          <div className="dhw-qr">
            <h2>{t.upload.qrTitle}</h2>
            <p>{t.upload.qrBody}</p>
            <div className="dhw-qrbox">
              {qrUrl ? <img src={qrUrl} alt="QR code" /> : <div style={{ width: 190, height: 190 }} />}
            </div>
            <div className="dhw-qrurl">dearhand.com/upload</div>
            <button type="button" className="dhw-linkbtn" onClick={() => setDeviceMode('camera')}>
              {t.upload.qrUseDevice}
            </button>
          </div>
        </div>
      )}

      {isForm && captured && (
        <div className="dhw-main dhw-form-main">
          {stepCard(true)}

          {verify === 'rejected' && (
            <div className="dhw-reject" role="alert">
              <p>{rejectMessage}</p>
              <button type="button" className="dhw-pill-outline dhw-reject-btn" onClick={retake}>
                {t.upload.retakeAfterReject}
              </button>
            </div>
          )}

          <section className="dhw-formcard">
            <div className="dhw-field">
              <label className="dhw-flabel" htmlFor="dhw-country">
                {t.upload.country}
              </label>
              <div className="dhw-select-wrap">
                <select
                  id="dhw-country"
                  className="dhw-select"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  aria-label={t.upload.country}
                >
                  {countryNames.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <span className="dhw-select-ic" aria-hidden="true">
                  <ChevronDown size={11} />
                </span>
              </div>
            </div>

            <div className="dhw-field">
              <span className="dhw-flabel">{t.upload.gender}</span>
              <div className="dhw-seg" role="group" aria-label={t.upload.gender}>
                <button
                  type="button"
                  className={gender === 'F' ? 'on' : ''}
                  aria-pressed={gender === 'F'}
                  onClick={() => setGender('F')}
                >
                  {t.upload.femaleF}
                </button>
                <button
                  type="button"
                  className={gender === 'M' ? 'on' : ''}
                  aria-pressed={gender === 'M'}
                  onClick={() => setGender('M')}
                >
                  {t.upload.maleM}
                </button>
              </div>
            </div>

            <div className="dhw-field">
              <span className="dhw-flabel">{t.upload.age}</span>
              <div className="dhw-row4" role="group" aria-label={t.upload.age}>
                {AGE_BANDS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`dhw-pill ${ageBand === b ? 'on' : ''}`}
                    aria-pressed={ageBand === b}
                    onClick={() => setAgeBand(b)}
                  >
                    {t.ageBands[b]}
                  </button>
                ))}
              </div>
            </div>

            <div className="dhw-field">
              <span className="dhw-flabel">{t.upload.handWork}</span>
              <div className="dhw-grid10" role="group" aria-label={t.upload.handWork}>
                {HAND_TYPES.map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={`dhw-chip ${handType === h ? 'on' : ''}`}
                    aria-pressed={handType === h}
                    onClick={() => setHandType(h)}
                  >
                    {t.handTypes[h]}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <label className={`dhw-adult ${adultConfirmed ? 'on' : ''}`}>
            <input
              type="checkbox"
              checked={adultConfirmed}
              onChange={(e) => setAdultConfirmed(e.target.checked)}
              aria-label={t.upload.adultLabel}
            />
            <span>{t.upload.adultLabel}</span>
          </label>

          <button
            type="button"
            className="dhw-btn-blue dhw-submit"
            disabled={!eligible || submitting || verify === 'rejected'}
            onClick={() => void submit()}
          >
            {submitting ? t.upload.stepChecking : t.upload.submit}
          </button>
        </div>
      )}
    </div>
  );
}
