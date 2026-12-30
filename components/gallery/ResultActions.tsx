'use client';

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';
import { CloseIcon, CopyIcon, DownloadIcon } from './icons';

export type ResultMetric = {
  /** formatted value (e.g. `Top 18%`, `72%`, `42`) — null while collecting */
  value: string | null;
  label: string;
  /** collecting copy shown instead of a value when the sample is too small */
  collecting: string | null;
};

type Props = {
  t: Dict;
  locale: Locale;
  code: string;
  imageUrl: string;
  isDemo: boolean;
  eyebrow: string;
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
  eyebrow,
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

  /** 1080×1350 story card PNG — mirrors the 06 archive card (serif title, 3 metrics, country pills). */
  const saveStory = async () => {
    if (saving) return;
    setSaving(true);
    try {
      // make sure every web font (incl. Korean serif + sans) is ready before drawing
      const sample = `${title} ${eyebrow} ${t.result.collectingEarly} ${visitsLabel ?? ''} ${metrics.map((m) => `${m.label} ${m.collecting ?? ''}`).join(' ')}`;
      try {
        await Promise.all([
          document.fonts.load('600 54px "Cormorant Garamond"', 'DearHand 0123'),
          document.fonts.load('600 22px "Inter"', 'DEARHAND ARCHIVE 0123'),
          document.fonts.load('600 56px "Noto Serif KR"', sample),
          document.fonts.load('500 28px "Pretendard"', sample),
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

      const serif = '"Cormorant Garamond", "Noto Serif KR", "Hiragino Mincho ProN", "Songti TC", Georgia, serif';
      const sans = '"Inter", "Pretendard", "NotoKR", "Apple SD Gothic Neo", "Hiragino Sans", "PingFang TC", sans-serif';
      const INK = '#1C1B18';
      const MUTE = '#7D786E';
      const FAINT = '#9A9387';
      const ACCENT = '#B4653E';
      const LINE = '#E6E0D6';
      const LINE2 = '#EFEBE2';
      const CARD = '#FFFDF9';
      const BG = '#F6F4EF';

      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = 'alphabetic';

      // brand row
      ctx.fillStyle = INK;
      ctx.font = `600 54px ${serif}`;
      ctx.textAlign = 'left';
      ctx.fillText('DearHand', 60, 106);
      ctx.fillStyle = MUTE;
      ctx.font = `600 22px ${sans}`;
      ctx.textAlign = 'right';
      ctx.fillText('dearhand.com', W - 60, 100);

      // pre-measure the serif title so the card height follows the content
      const cx = 48;
      const cw = W - 96;
      const ix = cx + 40;
      const iw = cw - 80;
      const headH = 88;
      const ph = 470;
      ctx.textBaseline = 'alphabetic';
      let tSize = 56;
      let tLine = 76;
      ctx.font = `600 ${tSize}px ${serif}`;
      let tLines = wrapLines(ctx, title, iw - 90);
      if (tLines.length > 2) {
        tSize = 46;
        tLine = 64;
        ctx.font = `600 ${tSize}px ${serif}`;
        tLines = wrapLines(ctx, title, iw - 60).slice(0, 3);
      }
      const hasVisits = Boolean(visitsLabel && visits.length);
      const visitsH = hasVisits ? 92 : 56;
      // relative layout height from the card top (header · photo · title · rules · metrics · visits)
      const ch = headH + ph + 82 + (tLines.length - 1) * tLine + 30 + 34 + 126 + 26 + visitsH;
      const cy = 140 + Math.max(0, Math.round((1100 - ch) / 2));
      const titleFirst = cy + headH + ph + 82;
      const titleLast = titleFirst + (tLines.length - 1) * tLine;
      const rule1Y = titleLast + 30;
      const mTop = rule1Y + 34;
      const rule2Y = mTop + 126;
      const vY = rule2Y + 26;

      // archive card
      ctx.save();
      ctx.shadowColor = 'rgba(28,27,24,0.10)';
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = CARD;
      roundRectPath(ctx, cx, cy, cw, ch, 40);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2;
      roundRectPath(ctx, cx, cy, cw, ch, 40);
      ctx.stroke();

      // header row: DEARHAND ARCHIVE · NO. XXXX · YYYY.MM
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = MUTE;
      ctx.font = `700 21px ${sans}`;
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '3px';
      ctx.textAlign = 'left';
      ctx.fillText(`${eyebrow}${isDemo ? ` · ${t.result.demoTag.toUpperCase()}` : ''}`, ix + 6, cy + 62);
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '1px';
      ctx.textAlign = 'right';
      ctx.fillText(noText.toUpperCase(), ix + iw - 6, cy + 62);
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '0px';

      // photo
      const px = ix;
      const py = cy + headH;
      const pw = iw;
      let photoDrawn = false;
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = imageUrl;
        if (img.decode) await img.decode();
        else await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej(new Error('img'));
        });
        ctx.save();
        roundRectPath(ctx, px, py, pw, ph, 26);
        ctx.clip();
        const scale = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
        ctx.restore();
        photoDrawn = true;
      } catch {
        ctx.fillStyle = '#E7E0D5';
        roundRectPath(ctx, px, py, pw, ph, 26);
        ctx.fill();
      }
      if (!photoDrawn) {
        ctx.fillStyle = FAINT;
        ctx.font = `600 26px ${sans}`;
        ctx.textAlign = 'center';
        ctx.fillText('—', px + pw / 2, py + ph / 2);
      }

      // serif title (the one-line note), centered
      ctx.textAlign = 'center';
      ctx.fillStyle = INK;
      ctx.font = `600 ${tSize}px ${serif}`;
      tLines.forEach((ln, i) => ctx.fillText(ln, W / 2, titleFirst + i * tLine));

      // divider
      ctx.fillStyle = LINE2;
      ctx.fillRect(ix, rule1Y, iw, 2);

      // metrics — three centered columns with hairline separators
      const colW = iw / 3;
      const centers = [ix + colW / 2, ix + colW * 1.5, ix + colW * 2.5];
      ctx.fillStyle = LINE2;
      ctx.fillRect(ix + colW, mTop - 4, 2, 108);
      ctx.fillRect(ix + colW * 2, mTop - 4, 2, 108);
      for (let i = 0; i < 3; i += 1) {
        const m = metrics[i];
        ctx.textAlign = 'center';
        if (m.collecting) {
          const sz = fitFont(ctx, m.collecting, 600, 30, serif, colW - 40, 20);
          ctx.font = `600 ${sz}px ${serif}`;
          ctx.fillStyle = i === 0 ? ACCENT : '#6F6A60';
          ctx.fillText(m.collecting, centers[i], mTop + 40);
        } else {
          const val = m.value ?? '—';
          const sz = fitFont(ctx, val, 600, 60, serif, colW - 36, 30);
          ctx.font = `600 ${sz}px ${serif}`;
          ctx.fillStyle = i === 0 ? ACCENT : INK;
          ctx.fillText(val, centers[i], mTop + 56);
        }
        const lsz = fitFont(ctx, m.label, 500, 21, sans, colW - 28, 15);
        ctx.font = `500 ${lsz}px ${sans}`;
        ctx.fillStyle = '#8A8377';
        ctx.fillText(m.label, centers[i], mTop + 92);
      }

      // second divider
      ctx.fillStyle = LINE2;
      ctx.fillRect(ix, rule2Y, iw, 2);

      // visits row: label + country pills
      ctx.textAlign = 'left';
      if (hasVisits && visitsLabel) {
        ctx.fillStyle = MUTE;
        ctx.font = `600 22px ${sans}`;
        ctx.fillText(visitsLabel, ix, vY + 30);
        const startX = ix + ctx.measureText(visitsLabel).width + 20;
        let pillX = startX;
        const pillH = 42;
        const pillY = vY + 2;
        ctx.font = `600 20px ${sans}`;
        const drawPill = (text: string, strong: boolean) => {
          const tw = ctx.measureText(text).width + 26;
          if (pillX + tw > ix + iw) return;
          ctx.fillStyle = '#F1EDE5';
          roundRectPath(ctx, pillX, pillY, tw, pillH, 21);
          ctx.fill();
          ctx.fillStyle = strong ? INK : '#6B665D';
          ctx.fillText(text, pillX + 13, pillY + 28);
          pillX += tw + 8;
        };
        for (const v of visits) drawPill(`${v.country} ${v.count}`, true);
        if (moreLabel) drawPill(moreLabel, false);
      } else {
        ctx.fillStyle = FAINT;
        ctx.font = `500 22px ${sans}`;
        ctx.fillText(t.result.resonantEmpty, ix + 6, vY + 30);
      }

      // footer
      ctx.textAlign = 'center';
      ctx.font = `600 25px ${sans}`;
      ctx.fillStyle = MUTE;
      ctx.fillText(`dearhand.com/h/${code}`, W / 2, 1306);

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
        <button type="button" className="dhw-pill-dark dhw-story-btn" onClick={() => void saveStory()} disabled={saving}>
          {saving ? <span className="dhw-step-spin dhw-step-spin--light" aria-hidden="true" /> : <DownloadIcon size={18} />}
          <span>{saving ? t.common.loading : t.result.saveStory}</span>
        </button>
        <button type="button" className="dhw-pill-outline" onClick={() => void copyLink()}>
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
              <button type="button" className="dhw-pill-dark" onClick={() => setPreview(null)}>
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
