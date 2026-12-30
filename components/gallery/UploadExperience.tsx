'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import { AGE_BANDS, HAND_TYPES, type AgeBand, type Gender, type HandType, type Locale } from '@/lib/gallery/types';
import { LanguageSwitcher } from './LanguageSwitcher';
import { LockIcon } from './icons';

type Props = {
  locale: Locale;
  t: Dict;
  threshold: number;
  votedCount: number;
  unlocked: boolean;
  initialCountry: string;
  ym: string;
  /** `?ref=` source for a visitor without a session cookie yet (recorded via /api/session) */
  refCode?: string | null;
};

const MAX_SIDE = 720;
const WEBP_QUALITY = 0.78;
const JPEG_FALLBACK_QUALITY = 0.72;

type DeviceMode = 'pending' | 'qr' | 'camera';
type CamState = 'idle' | 'starting' | 'live' | 'captured' | 'denied' | 'error';
type VerifyState = 'idle' | 'verifying' | 'rejected';

const COUNTRY_CODES = [
  'KR', 'JP', 'US', 'GB', 'CA', 'AU', 'SG', 'PH', 'TH', 'VN', 'ID', 'MY', 'IN', 'TW', 'HK', 'CN',
  'ES', 'MX', 'AR', 'CO', 'CL', 'PE', 'FR', 'DE', 'IT', 'PT', 'NL', 'BE', 'CH', 'AT', 'SE', 'NO',
  'DK', 'FI', 'PL', 'CZ', 'RO', 'GR', 'TR', 'IL', 'AE', 'SA', 'EG', 'ZA', 'NG', 'KE', 'BR', 'NZ', 'IE', 'HU',
];

export function UploadExperience({ locale, t, threshold, votedCount, unlocked, initialCountry, ym, refCode = null }: Props) {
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
  const [rejectReasons, setRejectReasons] = useState<string[]>([]);
  const [rejectOverride, setRejectOverride] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);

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

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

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
    return () => stopStream();
  }, [stopStream]);

  // attach the stream once it is live
  useEffect(() => {
    if (camState === 'live' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => undefined);
    }
  }, [camState]);

  // start the camera as soon as we're in camera mode
  useEffect(() => {
    if (deviceMode === 'camera' && camState === 'idle') void startCamera();
  }, [deviceMode, camState, startCamera]);

  // QR code for the "open this page on your phone" panel
  useEffect(() => {
    if (deviceMode !== 'qr') return;
    let alive = true;
    const url = `${window.location.origin}/upload`;
    import('qrcode')
      .then(async (mod) => {
        const QR = (mod as unknown as { default?: { toDataURL: (t: string, o?: object) => Promise<string> }; toDataURL?: (t: string, o?: object) => Promise<string> });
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
    return codes.map((c) => ({ code: c, name: dn?.of(c) ?? c }));
  }, [locale, initialCountry]);

  const capture = () => {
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
    setCaptured(dataUrl);
    setCamState('captured');
  };

  const retake = () => {
    setCaptured(null);
    setRejectReasons([]);
    setRejectOverride(null);
    setVerify('idle');
    setCamState('idle'); // effect restarts the camera
  };

  const canSubmit = Boolean(captured && gender && ageBand && handType && country && adultConfirmed) && verify === 'idle';

  const submit = async () => {
    if (!captured || !gender || !ageBand || !handType || !adultConfirmed || verify !== 'idle') return;
    setVerify('verifying');
    setRejectReasons([]);
    setRejectOverride(null);
    try {
      const res = await fetch('/api/hands/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: captured, country, ageBand, gender, handType, locale, adultConfirmed }),
      });
      const data = (await res.json()) as { pass?: boolean; verifyId?: string; reasons?: string[]; error?: string; message?: string };
      if (!res.ok) {
        // 429 (per-IP daily limit) / 503 (daily circuit breaker) carry a localized, friendly message.
        if (data?.message) {
          setRejectReasons([data.error ?? 'limit']);
          setRejectOverride(data.message);
          setVerify('rejected');
          return;
        }
        throw new Error(data?.error ?? 'verify_failed');
      }
      if (!data.pass) {
        setRejectReasons(data.reasons ?? []);
        setVerify('rejected');
        return;
      }
      const res2 = await fetch('/api/hands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verifyId: data.verifyId }),
      });
      const data2 = (await res2.json()) as { code?: string; deleteToken?: string; error?: string };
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
    } catch {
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

  // ---------------- locked (not enough votes yet) ----------------
  if (!unlocked) {
    const pct = threshold > 0 ? Math.min(100, Math.round((votedCount / threshold) * 100)) : 0;
    return (
      <div className="dhw dhw-upload">
        <header className="dhw-top">
          <Link href="/" className="dhw-word">
            {t.common.wordmark}
          </Link>
          <div className="dhw-top-right">
            <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
          </div>
        </header>
        <div className="dhw-lock">
          <span className="dhw-lockicon">
            <LockIcon />
          </span>
          <h2>{fmt(t.upload.lockedTitle, { n: threshold })}</h2>
          <p>{t.upload.lockedBody}</p>
          <span className="dhw-lockbar" aria-hidden="true">
            <i style={{ width: `${pct}%` }} />
          </span>
          <span className="dhw-lockcount">{fmt(t.upload.lockedProgress, { v: votedCount, n: threshold })}</span>
          <Link href="/" className="dhw-btn-dark" style={{ maxWidth: 260, marginTop: 12 }}>
            {t.upload.lockedCta}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dhw dhw-upload">
      <header className="dhw-top">
        <Link href="/" className="dhw-word">
          {t.common.wordmark}
        </Link>
        <div className="dhw-top-right">
          <span className="dhw-edition">{t.upload.eyebrow}</span>
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>

      {deviceMode === 'pending' && <div style={{ flex: 1 }} />}

      {deviceMode === 'qr' && (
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
      )}

      {deviceMode === 'camera' && (
        <>
          <div className="dhw-cam">
            {captured ? (
              <img className="dhw-preview" src={captured} alt="" />
            ) : (
              <video ref={videoRef} playsInline muted autoPlay />
            )}

            {!captured && camState === 'live' && (
              <>
                <div className="dhw-guide" aria-hidden="true">
                  <svg viewBox="0 0 100 124" preserveAspectRatio="none">
                    <path
                      d="M14 120 V48 Q14 14 50 14 Q86 14 86 48 V98 Q86 120 64 120 Z"
                      fill="none"
                      stroke="rgba(255,253,249,0.85)"
                      strokeWidth="1.4"
                      strokeDasharray="4 4"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </div>
                <div className="dhw-camtop">
                  <span className="dhw-campill">{t.upload.galleryBlocked}</span>
                  <span className="dhw-campill">{t.upload.threeCheck}</span>
                </div>
                <p className="dhw-camhint">{t.upload.guide}</p>
                <button type="button" className="dhw-shutter" onClick={capture} aria-label={t.upload.capture}>
                  <span className="dhw-shutter-in" />
                </button>
              </>
            )}

            {captured && (
              <>
                <div className="dhw-camtop">
                  <span className="dhw-campill">{t.upload.threeCheck}</span>
                </div>
                <button type="button" className="dhw-camretake" onClick={retake}>
                  {t.upload.retake}
                </button>
              </>
            )}

            {!captured && camState !== 'live' && (
              <div className="dhw-camstate">
                <span>
                  {camState === 'starting' || camState === 'idle'
                    ? t.common.loading
                    : camState === 'denied'
                      ? t.upload.camDenied
                      : t.upload.camError}
                </span>
                {(camState === 'denied' || camState === 'error') && (
                  <button type="button" onClick={() => void startCamera()}>
                    {t.upload.camRetry}
                  </button>
                )}
              </div>
            )}
          </div>

          <section className="dhw-sec">
            <p className="dhw-seclabel">{t.upload.gender}</p>
            <div className="dhw-row">
              <button type="button" className={`dhw-chip ${gender === 'F' ? 'on' : ''}`} aria-pressed={gender === 'F'} onClick={() => setGender('F')}>
                {t.upload.female}
              </button>
              <button type="button" className={`dhw-chip ${gender === 'M' ? 'on' : ''}`} aria-pressed={gender === 'M'} onClick={() => setGender('M')}>
                {t.upload.male}
              </button>
            </div>
          </section>

          <section className="dhw-sec">
            <p className="dhw-seclabel">{t.upload.age}</p>
            <div className="dhw-row">
              {AGE_BANDS.map((b) => (
                <button key={b} type="button" className={`dhw-chip ${ageBand === b ? 'on' : ''}`} aria-pressed={ageBand === b} onClick={() => setAgeBand(b)}>
                  {t.ageBands[b]}
                </button>
              ))}
            </div>
          </section>

          <section className="dhw-sec">
            <p className="dhw-seclabel">{t.upload.country}</p>
            <select className="dhw-country" value={country} onChange={(e) => setCountry(e.target.value)} aria-label={t.upload.country}>
              {countryNames.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </section>

          <section className="dhw-sec">
            <p className="dhw-seclabel">{t.upload.handWork}</p>
            <div className="dhw-grid10">
              {HAND_TYPES.map((h) => (
                <button key={h} type="button" className={`dhw-chip ${handType === h ? 'on' : ''}`} aria-pressed={handType === h} onClick={() => setHandType(h)}>
                  {t.handTypes[h]}
                </button>
              ))}
            </div>
          </section>

          <p className="dhw-autosaved">{fmt(t.upload.autoSaved, { ym })}</p>

          <label className={`dhw-adult ${adultConfirmed ? 'on' : ''}`}>
            <input
              type="checkbox"
              checked={adultConfirmed}
              onChange={(e) => setAdultConfirmed(e.target.checked)}
              aria-label={t.upload.adultLabel}
            />
            <span>{t.upload.adultLabel}</span>
          </label>

          {verify === 'rejected' && (
            <div className="dhw-reject" role="alert">
              <p>{rejectMessage}</p>
              <button type="button" className="dhw-btn-ghost" onClick={retake}>
                {t.upload.retakeAfterReject}
              </button>
            </div>
          )}

          {!canSubmit && verify === 'idle' && (
            <p className="dhw-fillhint">
              {captured && gender && ageBand && handType && country && !adultConfirmed ? t.upload.adultHint : t.upload.fillHint}
            </p>
          )}

          <button type="button" className="dhw-btn-dark" disabled={!canSubmit} onClick={() => void submit()}>
            {t.upload.submit}
          </button>
          <p className="dhw-autosaved">{t.upload.noteHint}</p>
        </>
      )}

      {verify === 'verifying' && (
        <div className="dhw-verify" role="status" aria-live="polite">
          <span className="dhw-spinner" />
          <h3>{t.upload.verifying}</h3>
          <ul className="dhw-vsteps">
            {t.upload.verifySteps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
