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
  /** `TOP 50%` or `3표 더` / `6장 더` */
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

/** Small vector crown (no emoji — canvas fonts do not carry colour emoji). */
function drawCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, color: string) {
  const h = w * 0.74;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy - h / 4);
  ctx.lineTo(cx - w / 6, cy + h / 10);
  ctx.lineTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 6, cy + h / 10);
  ctx.lineTo(cx + w / 2, cy - h / 4);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function CrownIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.2 5.2L4.9 7.4L8 3L11.1 7.4L13.8 5.2L12.7 12.2H3.3L2.2 5.2Z" fill="#F5A524" />
      <rect x="3.3" y="12.6" width="9.4" height="1.6" rx="0.8" fill="#F5A524" />
    </svg>
  );
}

/**
 * B안 result card — 「내 왕관 결과 카드」 (/h/[code], 390×844 one screen).
 *
 *   · photo hero: the visitor's own hand back is the hero (tap → zoom lightbox) with the
 *     `TOP n%` pill from the auto-selected best league.
 *   · crown block: auto-selected best title (e.g. `일본 유저 Pick · 30대 여성 TOP 4%`) +
 *     rank change (`▲7 계단 상승`) + measured tier promotion (`티어 승급 · TOP 20% → TOP 10%`).
 *   · league comparison chips: 전체 · 국가 · 연령×성별 · 누구의 시선 — `전체에선 38%여도,
 *     여기선 상위 4%!` is readable at a glance.
 *   · actions: `왕관 스토리 카드 저장` (1080×1920 canvas PNG, bottom sticker zone empty,
 *     0 four-letter codes) + `전체 랭킹 보기` (/rank).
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
   * 1080×1920 (9:16) crown story card PNG.
   *   · 0–780    hand photo, full bleed (the owner is the hero)
   *   · 780–1240 best title block: eyebrow · league title · huge `TOP n%` · ▲/▼ · tier · season meta
   *   · 1240–1920 sticker zone + bottom safe area — completely empty (no text, no graphics)
   */
  const saveStory = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const sample = [story.eyebrow, story.title, story.top ?? '', story.delta ?? '', story.tier ?? '', story.meta, story.sub, 'DearHand'].join(' ');
      try {
        await Promise.all([
          document.fonts.load('800 132px "Pretendard"', sample),
          document.fonts.load('800 66px "Pretendard"', sample),
          document.fonts.load('700 38px "Pretendard"', sample),
          document.fonts.load('600 26px "Pretendard"', sample),
          document.fonts.ready,
        ]);
      } catch {
        /* draw with fallbacks */
      }

      const W = 1080;
      const H = 1920;
      const PHOTO_H = 780;
      const M = 64;
      const INNER = W - M * 2;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no_ctx');

      const sans = '"Pretendard", "NotoKR", "Apple SD Gothic Neo", "Hiragino Sans", "PingFang TC", sans-serif';
      const INK = '#191F28';
      const MUTE = '#6B7684';
      const FAINT = '#8B95A1';
      const BLUE = '#3182F6';
      const BLUE_DEEP = '#1B64DA';
      const SURFACE = '#F2F4F6';
      const WHITE = '#FFFFFF';
      const GOLD = '#F5A524';

      ctx.fillStyle = WHITE;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      // ---- 0–780: hand photo, full bleed (cover) ----
      ctx.fillStyle = SURFACE;
      ctx.fillRect(0, 0, W, PHOTO_H);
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
        ctx.rect(0, 0, W, PHOTO_H);
        ctx.clip();
        const scale = Math.max(W / img.naturalWidth, PHOTO_H / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, (W - dw) / 2, (PHOTO_H - dh) / 2, dw, dh);
        ctx.restore();
        photoDrawn = true;
      } catch {
        photoDrawn = false;
      }
      if (!photoDrawn) {
        ctx.fillStyle = FAINT;
        ctx.font = `700 40px ${sans}`;
        ctx.textAlign = 'center';
        ctx.fillText('—', W / 2, PHOTO_H / 2);
        ctx.textAlign = 'left';
      }

      // soft gradient at the photo bottom so the white TOP pill stays readable on any photo
      const grad = ctx.createLinearGradient(0, PHOTO_H - 280, 0, PHOTO_H);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.38)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, PHOTO_H - 280, W, 280);

      // TOP pill on the photo (bottom-left)
      if (story.top) {
        const pillH = 104;
        const pillY = PHOTO_H - 54 - pillH;
        ctx.font = `800 56px ${sans}`;
        const tw = ctx.measureText(story.top).width;
        const pillW = 40 + 46 + 18 + tw + 44;
        ctx.fillStyle = WHITE;
        roundRectPath(ctx, M, pillY, pillW, pillH, 30);
        ctx.fill();
        drawCrown(ctx, M + 40 + 23, pillY + pillH / 2, 46, GOLD);
        ctx.fillStyle = BLUE_DEEP;
        ctx.font = `800 56px ${sans}`;
        ctx.fillText(story.top, M + 40 + 46 + 18, pillY + pillH / 2 + 20);
      }

      // ---- 780–1240: best title block (nothing is drawn at/below 1240) ----
      ctx.textAlign = 'left';
      ctx.font = `800 30px ${sans}`;
      ctx.fillStyle = BLUE_DEEP;
      ctx.fillText(story.eyebrow, M, 846);

      // wordmark (right) — Dear + Hand
      ctx.font = `800 42px ${sans}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = INK;
      const handW = ctx.measureText('Hand').width;
      ctx.fillText('Hand', W - M, 850);
      ctx.fillStyle = BLUE;
      ctx.fillText('Dear', W - M - handW, 850);
      ctx.textAlign = 'left';

      // league title — one line, auto-fitted
      const titleSize = fitFont(ctx, story.title, 800, 66, sans, INNER, 34);
      ctx.font = `800 ${titleSize}px ${sans}`;
      ctx.fillStyle = INK;
      ctx.fillText(story.title, M, 936);

      if (story.top) {
        const topSize = fitFont(ctx, story.top, 800, 132, sans, INNER, 72);
        ctx.font = `800 ${topSize}px ${sans}`;
        ctx.fillStyle = BLUE;
        ctx.fillText(story.top, M, 1094);

        // rank change + tier promotion row
        let x = M;
        if (story.delta) {
          const deltaColor = story.deltaTone === 'up' || story.deltaTone === 'new' ? BLUE : story.deltaTone === 'down' ? '#F04452' : MUTE;
          ctx.font = `800 38px ${sans}`;
          ctx.fillStyle = deltaColor;
          ctx.fillText(story.delta, x, 1178);
          x += ctx.measureText(story.delta).width + 22;
        }
        if (story.tier) {
          const fit = fitFont(ctx, story.tier, 700, 28, sans, W - M - x, 20);
          ctx.font = `700 ${fit}px ${sans}`;
          ctx.fillStyle = MUTE;
          ctx.fillText(story.tier, x, 1178);
        }
      } else {
        ctx.font = `600 32px ${sans}`;
        ctx.fillStyle = MUTE;
        ctx.fillText(story.sub, M, 1020);
      }

      // season + owner meta (last line stays above 1240)
      ctx.font = `600 26px ${sans}`;
      ctx.fillStyle = FAINT;
      ctx.fillText(story.meta, M, 1224);

      // 1240–1920: sticker zone and bottom safe area stay pure white.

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
          <CrownIcon size={15} />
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
              {c.highlight && <CrownIcon size={12} />}
              {c.label}
            </span>
            <span className="dhl-chip-v">{c.value}</span>
            <span className="dhl-chip-s">{c.sub}</span>
          </div>
        ))}
      </div>

      <div className="dhl-actions">
        <button type="button" className="dhw-btn-blue dhl-story-btn" onClick={() => void saveStory()} disabled={saving}>
          {saving ? <span className="dhw-step-spin" aria-hidden="true" /> : <DownloadIcon size={18} />}
          <span>{saving ? t.common.loading : t.league.storyCta}</span>
        </button>
        <Link href="/rank" className="dhw-btn-soft dhl-rank-btn">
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
