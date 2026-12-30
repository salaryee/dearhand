'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';
import { CloseIcon, CopyIcon, DownloadIcon } from './icons';

type MetricsData = {
  top: string;
  topLabel: string;
  picked: string;
  pickedLabel: string;
  matches: string;
  matchesLabel: string;
};

type Props = {
  t: Dict;
  locale: Locale;
  code: string;
  imageUrl: string;
  isDemo: boolean;
  metaType: string;
  metaGender: string;
  quote: string;
  stamp: string;
  metrics: MetricsData;
  countryLine: string | null;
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

export function ResultActions({ t, locale, code, imageUrl, isDemo, metaType, metaGender, quote, stamp, metrics, countryLine, refParam = null }: Props) {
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

  const saveStory = async () => {
    if (saving) return;
    setSaving(true);
    try {
      // make sure the web fonts are ready before drawing
      try {
        await Promise.all([
          document.fonts.load('600 54px "Cormorant Garamond"'),
          document.fonts.load('italic 500 46px "Cormorant Garamond"'),
          document.fonts.load('600 22px "Inter"'),
          document.fonts.load('700 58px "Inter"'),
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
      const sans = '"Inter", "NotoKR", "Apple SD Gothic Neo", "Hiragino Sans", "PingFang TC", sans-serif';
      const INK = '#1C1B18';
      const MUTE = '#7D786E';
      const FAINT = '#9A9387';
      const ACCENT = '#B4653E';
      const LINE = '#E9E4DA';
      const CARD = '#FFFDF9';

      ctx.fillStyle = '#F6F4EF';
      ctx.fillRect(0, 0, W, H);

      // header
      ctx.fillStyle = INK;
      ctx.font = `600 54px ${serif}`;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillText('DearHand', 56, 104);
      ctx.fillStyle = MUTE;
      ctx.font = `600 21px ${sans}`;
      ctx.textAlign = 'right';
      ctx.fillText(`${t.result.archiveLabel.toUpperCase()} · #${code.toUpperCase()}`, W - 56, 96);

      // poster card
      const px = 56;
      const py = 126;
      const pw = W - 112;
      const ph = 1108;
      ctx.save();
      ctx.shadowColor = 'rgba(28,27,24,0.10)';
      ctx.shadowBlur = 36;
      ctx.shadowOffsetY = 16;
      ctx.fillStyle = CARD;
      roundRectPath(ctx, px, py, pw, ph, 40);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2;
      roundRectPath(ctx, px, py, pw, ph, 40);
      ctx.stroke();

      // photo
      const ix = 84;
      const iy = 152;
      const iw = W - 168;
      const ih = 466;
      let photoDrawn = false;
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = imageUrl;
        if (img.decode) await img.decode();
        else await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('img')); });
        ctx.save();
        roundRectPath(ctx, ix, iy, iw, ih, 28);
        ctx.clip();
        const scale = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
        ctx.restore();
        photoDrawn = true;
      } catch {
        ctx.fillStyle = '#E7E0D5';
        roundRectPath(ctx, ix, iy, iw, ih, 28);
        ctx.fill();
      }
      if (!photoDrawn) {
        ctx.fillStyle = FAINT;
        ctx.font = `600 26px ${sans}`;
        ctx.textAlign = 'center';
        ctx.fillText('—', ix + iw / 2, iy + ih / 2);
      }

      // stamp (bottom-left of photo) + live-camera chip (top-right)
      ctx.font = `600 21px ${sans}`;
      const stampText = stamp.toUpperCase();
      const sw = ctx.measureText(stampText).width + 34;
      ctx.fillStyle = 'rgba(255,253,249,0.92)';
      roundRectPath(ctx, ix + 22, iy + ih - 62, sw, 42, 8);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.fillText(stampText, ix + 22 + 17, iy + ih - 33);

      const chipText = t.result.liveCamera;
      const cw = ctx.measureText(chipText).width + 34;
      ctx.fillStyle = 'rgba(28,27,24,0.74)';
      roundRectPath(ctx, ix + iw - cw - 22, iy + 22, cw, 42, 21);
      ctx.fill();
      ctx.fillStyle = CARD;
      ctx.textAlign = 'left';
      ctx.fillText(chipText, ix + iw - cw - 22 + 17, iy + 22 + 29);

      // meta line
      let y = iy + ih + 56;
      ctx.textAlign = 'left';
      ctx.font = `700 25px ${sans}`;
      ctx.fillStyle = ACCENT;
      const typeText = metaType.toUpperCase();
      ctx.fillText(typeText, ix, y);
      const typeW = ctx.measureText(typeText).width;
      const genderText = `· ${metaGender.toUpperCase()}`;
      ctx.fillStyle = FAINT;
      ctx.font = `600 25px ${sans}`;
      ctx.fillText(genderText, ix + typeW + 14, y);
      if (isDemo) {
        const genderW = ctx.measureText(genderText).width;
        const label = t.result.demoTag.toUpperCase();
        ctx.font = `700 20px ${sans}`;
        const dw = ctx.measureText(label).width + 20;
        const dx = ix + typeW + 14 + genderW + 16;
        ctx.fillStyle = '#EFECE5';
        roundRectPath(ctx, dx, y - 24, dw, 32, 7);
        ctx.fill();
        ctx.fillStyle = '#6B665D';
        ctx.fillText(label, dx + 10, y);
      }

      // quote label
      y += 52;
      ctx.font = `700 19px ${sans}`;
      ctx.fillStyle = ACCENT;
      ctx.fillText(t.result.quoteLabel.toUpperCase(), ix, y);

      // quote (shrink to 38px if it needs more than 3 lines)
      let qFont = 46;
      let qLineH = 58;
      ctx.font = `italic 500 ${qFont}px ${serif}`;
      let qLines = wrapLines(ctx, `“${quote}”`, iw);
      if (qLines.length > 3) {
        qFont = 38;
        qLineH = 50;
        ctx.font = `italic 500 ${qFont}px ${serif}`;
        qLines = wrapLines(ctx, `“${quote}”`, iw);
        qLines = qLines.slice(0, 5);
      }
      y += 44;
      ctx.fillStyle = INK;
      for (const ln of qLines) {
        ctx.fillText(ln, ix, y + qFont * 0.8);
        y += qLineH;
      }

      // divider
      y += 4;
      ctx.fillStyle = '#EFEBE2';
      ctx.fillRect(ix, y, iw, 2);
      y += 38;

      // metrics — three columns
      const cols = [ix, ix + 304, ix + 608];
      const vals = [metrics.top, metrics.picked, metrics.matches];
      const lbls = [metrics.topLabel, metrics.pickedLabel, metrics.matchesLabel];
      for (let i = 0; i < 3; i += 1) {
        ctx.textAlign = 'left';
        ctx.font = `700 ${vals[i].length > 9 ? 44 : 56}px ${sans}`;
        ctx.fillStyle = i === 0 ? ACCENT : INK;
        ctx.fillText(vals[i], cols[i], y + 50);
        ctx.font = `500 21px ${sans}`;
        ctx.fillStyle = '#8A8377';
        ctx.fillText(lbls[i], cols[i], y + 88);
      }
      y += 126;

      // country strip
      if (countryLine) {
        ctx.fillStyle = '#F7F4EE';
        roundRectPath(ctx, ix, y, iw, 60, 18);
        ctx.fill();
        ctx.font = `500 21px ${sans}`;
        ctx.fillStyle = '#5C574E';
        ctx.textAlign = 'left';
        ctx.fillText(t.result.resonant, ix + 24, y + 38);
        ctx.font = `700 21px ${sans}`;
        ctx.fillStyle = INK;
        ctx.textAlign = 'right';
        ctx.fillText(countryLine, ix + iw - 24, y + 38);
      }

      // footer url
      ctx.textAlign = 'center';
      ctx.font = `600 25px ${sans}`;
      ctx.fillStyle = MUTE;
      ctx.fillText(`dearhand.com/h/${code}`, W / 2, 1298);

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
      <div className="dhw-btnrow">
        <Link href="/" className="dhw-btn-ghost">
          {t.result.voteNow}
        </Link>
        <button type="button" className="dhw-btn-dark" onClick={() => void saveStory()} disabled={saving}>
          <DownloadIcon />
          <span style={{ marginLeft: 6 }}>{saving ? t.common.loading : t.result.saveStory}</span>
        </button>
      </div>

      <div className="dhw-saveline">
        <span className="dhw-saveline-main">
          <strong>dearhand.com/h/{code}</strong>
        </span>
        <span className="dhw-saveline-right">
          <button type="button" className="dhw-textlink" onClick={() => void copyLink()}>
            <CopyIcon />
            {copied ? t.result.copied : t.result.copyLink}
          </button>
          <button type="button" className={`dhw-textlink ${hasToken ? 'danger' : 'muted'}`} onClick={askDelete}>
            {t.result.deleteLabel}
          </button>
        </span>
      </div>
      <div className="dhw-saveline" style={{ marginTop: 6, justifyContent: 'space-between' }}>
        <span className="dhw-saveline-main" style={{ fontSize: 10.5 }}>
          {t.result.deleteAnytime}
        </span>
        {/* FUTURE (Google Auth): when Google sign-in ships, restore a working “Save w/ Google” button
            here. The dictionary keys result.saveGoogle / result.saveGoogleSoon are kept for that;
            the placeholder toast was removed so the card never shows a dead button. */}
        <span className="dhw-saveline-main" style={{ fontSize: 10.5 }}>
          {t.result.bookmarkHint}
        </span>
      </div>

      {/* delete confirmation */}
      {deleteOpen && (
        <div className="dhw-mask" role="dialog" aria-modal="true" aria-label={t.result.deleteTitle} onClick={() => setDeleteOpen(false)}>
          <div className="dhw-sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{t.result.deleteTitle}</h3>
            <p>{t.result.deleteBody}</p>
            <div className="dhw-sheet-actions">
              <button type="button" className="dhw-btn-ghost" onClick={() => setDeleteOpen(false)}>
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
              <a className="dhw-btn-ghost" href={preview} download={`dearhand-${code}.png`}>
                {t.result.saveStory}
              </a>
              <button type="button" className="dhw-btn-dark" onClick={() => setPreview(null)}>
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
