'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';
import { CloseIcon, DownloadIcon } from './icons';
import { Sparkline } from './Sparkline';

export type CrownChip = {
  key: string;
  /** short league label — `전체` · `한국` · `30대 여성` · `일본 유저 Pick` */
  label: string;
  /** `34%` when ranked, `3표 더` / `6장 더` while pending */
  value: string;
  /** `53표` when ranked, `12표` while pending */
  sub: string;
  state: 'ranked' | 'collecting' | 'locked';
  /** this cell is the auto-selected best-title league */
  highlight: boolean;
};

export type CrownStory = {
  eyebrow: string;
  /** full league label — `일본 유저 Pick · 30대 여성` (or the collecting title) */
  title: string;
  /** `TOP 4%` — null while nothing is ranked yet */
  top: string | null;
  /** `▲7계단 상승` (compact badge copy) — null while nothing is ranked yet */
  delta: string | null;
  deltaTone: 'up' | 'down' | 'flat' | 'new';
  /** `티어 TOP 50% → TOP 10%` */
  tier: string | null;
  /** fallback line under the title when `top` is null (`5표 더 모이면 첫 순위가 잡혀요`) */
  sub: string;
  /** real-vote trend (cumulative share %) — null while the hand has under 5 votes */
  points: number[] | null;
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
  /** `어제보다 ▲7계단 상승` */
  delta: string | null;
  deltaTone: 'up' | 'down' | 'flat' | 'new';
  /** `티어 TOP 50% → TOP 10%` */
  tier: string | null;
  /** `전체에선 34%여도, 여기선 상위 4%!` */
  comparison: string | null;
  /** `대한민국 · 여성 · 30대` */
  metaLine: string;
  chips: CrownChip[];
  /** real-vote trend of this hand — null while under 5 votes */
  trend: { points: number[]; votes: number } | null;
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

/** Smooth Catmull-Rom → bezier path in canvas coordinates (control points clamped in the box). */
function traceSmooth(ctx: CanvasRenderingContext2D, xs: number[], ys: number[], top: number, bottom: number) {
  const n = xs.length;
  const clamp = (v: number) => Math.max(top, Math.min(bottom, v));
  if (n === 0) return;
  ctx.moveTo(xs[0], ys[0]);
  if (n === 1) return;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = i > 0 ? i - 1 : i;
    const p3 = i + 2 < n ? i + 2 : i + 1;
    const c1x = xs[i] + (xs[i + 1] - xs[p0]) / 6;
    const c1y = clamp(ys[i] + (ys[i + 1] - ys[p0]) / 6);
    const c2x = xs[i + 1] - (xs[p3] - xs[i]) / 6;
    const c2y = clamp(ys[i + 1] - (ys[p3] - ys[i]) / 6);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, xs[i + 1], ys[i + 1]);
  }
}

/**
 * Result card (`/h/[code]`, 390×844 one screen) — Toss-style detail card.
 *
 *   · mini header: back + DearHand
 *   · 64×64 rounded-square hand thumb (tap → zoom lightbox) beside the best title
 *     (`일본 유저 Pick · 30대 여성`) and owner meta (`대한민국 · 여성 · 30대`)
 *   · hero: large `TOP 4%` (36/700, tabular) + `어제보다 ▲7계단 상승` in rise red +
 *     `티어 TOP 50% → TOP 10%`
 *   · surface chart block: smooth red line + soft fill drawn from real votes, honest notice
 *     until 5 votes, plus `전체에선 34%여도, 여기선 상위 4%!`
 *   · 2×2 surface stat cells (전체 · 국가 · 연령×성별 · 누구의 시선) — best cell in red tint
 *   · actions: blue `순위 카드 저장하기` (1080×1920 dark story card) + soft `전체 랭킹 보기`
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
  trend,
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
   * 1080×1920 (9:16) story card — dark Toss-style share card.
   *   · 0–760    full-bleed hand photo melting into #101216
   *   · 800–1220 eyebrow · league title · huge white `TOP n%` + red `▲n계단 상승` badge ·
   *              tier line · smooth red trend line (real votes only)
   *   · 1240–1920 sticker zone: dark gradient only — no text or graphics
   */
  const saveStory = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const sample = [story.eyebrow, story.title, story.top ?? '', story.delta ?? '', story.tier ?? '', story.sub, 'DearHand'].join(' ');
      try {
        await Promise.all([
          document.fonts.load('700 138px "Pretendard"', sample),
          document.fonts.load('800 54px "Pretendard"', sample),
          document.fonts.load('700 30px "Pretendard"', sample),
          document.fonts.load('600 26px "Pretendard"', sample),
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
      const BG = '#101216';
      const WHITE = '#FFFFFF';
      const SUB = '#8B95A1';
      const RED = '#F04452';
      const BLUE = '#3182F6';
      const PHOTO_H = 760;

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      // ---- base: dark canvas (#171A21 top → #101216 → #0B0D12 bottom) ----
      const base = ctx.createLinearGradient(0, 0, 0, H);
      base.addColorStop(0, '#171A21');
      base.addColorStop(0.4, BG);
      base.addColorStop(1, '#0B0D12');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, W, H);

      // ---- 0..PHOTO_H: hand photo, full bleed (cover) ----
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
        ctx.drawImage(img, (W - dw) / 2, (PHOTO_H - dh) / 2 - 40, dw, dh);
        ctx.restore();
        photoDrawn = true;
      } catch {
        photoDrawn = false;
      }
      if (!photoDrawn) {
        ctx.fillStyle = '#1B2029';
        ctx.fillRect(0, 0, W, PHOTO_H);
      }

      // top scrim so the wordmark reads on any photo
      const topScrim = ctx.createLinearGradient(0, 0, 0, 220);
      topScrim.addColorStop(0, 'rgba(16,18,22,0.55)');
      topScrim.addColorStop(1, 'rgba(16,18,22,0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, W, 220);

      // photo melts into the dark canvas
      const melt = ctx.createLinearGradient(0, 430, 0, PHOTO_H);
      melt.addColorStop(0, 'rgba(16,18,22,0)');
      melt.addColorStop(0.55, 'rgba(16,18,22,0.86)');
      melt.addColorStop(0.82, 'rgba(16,18,22,0.98)');
      melt.addColorStop(1, 'rgba(16,18,22,1)');
      ctx.fillStyle = melt;
      ctx.fillRect(0, 430, W, PHOTO_H - 430);
      ctx.fillStyle = BG;
      ctx.fillRect(0, PHOTO_H, W, 6);

      // ---- sticker zone (y ≥ 1240): dark gradient depth only, no text or graphics ----
      const stage = ctx.createLinearGradient(0, 1240, 0, H);
      stage.addColorStop(0, 'rgba(23,26,33,0)');
      stage.addColorStop(0.45, 'rgba(23,26,33,0.6)');
      stage.addColorStop(1, 'rgba(8,10,13,0.9)');
      ctx.fillStyle = stage;
      ctx.fillRect(0, 1240, W, H - 1240);
      const glow = ctx.createRadialGradient(540, 1630, 0, 540, 1630, 560);
      glow.addColorStop(0, 'rgba(240,68,82,0.06)');
      glow.addColorStop(1, 'rgba(240,68,82,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 1240, W, H - 1240);

      // ---- wordmark (top-left on the photo) ----
      ctx.font = `800 36px ${sans}`;
      ctx.fillStyle = WHITE;
      const dearW = trackedWidth(ctx, 'Dear', -1.2);
      drawTracked(ctx, 'Dear', M, 102, -1.2);
      ctx.fillStyle = BLUE;
      drawTracked(ctx, 'Hand', M + dearW, 102, -1.2);

      // ---- text block 800..1220 ----
      // eyebrow: small red dot + micro label
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(M + 6, 820, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `600 26px ${sans}`;
      ctx.fillStyle = SUB;
      ctx.fillText(story.eyebrow, M + 24, 830);

      // league title — one line, auto-fitted to the inner width
      const titleSize = fitFont(ctx, story.title, 800, 54, sans, INNER, 32);
      ctx.font = `800 ${titleSize}px ${sans}`;
      ctx.fillStyle = WHITE;
      ctx.fillText(story.title, M, 892);

      if (story.top) {
        // huge white percentile — weight 700 so tabular digits stay even
        ctx.font = `700 138px ${sans}`;
        const numW0 = ctx.measureText(story.top).width;
        const numSize = numW0 > INNER ? fitFont(ctx, story.top, 700, 138, sans, INNER, 84) : 138;
        ctx.font = `700 ${numSize}px ${sans}`;
        const numW = ctx.measureText(story.top).width;
        const NUM_BASE = 1030;
        ctx.fillStyle = WHITE;
        ctx.fillText(story.top, M, NUM_BASE);

        // red badge to the right of the number (`▲7계단 상승`)
        if (story.delta) {
          let badgeSize = 30;
          ctx.font = `700 ${badgeSize}px ${sans}`;
          let badgeText = story.delta;
          let badgeW = trackedWidth(ctx, badgeText, 0.2) + 44;
          const avail = W - M - (M + numW + 22);
          while (badgeW > avail && badgeSize > 20) {
            badgeSize -= 2;
            ctx.font = `700 ${badgeSize}px ${sans}`;
            badgeW = trackedWidth(ctx, badgeText, 0.2) + 44;
          }
          const bh = 58;
          const bx = M + numW + 22;
          const by = NUM_BASE - numSize * 0.37 - bh / 2;
          ctx.fillStyle = RED;
          roundRectPath(ctx, bx, by, badgeW, bh, 16);
          ctx.fill();
          ctx.fillStyle = WHITE;
          drawTracked(ctx, badgeText, bx + 22, by + bh / 2 + badgeSize * 0.36, 0.2);
        }

        // tier line (`티어 TOP 50% → TOP 10%`)
        if (story.tier) {
          const tierSize = fitFont(ctx, story.tier, 600, 26, sans, INNER, 18);
          ctx.font = `600 ${tierSize}px ${sans}`;
          ctx.fillStyle = SUB;
          ctx.fillText(story.tier, M, 1088);
        }

        // mini trend line — real votes only (cumulative share %), smooth red curve + soft fill
        if (story.points && story.points.length >= 2) {
          const pts = story.points;
          const top = 1100;
          const bottom = 1216;
          const padY = 12;
          const n = pts.length;
          const min = Math.min(...pts);
          const max = Math.max(...pts);
          const span = max - min;
          const lo = span < 8 ? min - (8 - span) / 2 : min;
          const hi = span < 8 ? max + (8 - span) / 2 : max;
          const xs = pts.map((_, i) => M + (i * INNER) / (n - 1));
          const ys = pts.map((v) => {
            const f = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
            return bottom - padY - f * (bottom - top - padY * 2);
          });

          ctx.beginPath();
          traceSmooth(ctx, xs, ys, top, bottom);
          ctx.lineTo(xs[n - 1], bottom);
          ctx.lineTo(xs[0], bottom);
          ctx.closePath();
          const areaFill = ctx.createLinearGradient(0, top, 0, bottom);
          areaFill.addColorStop(0, 'rgba(240,68,82,0.26)');
          areaFill.addColorStop(1, 'rgba(240,68,82,0)');
          ctx.fillStyle = areaFill;
          ctx.fill();

          ctx.beginPath();
          traceSmooth(ctx, xs, ys, top, bottom);
          ctx.strokeStyle = RED;
          ctx.lineWidth = 5;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.stroke();

          const lx = xs[n - 1];
          const ly = ys[n - 1];
          ctx.beginPath();
          ctx.arc(lx, ly, 8, 0, Math.PI * 2);
          ctx.fillStyle = WHITE;
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = RED;
          ctx.stroke();
        }
      } else {
        // nothing ranked yet — honest fallback copy, no chart
        const subSize = fitFont(ctx, story.sub, 600, 30, sans, INNER, 20);
        ctx.font = `600 ${subSize}px ${sans}`;
        ctx.fillStyle = SUB;
        ctx.fillText(story.sub, M, 980);
      }

      // 1240–1920: sticker zone — gradient only, no text or graphics.

      const dataUrl = canvas.toDataURL('image/png');
      setPreview(dataUrl);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dearhand-card-${code}.png`;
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

  const ranked = Boolean(topText && crownTitle);

  return (
    <>
      <section className="dhg-res-head">
        <button type="button" className="dhg-res-thumb" onClick={() => setZoom(true)} aria-label={t.league.tapZoom}>
          <img src={imageUrl} alt={alt} draggable={false} />
        </button>
        <div className="dhg-res-title">
          <h1 className="dhg-res-name">{ranked ? crownTitle : emptyTitle}</h1>
          {ranked ? <p className="dhg-res-meta dhg-num">{metaLine}</p> : <p className="dhg-res-meta dhg-num">{emptySub}</p>}
        </div>
      </section>

      {ranked ? (
        <>
          <section className="dhg-res-hero" aria-label={t.league.bestTitle}>
            <div className="dhg-res-top dhg-num">{topText}</div>
            <div className="dhg-res-moves">
              {delta && <span className={`dhg-res-delta dhg-res-delta--${deltaTone} dhg-num`}>{delta}</span>}
              {tier && <span className="dhg-res-tier dhg-num">{tier}</span>}
            </div>
          </section>

          <section className="dhg-trend" aria-label={t.league.chartTitle}>
            <div className="dhg-trend-head">
              <span className="dhg-trend-title">{t.league.chartTitle}</span>
              {trend && <span className="dhg-trend-cap dhg-num">{fmt(t.league.votesUnit, { n: trend.votes })}</span>}
            </div>
            {trend && trend.points.length >= 2 ? (
              <Sparkline
                className="dhg-trend-chart"
                id="dhg-res-spark"
                points={trend.points}
                width={322}
                height={58}
                padY={8}
              />
            ) : (
              <p className="dhg-trend-note">{t.league.chartNotice}</p>
            )}
            {comparison && <p className="dhg-compare dhg-num">{comparison}</p>}
          </section>
        </>
      ) : (
        <section className="dhg-trend" aria-label={t.league.chartTitle}>
          <p className="dhg-trend-note">{t.league.chartNotice}</p>
        </section>
      )}

      <section className="dhg-stats" aria-label={t.league.bestTitle}>
        {chips.map((c) => (
          <div key={c.key} className={`dhg-stat${c.highlight ? ' on' : ''}`} data-state={c.state}>
            <span className="dhg-stat-l dhg-num">{c.label}</span>
            <span className="dhg-stat-v dhg-num">{c.value}</span>
            <span className="dhg-stat-s dhg-num">{c.sub}</span>
          </div>
        ))}
      </section>

      <div className="dhg-res-actions">
        <button type="button" className="dhw-btn-blue" onClick={() => void saveStory()} disabled={saving}>
          {saving ? <span className="dhw-step-spin" aria-hidden="true" /> : <DownloadIcon size={18} />}
          <span>{saving ? t.common.loading : t.league.storyCta}</span>
        </button>
        <Link href="/rank" className="dhw-btn-soft">
          {t.league.rankCta}
        </Link>
      </div>

      {/* photo zoom lightbox */}
      {zoom && (
        <div className="dhg-lightbox" role="dialog" aria-modal="true" aria-label={t.league.myHand} onClick={() => setZoom(false)}>
          <img src={imageUrl} alt={alt} />
          <button type="button" className="dhg-lightbox-x" aria-label={t.common.close} onClick={() => setZoom(false)}>
            <CloseIcon size={18} />
          </button>
        </div>
      )}

      {/* story card preview after canvas export */}
      {preview && (
        <div className="dhw-mask" role="dialog" aria-modal="true" aria-label={t.league.storySaved} onClick={() => setPreview(null)}>
          <div className="dhw-sheet dhg-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="dhg-sheet-head">
              <h3>{t.league.storySaved}</h3>
              <button type="button" className="dhg-sheet-x" aria-label={t.common.close} onClick={() => setPreview(null)}>
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="dhg-sheet-box">
              <img src={preview} alt={t.league.storySaved} />
            </div>
            <p className="dhg-sheet-hint">{t.league.storyHint}</p>
            <div className="dhw-sheet-actions">
              <a className="dhw-btn-blue" href={preview} download={`dearhand-card-${code}.png`}>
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
