'use client';

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from 'react';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import { AXIS_ORDER, axisLabels, type AxisKey } from '@/lib/gallery/archetypes';
import type { HandAxes, Locale, MoodBar } from '@/lib/gallery/types';
import { CloseIcon, DownloadIcon } from './icons';

export type ResultProfile = {
  title: string;
  note: string;
  keywords: string[];
  /** v3 — 4 quantitative axis scores (null for legacy v2 rows) */
  axes?: HandAxes | null;
  /** legacy v2 — 3 mood bars (only when `axes` is null) */
  moodBars?: MoodBar[] | null;
  /** v3 — 4-letter archetype code (`SCKL`); null for legacy v2 rows */
  typeCode?: string | null;
};

export type ResultLive = {
  enough: boolean;
  /** opposite-gender picks so far */
  n: number;
  /** `10명 중 m명` (1..10) when enough, otherwise null */
  m: number | null;
};

type Props = {
  t: Dict;
  locale: Locale;
  code: string;
  /** upload month `YYYY.MM` — shown next to the type code on the story card */
  ym: string;
  imageUrl: string;
  /** result-card report (v3 archetype or legacy v2) */
  profile: ResultProfile;
  /** `사람들의 실제 선택` numbers with the small-sample guard applied */
  live: ResultLive;
  /** `?ref=` source so a brand-new visitor from a shared link gets a session marked as referred */
  refParam?: string | null;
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

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  const paragraphs = text.split(/\n+/);
  for (const para of paragraphs) {
    let line = '';
    // split on spaces for Latin, but allow CJK to break per character
    const tokens = para.match(/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]|[^\s\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]+|\s+/g) ?? [para];
    for (const tk of tokens) {
      const candidate = line + tk;
      if (ctx.measureText(candidate).width > maxWidth && line.trim().length > 0) {
        lines.push(line.trim());
        line = tk.trimStart();
      } else {
        line = candidate;
      }
    }
    if (line.trim().length > 0) lines.push(line.trim());
  }
  return lines;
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

type LiveBoxOpts = {
  W: number;
  M: number;
  innerW: number;
  /** y of the box's bottom edge */
  bottom: number;
  boxH: number;
  title: string;
  subText: string;
  waitText: string;
  liveUnit: string;
  live: ResultLive;
};

function drawLiveBox(ctx: CanvasRenderingContext2D, o: LiveBoxOpts) {
  const INK = '#191F28';
  const MUTE = '#6B7684';
  const BLUE = '#3182F6';
  const LIVE_BG = '#F9FAFB';
  const sans = '"Pretendard", "NotoKR", "Apple SD Gothic Neo", "Hiragino Sans", "PingFang TC", sans-serif';
  const { W, M, innerW, bottom, boxH } = o;
  const top = bottom - boxH;
  ctx.fillStyle = LIVE_BG;
  roundRectPath(ctx, M, top, innerW, boxH, 30);
  ctx.fill();
  ctx.font = `800 29px ${sans}`;
  ctx.fillStyle = INK;
  ctx.fillText(o.title, M + 34, top + 52);
  const leftMaxW = innerW - 68 - 270;
  const subFit = fitFont(ctx, o.subText, 500, 23, sans, leftMaxW, 18);
  ctx.font = `500 ${subFit}px ${sans}`;
  ctx.fillStyle = MUTE;
  ctx.fillText(o.subText, M + 34, top + 90);
  if (o.live.enough) {
    const big = `${o.live.m} / 10`;
    ctx.font = `800 48px ${sans}`;
    ctx.fillStyle = BLUE;
    ctx.textAlign = 'right';
    ctx.fillText(big, W - M - 34, top + 66);
    ctx.font = `600 23px ${sans}`;
    ctx.fillStyle = MUTE;
    ctx.fillText(o.liveUnit, W - M - 34, top + 102);
    ctx.textAlign = 'left';
  } else {
    const wSize = fitFont(ctx, o.waitText, 800, 28, sans, 280, 20);
    ctx.font = `800 ${wSize}px ${sans}`;
    ctx.fillStyle = BLUE;
    ctx.textAlign = 'right';
    ctx.fillText(o.waitText, W - M - 34, top + 74);
    ctx.textAlign = 'left';
  }
}

export function ResultActions({
  t,
  locale,
  code,
  ym,
  imageUrl,
  profile,
  live,
  refParam = null,
}: Props) {
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const axisLabel = axisLabels(locale);
  const hasAxes = Boolean(profile.axes && profile.typeCode);
  const noText = hasAxes ? `${profile.typeCode} · ${ym}` : `NO. ${code.toUpperCase()} · ${ym}`;

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  // Shared-link arrival: make sure this browser has a session flagged with ?ref= (1 vote unlocks upload).
  useEffect(() => {
    if (!refParam) return;
    fetch(`/api/session?ref=${encodeURIComponent(refParam)}`, { cache: 'no-store' }).catch(() => undefined);
  }, [refParam]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const shareUrl = () => `${window.location.origin}/h/${code}?ref=${encodeURIComponent(code)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
    } catch {
      const input = document.createElement('input');
      input.value = shareUrl();
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    setCopied(true);
    showToast(t.result.copied);
    window.setTimeout(() => setCopied(false), 2000);
  };

  /**
   * 1080×1440 story card PNG — TDS report v3: Pretendard only, type-code badge · archetype name
   * · note · keyword chips · 4 axis bars (or the legacy 3 mood bars for v2 rows) · live choice
   * box · `링크 보내고 내 첫인상 물어보기` CTA footer.
   */
  const saveStory = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const liveSubText = live.enough ? fmt(t.result.tenWord, { n: live.m ?? 0 }) : t.result.liveSub;
      const liveWaitText = fmt(t.result.waiting, { n: live.n });
      const axisSample = hasAxes && profile.axes ? AXIS_ORDER.map((k) => `${axisLabel[k]} ${profile.axes![k]}`) : [];
      const moodSample = profile.moodBars ? profile.moodBars.map((b) => `${b.label} ${b.score}`) : [];
      const sample = [
        profile.title,
        profile.note,
        ...profile.keywords,
        ...axisSample,
        ...moodSample,
        profile.typeCode ?? '',
        t.result.impressionBadge,
        hasAxes ? t.result.typeSectionTitle : t.result.balanceTitle,
        t.result.balanceSub,
        t.result.liveTitle,
        liveSubText,
        liveWaitText,
        t.result.liveUnit,
        t.result.shareCta,
        noText,
      ].join(' ');
      try {
        await Promise.all([
          document.fonts.load('800 54px "Pretendard"', sample),
          document.fonts.load('700 28px "Pretendard"', sample),
          document.fonts.load('600 24px "Pretendard"', sample),
          document.fonts.load('500 24px "Pretendard"', sample),
          document.fonts.ready,
        ]);
      } catch {
        /* draw with fallbacks */
      }

      const W = 1080;
      const H = 1440;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no_ctx');

      const sans = '"Pretendard", "NotoKR", "Apple SD Gothic Neo", "Hiragino Sans", "PingFang TC", sans-serif';
      const INK = '#191F28';
      const INK2 = '#4E5968';
      const MUTE = '#6B7684';
      const FAINT = '#8B95A1';
      const BLUE = '#3182F6';
      const BLUE_DEEP = '#1B64DA';
      const BLUE_SOFT = '#E8F3FF';
      const SURFACE = '#F2F4F6';
      const LIVE_BG = '#F9FAFB';
      const SOFT_BLUE = '#60A5FA';
      const WHITE = '#FFFFFF';

      ctx.fillStyle = WHITE;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      const M = 48;
      const innerW = W - M * 2;

      // ---- brand row: DearHand (Hand in blue) · type code + YYYY.MM (or NO. CODE) ----
      ctx.font = `800 52px ${sans}`;
      ctx.fillStyle = INK;
      ctx.fillText('Dear', M, 104);
      const dearW = ctx.measureText('Dear').width;
      ctx.fillStyle = BLUE;
      ctx.fillText('Hand', M + dearW, 104);
      ctx.fillStyle = hasAxes ? BLUE_DEEP : MUTE;
      ctx.font = `800 26px ${sans}`;
      ctx.textAlign = 'right';
      ctx.fillText(noText, W - M, 98);
      ctx.textAlign = 'left';

      // ---- photo (rounded) ----
      const px = M;
      const py = 138;
      const pw = innerW;
      const ph = hasAxes ? 410 : 500;
      ctx.fillStyle = SURFACE;
      roundRectPath(ctx, px, py, pw, ph, 40);
      ctx.fill();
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
        roundRectPath(ctx, px, py, pw, ph, 40);
        ctx.clip();
        const scale = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
        ctx.restore();
        photoDrawn = true;
      } catch {
        photoDrawn = false;
      }
      if (!photoDrawn) {
        ctx.fillStyle = FAINT;
        ctx.font = `700 28px ${sans}`;
        ctx.textAlign = 'center';
        ctx.fillText('—', px + pw / 2, py + ph / 2);
        ctx.textAlign = 'left';
      }

      if (hasAxes && profile.axes && profile.typeCode) {
        /* ================= v3 layout: code badge · title · note · chips · 4 axis bars ================ */
        const axes = profile.axes;
        let cursor = py + ph + 26;

        // 4-letter archetype code badge
        const badgeH = 46;
        ctx.font = `800 26px ${sans}`;
        const codeText = profile.typeCode;
        const bw = ctx.measureText(codeText).width + 40;
        ctx.fillStyle = BLUE_SOFT;
        roundRectPath(ctx, M, cursor, bw, badgeH, 12);
        ctx.fill();
        ctx.fillStyle = BLUE_DEEP;
        ctx.fillText(codeText, M + 20, cursor + 32);
        cursor += badgeH + 66;

        // fixed archetype name (Pretendard 800)
        const tSize = fitFont(ctx, profile.title, 800, 50, sans, innerW, 32);
        ctx.fillStyle = INK;
        ctx.font = `800 ${tSize}px ${sans}`;
        let tLines = wrapLines(ctx, profile.title, innerW);
        if (tLines.length > 1) tLines = [tLines[0]];
        tLines.forEach((ln, i) => ctx.fillText(ln, M, cursor + i * Math.round(tSize * 1.24)));
        cursor += Math.round(tSize * 1.24);

        // vivid one-line observation (max 2 lines)
        cursor += 20;
        let nSize = 30;
        ctx.font = `500 ${nSize}px ${sans}`;
        let nLines = wrapLines(ctx, profile.note, innerW);
        while (nLines.length > 2 && nSize > 22) {
          nSize -= 2;
          ctx.font = `500 ${nSize}px ${sans}`;
          nLines = wrapLines(ctx, profile.note, innerW);
        }
        nLines = nLines.slice(0, 2);
        const nLineH = Math.round(nSize * 1.4);
        ctx.fillStyle = INK2;
        ctx.font = `500 ${nSize}px ${sans}`;
        nLines.forEach((ln, i) => ctx.fillText(ln, M, cursor + i * nLineH));
        cursor += (nLines.length - 1) * nLineH + Math.round(nSize * 0.4);
        cursor += 26;

        // keyword chips (#키워드)
        const chipH = 48;
        const chips = profile.keywords.slice(0, 3);
        let chipSize = 25;
        const measureChips = (size: number) => {
          ctx.font = `700 ${size}px ${sans}`;
          return chips.map((k) => ctx.measureText(`#${k}`).width + 44);
        };
        let chipW = measureChips(chipSize);
        while (chipW.reduce((a, b) => a + b, 0) + 12 * (chips.length - 1) > innerW && chipSize > 18) {
          chipSize -= 2;
          chipW = measureChips(chipSize);
        }
        ctx.font = `700 ${chipSize}px ${sans}`;
        let chipX = M;
        chips.forEach((k, i) => {
          const cw = chipW[i];
          ctx.fillStyle = BLUE_SOFT;
          roundRectPath(ctx, chipX, cursor, cw, chipH, chipH / 2);
          ctx.fill();
          ctx.fillStyle = BLUE_DEEP;
          ctx.textAlign = 'center';
          ctx.fillText(`#${k}`, chipX + cw / 2, cursor + chipH / 2 + chipSize * 0.36);
          chipX += cw + 12;
        });
        ctx.textAlign = 'left';
        cursor += chipH + 30;

        // divider
        ctx.fillStyle = '#EEF1F4';
        ctx.fillRect(M, cursor, innerW, 2);
        cursor += 2 + 38;

        // `손등 4축 유형` + `사진 인상 기준`
        ctx.font = `800 30px ${sans}`;
        ctx.fillStyle = INK;
        ctx.fillText(t.result.typeSectionTitle, M, cursor);
        const secTitleW = ctx.measureText(t.result.typeSectionTitle).width;
        const subSize = fitFont(ctx, t.result.balanceSub, 600, 24, sans, innerW - secTitleW - 30, 18);
        ctx.font = `600 ${subSize}px ${sans}`;
        ctx.fillStyle = MUTE;
        ctx.textAlign = 'right';
        ctx.fillText(t.result.balanceSub, W - M, cursor);
        ctx.textAlign = 'left';
        cursor += 14;

        // 4 axis bars
        const labelW = 176;
        const valW = 74;
        const trackX = M + labelW;
        const trackW = innerW - labelW - valW;
        const rowStride = 46;
        AXIS_ORDER.forEach((key: AxisKey, i) => {
          const score = Math.max(0, Math.min(100, axes[key]));
          const centerY = cursor + i * rowStride + 22;
          const lSize = fitFont(ctx, axisLabel[key], 700, 27, sans, labelW - 14, 18);
          ctx.font = `700 ${lSize}px ${sans}`;
          ctx.fillStyle = '#333D4B';
          ctx.fillText(axisLabel[key], M, centerY + lSize * 0.36);
          ctx.fillStyle = SURFACE;
          roundRectPath(ctx, trackX, centerY - 9, trackW, 18, 9);
          ctx.fill();
          const fillW = Math.max(20, Math.round((trackW * score) / 100));
          ctx.fillStyle = i === 2 ? SOFT_BLUE : BLUE;
          roundRectPath(ctx, trackX, centerY - 9, fillW, 18, 9);
          ctx.fill();
          ctx.font = `800 27px ${sans}`;
          ctx.fillStyle = INK;
          ctx.textAlign = 'right';
          ctx.fillText(String(score), W - M, centerY + 10);
          ctx.textAlign = 'left';
        });
        cursor += rowStride * 4 + 4;

        // live choice box (bottom-anchored above the footer)
        drawLiveBox(ctx, {
          W, M, innerW, bottom: H - 74, boxH: 122,
          title: t.result.liveTitle, subText: liveSubText, waitText: liveWaitText,
          liveUnit: t.result.liveUnit, live,
        });
      } else {
        /* ================= legacy v2 layout: title · note · chips · 3 mood bars ================ */
        let cursor = py + ph + 68;
        const tSize = fitFont(ctx, profile.title, 800, 54, sans, innerW, 34);
        ctx.fillStyle = INK;
        ctx.textAlign = 'left';
        ctx.font = `800 ${tSize}px ${sans}`;
        let tLines = wrapLines(ctx, profile.title, innerW);
        if (tLines.length > 1) tLines = [tLines[0]];
        tLines.forEach((ln, i) => ctx.fillText(ln, M, cursor + i * Math.round(tSize * 1.26)));
        cursor += Math.round(tSize * 1.26);

        cursor += 28;
        let nSize = 32;
        ctx.font = `500 ${nSize}px ${sans}`;
        let nLines = wrapLines(ctx, profile.note, innerW);
        while (nLines.length > 2 && nSize > 24) {
          nSize -= 2;
          ctx.font = `500 ${nSize}px ${sans}`;
          nLines = wrapLines(ctx, profile.note, innerW);
        }
        nLines = nLines.slice(0, 2);
        const nLineH = Math.round(nSize * 1.42);
        ctx.fillStyle = INK2;
        ctx.font = `500 ${nSize}px ${sans}`;
        nLines.forEach((ln, i) => ctx.fillText(ln, M, cursor + i * nLineH));
        cursor += (nLines.length - 1) * nLineH + Math.round(nSize * 0.4);
        cursor += 34;

        const chipH = 54;
        const chips = profile.keywords.slice(0, 3);
        let chipSize = 26;
        const measureChips = (size: number) => {
          ctx.font = `700 ${size}px ${sans}`;
          return chips.map((k) => ctx.measureText(`#${k}`).width + 48);
        };
        let chipW = measureChips(chipSize);
        while (chipW.reduce((a, b) => a + b, 0) + 14 * (chips.length - 1) > innerW && chipSize > 20) {
          chipSize -= 2;
          chipW = measureChips(chipSize);
        }
        ctx.font = `700 ${chipSize}px ${sans}`;
        let chipX = M;
        chips.forEach((k, i) => {
          const cw = chipW[i];
          ctx.fillStyle = BLUE_SOFT;
          roundRectPath(ctx, chipX, cursor, cw, chipH, chipH / 2);
          ctx.fill();
          ctx.fillStyle = BLUE_DEEP;
          ctx.textAlign = 'center';
          ctx.fillText(`#${k}`, chipX + cw / 2, cursor + chipH / 2 + chipSize * 0.36);
          chipX += cw + 14;
        });
        ctx.textAlign = 'left';
        cursor += chipH + 34;

        ctx.fillStyle = '#EEF1F4';
        ctx.fillRect(M, cursor, innerW, 2);
        cursor += 2 + 44;

        ctx.font = `800 32px ${sans}`;
        ctx.fillStyle = INK;
        ctx.fillText(t.result.balanceTitle, M, cursor);
        const balTitleW = ctx.measureText(t.result.balanceTitle).width;
        const subSize = fitFont(ctx, t.result.balanceSub, 600, 24, sans, innerW - balTitleW - 30, 18);
        ctx.font = `600 ${subSize}px ${sans}`;
        ctx.fillStyle = MUTE;
        ctx.textAlign = 'right';
        ctx.fillText(t.result.balanceSub, W - M, cursor);
        ctx.textAlign = 'left';
        cursor += 30;

        const labelW = 156;
        const valW = 74;
        const trackX = M + labelW;
        const trackW = innerW - labelW - valW;
        const rowStride = 54;
        (profile.moodBars ?? []).slice(0, 3).forEach((b, i) => {
          const centerY = cursor + i * rowStride + 24;
          const lSize = fitFont(ctx, b.label, 700, 28, sans, labelW - 14, 20);
          ctx.font = `700 ${lSize}px ${sans}`;
          ctx.fillStyle = '#333D4B';
          ctx.fillText(b.label, M, centerY + lSize * 0.36);
          ctx.fillStyle = SURFACE;
          roundRectPath(ctx, trackX, centerY - 10, trackW, 20, 10);
          ctx.fill();
          const fillW = Math.max(20, Math.round((trackW * Math.max(0, Math.min(100, b.score))) / 100));
          ctx.fillStyle = i === 2 ? SOFT_BLUE : BLUE;
          roundRectPath(ctx, trackX, centerY - 10, fillW, 20, 10);
          ctx.fill();
          ctx.font = `800 28px ${sans}`;
          ctx.fillStyle = INK;
          ctx.textAlign = 'right';
          ctx.fillText(String(b.score), W - M, centerY + 10);
          ctx.textAlign = 'left';
        });
        cursor += rowStride * 3 + 8;

        drawLiveBox(ctx, {
          W, M, innerW, bottom: H - 74, boxH: 122,
          title: t.result.liveTitle, subText: liveSubText, waitText: liveWaitText,
          liveUnit: t.result.liveUnit, live,
        });
      }

      // ---- footer: link (left) · share CTA (right, blue) ----
      const footY = H - 40;
      ctx.font = `600 24px ${sans}`;
      ctx.fillStyle = FAINT;
      ctx.textAlign = 'left';
      ctx.fillText(`dearhand.com/h/${code}`, M, footY);
      const linkW = ctx.measureText(`dearhand.com/h/${code}`).width;
      const ctaSize = fitFont(ctx, t.result.shareCta, 800, 30, sans, innerW - linkW - 30, 18);
      ctx.font = `800 ${ctaSize}px ${sans}`;
      ctx.fillStyle = BLUE;
      ctx.textAlign = 'right';
      ctx.fillText(t.result.shareCta, W - M, footY);
      ctx.textAlign = 'left';

      const dataUrl = canvas.toDataURL('image/png');
      setPreview(dataUrl);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dearhand-${code}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      }, 'image/png');
      showToast(t.result.storySaved);
    } catch {
      showToast(t.common.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="dhw-actions">
        <button type="button" className="dhw-btn-blue dhw-share-btn" onClick={() => void copyLink()}>
          <span>{copied ? t.result.copied : t.result.shareCta}</span>
        </button>
        <button type="button" className="dhw-btn-white dhw-story-btn" onClick={() => void saveStory()} disabled={saving}>
          {saving ? <span className="dhw-step-spin" aria-hidden="true" /> : <DownloadIcon size={18} />}
          <span>{saving ? t.common.loading : t.result.saveImage}</span>
        </button>
      </div>

      {/* story card preview after canvas export */}
      {preview && (
        <div className="dhw-mask" role="dialog" aria-modal="true" aria-label={t.result.saveImage} onClick={() => setPreview(null)}>
          <div className="dhw-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>{t.result.storySaved}</h3>
              <button type="button" aria-label={t.result.close} onClick={() => setPreview(null)}>
                <CloseIcon size={16} />
              </button>
            </div>
            <p>{t.result.storyHint}</p>
            <div className="dhw-previewbox">
              <img src={preview} alt={t.result.saveImage} />
            </div>
            <div className="dhw-sheet-actions">
              <a className="dhw-pill-outline" href={preview} download={`dearhand-${code}.png`}>
                {t.result.saveImage}
              </a>
              <button type="button" className="dhw-btn-accent" onClick={() => setPreview(null)}>
                {t.result.close}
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
