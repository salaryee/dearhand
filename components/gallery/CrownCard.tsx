'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';
import { CloseIcon, DownloadIcon } from './icons';

export type CrownChip = {
  key: string;
  /** short league label — `전체` · `한국` · `30대 여성` · `일본 유저 Pick` */
  label: string;
  /** `38%` when ranked, `3표 더` / `6장 더` while pending */
  value: string;
  /** `3표 더` / `6장 더` while pending, `12표` when ranked */
  sub: string;
  state: 'ranked' | 'collecting' | 'locked';
  /** this chip is the auto-selected best title league */
  highlight: boolean;
};

export type CrownStory = {
  eyebrow: string;
  /** full league label — `일본 유저 Pick · 30대 여성` (or the collecting title) */
  title: string;
  /** `TOP 4%` — null while nothing is ranked yet */
  top: string | null;
  /** `▲7 계단 상승` / `신규 진입` — null while nothing is ranked yet */
  delta: string | null;
  deltaTone: 'up' | 'down' | 'flat' | 'new';
  tier: string | null;
  /** `2027.01 시즌 1 · 대한민국 · 여성 · 30대` */
  meta: string;
  /** fallback line under the title when `top` is null (`5표 더 모이면 첫 순위가 잡혀요`) */
  sub: string;
};

type Props = {
  t: Dict;
  locale: Locale;
  code: string;
  imageUrl: string;
  alt: string;
  /** best title league label (e.g. `일본 유저 Pick · 30대 여성`) — null while nothing is ranked */
  crownTitle: string | null;
  /** `TOP 4%` */
  topText: string | null;
  /** `▲7 계단 상승` */
  delta: string | null;
  deltaTone: 'up' | 'down' | 'flat' | 'new';
  /** `티어 승급 · TOP 20% → TOP 10%` */
  tier: string | null;
  /** `전체에선 38%여도, 여기선 상위 4%!` */
  comparison: string | null;
  /** `대한민국 · 여성 · 30대 · 2027.01` */
  metaLine: string;
  chips: CrownChip[];
  story: CrownStory;
  /** shown instead of the crown when no league is ranked yet */
  emptyTitle: string;
  emptySub: string;
};

/** 1.5px line crown — shared family with the home ticket. */
function CrownLine({ size = 14 }: { size?: number }) {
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

/** `TOP 4%` → { label: 'TOP', value: '4%' } */
function splitTop(text: string): { label: string; value: string } {
  const m = text.trim().match(/^(TOP)\s*(.+)$/i);
  return m ? { label: m[1].toUpperCase(), value: m[2] } : { label: '', value: text.trim() };
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  size: number,
  family: string,
  maxWidth: number,
  minSize: number,
): number {
  let s = size;
  while (s > minSize) {
    ctx.font = `${weight} ${s}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    s -= 2;
  }
  return s;
}

/** Manual tracking (canvas `letterSpacing` is not available everywhere). Returns the drawn width. */
function drawTracked(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, tracking: number): number {
  let cx = x;
  for (const ch of Array.from(text)) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + tracking;
  }
  return Math.max(0, cx - tracking - x);
}

function trackedWidth(ctx: CanvasRenderingContext2D, text: string, tracking: number): number {
  let w = 0;
  for (const ch of Array.from(text)) w += ctx.measureText(ch).width + tracking;
  return Math.max(0, w - tracking);
}

/**
 * B안 v2 result card — 「내 왕관 결과 카드」 (/h/[code], 390×844 one screen).
 *
 *   · photo hero: the visitor's own hand back is the hero (tap → zoom lightbox) with a glass
 *     champagne `TOP n%` seal on the photo.
 *   · editorial crown block (ivory card, hairline border): best title + large Instrument Serif
 *     `TOP n%` + rank change pill + measured tier promotion line.
 *   · magazine stat sheet: 2×2 hairline grid (전체 · 국가 · 연령×성별 · 누구의 시선) — no boxes.
 *   · actions: ink CTA `왕관 스토리 카드 저장` (1080×1920 canvas poster, deep editorial gradient
 *     with an untouched lower sticker zone) + quiet `전체 랭킹 보기` → /rank.
 *   · everything below (boost card, removal footer) stays removed; the DELETE API is untouched.
 */
export function CrownCard({
  t,
  code,
  imageUrl,
  alt,
  crownTitle,
  topText,
  delta,
  deltaTone,
  tier,
  comparison,
  metaLine,
  chips,
  story,
  emptyTitle,
  emptySub,
}: Props) {
  const [zoom, setZoom] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!zoom && !preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoom(false);
        setPreview(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoom, preview]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  /**
   * 1080×1920 (9:16) editorial story poster PNG.
   *   · 0–~950   full-bleed hand photo, melting into deep espresso (#0F0D0B) through a warm scrim
   *   · 848–1230 best title block over the dark: eyebrow · league title · `TOP` + huge Instrument
   *              Serif numeral · ▲/▼ + tier · season meta
   *   · 1240–1920 sticker zone: no text or graphics — a finished espresso → warm bronze gradient
   *              with a soft champagne glow (deep, complete, ready for Instagram stickers)
   */
  const saveStory = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const sample = [story.eyebrow, story.title, story.top ?? '', story.delta ?? '', story.tier ?? '', story.meta, story.sub, 'DearHand'].join(' ');
      try {
        await Promise.all([
          document.fonts.load('800 56px "Pretendard"', sample),
          document.fonts.load('700 28px "Pretendard"', sample),
          document.fonts.load('600 28px "Pretendard"', sample),
          document.fonts.load('500 24px "Pretendard"', sample),
          document.fonts.load('400 140px "Instrument Serif"', 'TOP 0123456789%'),
          document.fonts.ready,
        ]);
      } catch {
        /* draw with fallbacks */
      }

      const W = 1080;
      const H = 1920;
      const M = 72;
      const INNER = W - M * 2;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no_ctx');

      const sans = '"Pretendard", "NotoKR", "Apple SD Gothic Neo", "Hiragino Sans", "PingFang TC", sans-serif';
      const serif = '"Instrument Serif", "Times New Roman", Georgia, serif';
      const IVORY = '#F6F1E7';
      const CHAMPAGNE = '#E9CF9C';
      const GOLD = '#C9A464';
      const GOLD_SOFT = '#D8B878';
      const MUTED = 'rgba(246,241,231,0.64)';
      const FAINT = 'rgba(246,241,231,0.42)';
      const DOWN = '#DE9A88';
      const STAGE_TOP = 980; // photo melt completes here — everything below is deep espresso

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      // ---- canvas base: deep espresso vertical gradient ----
      const base = ctx.createLinearGradient(0, 0, 0, H);
      base.addColorStop(0, '#17130F');
      base.addColorStop(0.52, '#12100C');
      base.addColorStop(1, '#0D0B09');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, W, H);

      // ---- 0..STAGE_TOP: hand photo, full bleed (cover) ----
      let photoDrawn = false;
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = imageUrl;
        if (img.decode) await img.decode();
        else
          await new Promise<void>((res, rej) => {
            img.onload = () => res();
            img.onerror = () => rej(new Error('img'));
          });
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, STAGE_TOP);
        ctx.clip();
        const scale = Math.max(W / img.naturalWidth, STAGE_TOP / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, (W - dw) / 2, (STAGE_TOP - dh) / 2 - 60, dw, dh);
        ctx.restore();
        photoDrawn = true;
      } catch {
        photoDrawn = false;
      }
      if (!photoDrawn) {
        ctx.fillStyle = '#26201A';
        ctx.fillRect(0, 0, W, STAGE_TOP);
      }

      // top scrim so the wordmark reads on any photo
      const topScrim = ctx.createLinearGradient(0, 0, 0, 240);
      topScrim.addColorStop(0, 'rgba(13,11,9,0.5)');
      topScrim.addColorStop(1, 'rgba(13,11,9,0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, W, 240);

      // photo melts into espresso — text block below sits on solid dark
      const melt = ctx.createLinearGradient(0, 620, 0, 950);
      melt.addColorStop(0, 'rgba(15,13,10,0)');
      melt.addColorStop(0.55, 'rgba(15,13,10,0.86)');
      melt.addColorStop(0.82, 'rgba(15,13,10,0.985)');
      melt.addColorStop(1, 'rgba(15,13,10,1)');
      ctx.fillStyle = melt;
      ctx.fillRect(0, 620, W, 360);

      // ---- sticker zone depth: warm espresso gradient + soft champagne glow (no text) ----
      const stage = ctx.createLinearGradient(0, 1240, 0, H);
      stage.addColorStop(0, 'rgba(15,13,10,0)');
      stage.addColorStop(0.42, 'rgba(32,25,17,0.72)');
      stage.addColorStop(0.78, 'rgba(26,20,14,0.82)');
      stage.addColorStop(1, 'rgba(13,11,9,0.95)');
      ctx.fillStyle = stage;
      ctx.fillRect(0, 1240, W, H - 1240);

      const glow = ctx.createRadialGradient(540, 1600, 0, 540, 1600, 640);
      glow.addColorStop(0, 'rgba(201,164,100,0.16)');
      glow.addColorStop(0.55, 'rgba(201,164,100,0.05)');
      glow.addColorStop(1, 'rgba(201,164,100,0)');
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 1240, W, H - 1240);
      ctx.clip();
      ctx.fillStyle = glow;
      ctx.fillRect(0, 1240, W, H - 1240);
      ctx.restore();

      // ---- wordmark on the photo (top-left) ----
      ctx.font = `800 34px ${sans}`;
      ctx.fillStyle = IVORY;
      const dearW = trackedWidth(ctx, 'Dear', -1.2);
      drawTracked(ctx, 'Dear', M, 104, -1.2);
      ctx.fillStyle = GOLD;
      drawTracked(ctx, 'Hand', M + dearW, 104, -1.2);

      // tiny crown line at top-right
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      const cxr = W - M - 22;
      ctx.beginPath();
      ctx.moveTo(cxr - 20, 96);
      ctx.lineTo(cxr - 12, 103);
      ctx.lineTo(cxr, 88);
      ctx.lineTo(cxr + 12, 103);
      ctx.lineTo(cxr + 20, 96);
      ctx.lineTo(cxr + 17, 112);
      ctx.lineTo(cxr - 17, 112);
      ctx.closePath();
      ctx.stroke();

      // ---- text block 848..1230 (nothing is drawn below 1240) ----
      // eyebrow: gold hairline + micro label (tracked)
      ctx.fillStyle = GOLD;
      ctx.fillRect(M, 838, 42, 2);
      ctx.font = `600 27px ${sans}`;
      ctx.fillStyle = GOLD;
      drawTracked(ctx, story.eyebrow, M + 58, 850, 1.6);

      // league title — one line, auto-fitted to 936px
      const titleSize = fitFont(ctx, story.title, 800, 56, sans, INNER, 32);
      ctx.font = `800 ${titleSize}px ${sans}`;
      ctx.fillStyle = IVORY;
      ctx.fillText(story.title, M, 922);

      if (story.top) {
        const parts = splitTop(story.top);
        const NUM_BASELINE = 1108;
        // opt offset: serif numeral nudged 4px right so its stem aligns with the title edge
        if (parts.label) {
          ctx.font = `700 27px ${sans}`;
          ctx.fillStyle = GOLD_SOFT;
          drawTracked(ctx, parts.label, M, 980, 5);
        }
        const lead = parts.label ? 4 : 0;
        const numSize = fitFont(ctx, parts.value, 400, 144, serif, INNER - lead, 84);
        ctx.font = `400 ${numSize}px ${serif}`;
        ctx.fillStyle = CHAMPAGNE;
        ctx.fillText(parts.value, M + lead, NUM_BASELINE);

        // rank change + tier promotion row
        let x = M;
        if (story.delta) {
          const deltaColor = story.deltaTone === 'up' || story.deltaTone === 'new' ? GOLD_SOFT : story.deltaTone === 'down' ? DOWN : MUTED;
          ctx.font = `700 29px ${sans}`;
          ctx.fillStyle = deltaColor;
          ctx.fillText(story.delta, x, 1168);
          x += ctx.measureText(story.delta).width + 22;
        }
        if (story.tier) {
          const fit = fitFont(ctx, story.tier, 500, 24, sans, W - M - x, 18);
          ctx.font = `500 ${fit}px ${sans}`;
          ctx.fillStyle = MUTED;
          ctx.fillText(story.tier, x, 1168);
        }
      } else {
        ctx.font = `500 30px ${sans}`;
        ctx.fillStyle = MUTED;
        ctx.fillText(story.sub, M, 1024);
      }

      // season + owner meta (dim — last baseline stays above 1240)
      const metaSize = fitFont(ctx, story.meta, 500, 23, sans, INNER, 17);
      ctx.font = `500 ${metaSize}px ${sans}`;
      ctx.fillStyle = FAINT;
      ctx.fillText(story.meta, M, 1216);

      // 1240–1920: sticker zone — gradient only, no text or graphics.

      const dataUrl = canvas.toDataURL('image/png');
      setPreview(dataUrl);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dearhand-crown-${code}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      }, 'image/png');
    } catch {
      showToast(t.common.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button type="button" className="dhl-hero" onClick={() => setZoom(true)} aria-label={t.league.tapZoom}>
        <img src={imageUrl} alt={alt} draggable={false} />
        <span className="dhl-hero-tag">{t.league.myHand}</span>
        {topText && <span className="dhl-hero-top">{topText}</span>}
      </button>
      <p className="dhl-meta">{metaLine}</p>

      <section className={`dhl-crown${topText ? '' : ' dhl-crown--empty'}`} aria-label={t.league.bestTitle}>
        <div className="dhl-crown-eyebrow">
          <CrownLine size={14} />
          {t.league.bestTitle}
        </div>
        {topText && crownTitle ? (
          <>
            <div className="dhl-crown-title">{crownTitle}</div>
            <div className="dhl-crown-row">
              <span className="dhl-crown-top">{topText}</span>
              {delta && <span className={`dhl-delta dhl-delta--${deltaTone}`}>{delta}</span>}
            </div>
            {tier && <div className="dhl-tier">{tier}</div>}
          </>
        ) : (
          <>
            <div className="dhl-crown-title dhl-crown-title--empty">{emptyTitle}</div>
            <p className="dhl-crown-sub">{emptySub}</p>
          </>
        )}
      </section>

      {comparison && <p className="dhl-compare-line">{comparison}</p>}

      <div className="dhl-chips">
        {chips.map((c) => (
          <div
            key={c.key}
            className={`dhl-chip${c.highlight ? ' on' : ''}${c.state !== 'ranked' ? ' pending' : ''}`}
            data-state={c.state}
          >
            <span className="dhl-chip-l">
              {c.highlight && <CrownLine size={12} />}
              {c.label}
            </span>
            <span className="dhl-chip-v">{c.value}</span>
            <span className="dhl-chip-s">{c.sub}</span>
          </div>
        ))}
      </div>

      <div className="dhl-actions">
        <button type="button" className="dhl-story-btn" onClick={() => void saveStory()} disabled={saving}>
          {saving ? <span className="dhw-step-spin" aria-hidden="true" /> : <DownloadIcon size={18} />}
          <span>{saving ? t.common.loading : t.league.storyCta}</span>
        </button>
        <Link href="/rank" className="dhl-rank-btn">
          {t.league.rankCta}
        </Link>
      </div>

      {/* photo zoom lightbox */}
      {zoom && (
        <div className="dhl-lightbox" role="dialog" aria-modal="true" aria-label={t.league.myHand} onClick={() => setZoom(false)}>
          <img src={imageUrl} alt={alt} />
          <button type="button" className="dhl-lightbox-x" aria-label={t.common.close} onClick={() => setZoom(false)}>
            <CloseIcon size={18} />
          </button>
        </div>
      )}

      {/* crown story card preview after canvas export */}
      {preview && (
        <div className="dhw-mask" role="dialog" aria-modal="true" aria-label={t.league.storySaved} onClick={() => setPreview(null)}>
          <div className="dhw-sheet dhl-storysheet" onClick={(e) => e.stopPropagation()}>
            <div className="dhl-storysheet-head">
              <h3>{t.league.storySaved}</h3>
              <button type="button" className="dhl-storysheet-x" aria-label={t.common.close} onClick={() => setPreview(null)}>
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="dhl-storysheet-box">
              <img src={preview} alt={t.league.storySaved} />
            </div>
            <p className="dhl-storysheet-hint">{t.league.storyHint}</p>
            <div className="dhw-sheet-actions">
              <a className="dhw-btn-blue" href={preview} download={`dearhand-crown-${code}.png`}>
                {t.league.storyDownload}
              </a>
              <button type="button" className="dhw-pill-outline" onClick={() => setPreview(null)}>
                {t.common.close}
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
    </>
  );
}
