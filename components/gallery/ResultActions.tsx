'use client';

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';
import { CloseIcon, CopyIcon, DownloadIcon } from './icons';

export type ResultMetric = {
  /** formatted value (e.g. `Top 18%`, `10 in 10 chose…`, `42`) — null while collecting */
  value: string | null;
  label: string;
  /** collecting copy shown instead of a value when the sample is too small */
  collecting: string | null;
  /** long sentence-like value (e.g. `10명 중 7명이 끌렸어요`) → drawn smaller and wrapped */
  dense?: boolean;
};

type Props = {
  t: Dict;
  locale: Locale;
  code: string;
  imageUrl: string;
  isDemo: boolean;
  noText: string;
  title: string;
  metrics: [ResultMetric, ResultMetric, ResultMetric];
  visits: { country: string; count: number }[];
  visitsLabel: string | null;
  moreLabel: string | null;
  /** `?ref=` source so a brand-new visitor from a shared link gets a session marked as referred */
  refParam?: string | null;
};

function readOwnToken(code: string): string | null {
  try {
    const raw = localStorage.getItem('dh_own');
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map && typeof map[code] === 'string' ? map[code] : null;
  } catch {
    return null;
  }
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

export function ResultActions({
  t,
  code,
  imageUrl,
  isDemo,
  noText,
  title,
  metrics,
  visits,
  visitsLabel,
  moreLabel,
  refParam = null,
}: Props) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    setHasToken(Boolean(readOwnToken(code)));
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, [code]);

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

  const askDelete = () => {
    if (!readOwnToken(code)) {
      showToast(t.result.deleteOnlyOwner);
      return;
    }
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    const token = readOwnToken(code);
    if (!token) {
      setDeleteOpen(false);
      showToast(t.result.deleteOnlyOwner);
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/hands/${encodeURIComponent(code)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) throw new Error('delete_failed');
      try {
        const raw = localStorage.getItem('dh_own');
        if (raw) {
          const map = JSON.parse(raw) as Record<string, string>;
          delete map[code];
          localStorage.setItem('dh_own', JSON.stringify(map));
        }
      } catch {
        /* ignore */
      }
      setDeleteOpen(false);
      router.refresh();
    } catch {
      setDeleteOpen(false);
      showToast(t.common.error);
    } finally {
      setDeleting(false);
    }
  };

  /** 1080×1350 story card PNG — Toss(TDS) style: Pretendard only, surface metric box, blue brand. */
  const saveStory = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const sample = `${title} ${noText} ${t.result.collectingEarly} ${visitsLabel ?? ''} ${metrics
        .map((m) => `${m.label} ${m.value ?? ''} ${m.collecting ?? ''}`)
        .join(' ')}`;
      try {
        await Promise.all([
          document.fonts.load('800 54px "Pretendard"', sample),
          document.fonts.load('700 28px "Pretendard"', sample),
          document.fonts.load('500 24px "Pretendard"', sample),
          document.fonts.ready,
        ]);
      } catch {
        /* draw with fallbacks */
      }

      const W = 1080;
      const H = 1350;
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
      const SURFACE = '#F2F4F6';
      const DIVIDER = '#E1E5EA';
      const WHITE = '#FFFFFF';

      ctx.fillStyle = WHITE;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      const M = 48;
      const innerW = W - M * 2;

      // ---- brand row: DearHand (Hand in blue) · NO. CODE · YYYY.MM ----
      ctx.font = `800 54px ${sans}`;
      ctx.fillStyle = INK;
      ctx.fillText('Dear', M, 110);
      const dearW = ctx.measureText('Dear').width;
      ctx.fillStyle = BLUE;
      ctx.fillText('Hand', M + dearW, 110);
      ctx.fillStyle = MUTE;
      ctx.font = `700 24px ${sans}`;
      ctx.textAlign = 'right';
      ctx.fillText(noText, W - M, 104);
      ctx.textAlign = 'left';

      // ---- photo (full-bleed rounded) ----
      const px = M;
      const py = 152;
      const pw = innerW;
      const ph = 620;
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
      if (isDemo) {
        ctx.font = `700 20px ${sans}`;
        const tag = t.result.demoTag.toUpperCase();
        const tw = ctx.measureText(tag).width + 28;
        ctx.fillStyle = 'rgba(25, 31, 40, 0.55)';
        roundRectPath(ctx, px + pw - tw - 20, py + 20, tw, 38, 19);
        ctx.fill();
        ctx.fillStyle = WHITE;
        ctx.textAlign = 'center';
        ctx.fillText(tag, px + pw - 20 - tw / 2, py + 46);
        ctx.textAlign = 'left';
      }

      // ---- bold one-line impression (Pretendard 800) ----
      const titleTop = py + ph + 70;
      let tSize = 54;
      const tMax = 3;
      ctx.font = `800 ${tSize}px ${sans}`;
      let tLines = wrapLines(ctx, title, innerW);
      while (tLines.length > tMax && tSize > 36) {
        tSize -= 4;
        ctx.font = `800 ${tSize}px ${sans}`;
        tLines = wrapLines(ctx, title, innerW);
      }
      if (tLines.length > tMax) tLines = tLines.slice(0, tMax);
      const tLine = Math.round(tSize * 1.32);
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.font = `800 ${tSize}px ${sans}`;
      tLines.forEach((ln, i) => ctx.fillText(ln, M, titleTop + i * tLine));
      const titleLast = titleTop + (tLines.length - 1) * tLine;

      // ---- 3-cell metric box (#F2F4F6, radius 36) ----
      const mY = titleLast + 42;
      const mH = 172;
      ctx.fillStyle = SURFACE;
      roundRectPath(ctx, M, mY, innerW, mH, 36);
      ctx.fill();

      const colW = innerW / 3;
      const valueMidY = mY + 66;
      const labelY = mY + 140;
      for (let i = 0; i < 3; i += 1) {
        const m = metrics[i];
        const cx = M + colW * (i + 0.5);
        if (i > 0) {
          ctx.fillStyle = DIVIDER;
          ctx.fillRect(M + colW * i, mY + 26, 2, mH - 52);
        }
        ctx.textAlign = 'center';
        if (m.collecting) {
          // collecting copy: small muted text, wrap to at most 2 lines
          let cSize = 26;
          ctx.font = `700 ${cSize}px ${sans}`;
          let cLines = wrapLines(ctx, m.collecting, colW - 44);
          while (cLines.length > 2 && cSize > 18) {
            cSize -= 2;
            ctx.font = `700 ${cSize}px ${sans}`;
            cLines = wrapLines(ctx, m.collecting, colW - 44);
          }
          cLines = cLines.slice(0, 2);
          const cLine = Math.round(cSize * 1.28);
          ctx.textBaseline = 'middle';
          ctx.fillStyle = FAINT;
          ctx.font = `700 ${cSize}px ${sans}`;
          const startY = cLines.length === 1 ? valueMidY : valueMidY - cLine / 2;
          cLines.forEach((ln, li) => ctx.fillText(ln, cx, startY + li * cLine));
          ctx.textBaseline = 'alphabetic';
        } else if (m.dense) {
          // long sentence value (10명 중 7명이 끌렸어요): bold small, up to 2 lines
          let dSize = 28;
          ctx.font = `700 ${dSize}px ${sans}`;
          let dLines = wrapLines(ctx, m.value ?? '—', colW - 40);
          while (dLines.length > 2 && dSize > 18) {
            dSize -= 2;
            ctx.font = `700 ${dSize}px ${sans}`;
            dLines = wrapLines(ctx, m.value ?? '—', colW - 40);
          }
          dLines = dLines.slice(0, 2);
          const dLine = Math.round(dSize * 1.28);
          ctx.textBaseline = 'middle';
          ctx.fillStyle = INK;
          ctx.font = `700 ${dSize}px ${sans}`;
          const startY = dLines.length === 1 ? valueMidY : valueMidY - dLine / 2;
          dLines.forEach((ln, li) => ctx.fillText(ln, cx, startY + li * dLine));
          ctx.textBaseline = 'alphabetic';
        } else {
          const val = m.value ?? '—';
          const sz = fitFont(ctx, val, 800, 46, sans, colW - 40, 24);
          ctx.font = `800 ${sz}px ${sans}`;
          ctx.fillStyle = i === 0 ? BLUE : INK;
          ctx.textBaseline = 'middle';
          ctx.fillText(val, cx, valueMidY);
          ctx.textBaseline = 'alphabetic';
        }
        const lsz = fitFont(ctx, m.label, 500, 22, sans, colW - 28, 14);
        ctx.font = `500 ${lsz}px ${sans}`;
        ctx.fillStyle = MUTE;
        ctx.fillText(m.label, cx, labelY);
      }

      // ---- visits row: label + country pills ----
      const hasVisits = Boolean(visitsLabel && visits.length);
      const vY = mY + mH + 46;
      ctx.textAlign = 'left';
      if (hasVisits && visitsLabel) {
        ctx.fillStyle = MUTE;
        ctx.font = `700 24px ${sans}`;
        ctx.fillText(visitsLabel, M, vY + 30);
        const startX = M + ctx.measureText(visitsLabel).width + 18;
        let pillX = startX;
        const pillH = 42;
        const pillY = vY + 2;
        ctx.font = `700 20px ${sans}`;
        const drawPill = (text: string, strong: boolean) => {
          const tw = ctx.measureText(text).width + 28;
          if (pillX + tw > M + innerW) return;
          ctx.fillStyle = strong ? SURFACE : WHITE;
          roundRectPath(ctx, pillX, pillY, tw, pillH, 21);
          ctx.fill();
          if (!strong) {
            ctx.strokeStyle = '#E5E8EB';
            ctx.lineWidth = 2;
            roundRectPath(ctx, pillX, pillY, tw, pillH, 21);
            ctx.stroke();
          }
          ctx.fillStyle = strong ? '#4E5968' : FAINT;
          ctx.fillText(text, pillX + 14, pillY + 28);
          pillX += tw + 8;
        };
        for (const v of visits) drawPill(`${v.country} ${v.count}`, true);
        if (moreLabel) drawPill(moreLabel, false);
      } else {
        ctx.fillStyle = FAINT;
        ctx.font = `500 22px ${sans}`;
        ctx.fillText(t.result.resonantEmpty, M + 4, vY + 30);
      }

      // ---- footer ----
      ctx.textAlign = 'center';
      ctx.font = `600 25px ${sans}`;
      ctx.fillStyle = FAINT;
      ctx.fillText(`dearhand.com/h/${code}`, W / 2, 1312);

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
        <button type="button" className="dhw-btn-blue dhw-story-btn" onClick={() => void saveStory()} disabled={saving}>
          {saving ? <span className="dhw-step-spin dhw-step-spin--light" aria-hidden="true" /> : <DownloadIcon size={18} />}
          <span>{saving ? t.common.loading : t.result.saveStory}</span>
        </button>
        <button type="button" className="dhw-btn-soft" onClick={() => void copyLink()}>
          <CopyIcon size={15} />
          <span>{copied ? t.result.copied : t.result.copyLink}</span>
        </button>
        <button type="button" className={`dhw-dellink ${hasToken ? '' : 'muted'}`} onClick={askDelete}>
          {t.result.deleteLabel}
        </button>
      </div>

      {/* delete confirmation */}
      {deleteOpen && (
        <div className="dhw-mask" role="dialog" aria-modal="true" aria-label={t.result.deleteTitle} onClick={() => setDeleteOpen(false)}>
          <div className="dhw-sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{t.result.deleteTitle}</h3>
            <p>{t.result.deleteBody}</p>
            <div className="dhw-sheet-actions">
              <button type="button" className="dhw-pill-outline" onClick={() => setDeleteOpen(false)}>
                {t.result.deleteCancel}
              </button>
              <button type="button" className="dhw-btn-accent" disabled={deleting} onClick={() => void confirmDelete()}>
                {t.result.deleteConfirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* story card preview after canvas export */}
      {preview && (
        <div className="dhw-mask" role="dialog" aria-modal="true" aria-label={t.result.saveStory} onClick={() => setPreview(null)}>
          <div className="dhw-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>{t.result.storySaved}</h3>
              <button type="button" aria-label={t.result.close} onClick={() => setPreview(null)}>
                <CloseIcon size={16} />
              </button>
            </div>
            <p>{t.result.storyHint}</p>
            <div className="dhw-previewbox">
              <img src={preview} alt={t.result.saveStory} />
            </div>
            <div className="dhw-sheet-actions">
              <a className="dhw-pill-outline" href={preview} download={`dearhand-${code}.png`}>
                {t.result.saveStory}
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
