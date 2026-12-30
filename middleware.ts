/**
 * /h/[code] status guard — deleted archive codes answer HTTP 410 Gone.
 * Next.js App Router pages can only emit 404 (notFound) themselves, so middleware checks the
 * hand's public state through the internal status route and returns a small standalone 410 page.
 * Active/hidden/unknown codes pass straight through (hidden/unknown render the 404 card in the page).
 */
import { NextResponse, type NextRequest } from 'next/server';
import { detectLocale, getDict, isLocaleCode, type Locale } from './lib/gallery/i18n';

export const config = {
  matcher: ['/h/:code*'],
};

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function goneHtml(code: string, locale: Locale): string {
  const t = getDict(locale);
  const title = esc(t.result.notFoundTitle);
  const body = esc(t.result.notFoundBody);
  const cta = esc(t.result.notFoundCta);
  const privacy = esc(t.common.privacyLabel);
  const lang = locale === 'zh-TW' ? 'zh-Hant-TW' : locale;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, follow">
<title>${title} · DearHand</title>
<style>
  @font-face { font-family: 'Cormorant Garamond'; src: url('/fonts/gallery/cormorant-garamond-latin.woff2') format('woff2'); font-weight: 500 700; font-style: normal; font-display: swap; }
  @font-face { font-family: 'Inter'; src: url('/fonts/gallery/inter-latin.woff2') format('woff2'); font-weight: 400 800; font-style: normal; font-display: swap; }
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #F6F4EF; color: #1C1B18; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Hiragino Sans', 'PingFang TC', 'Noto Sans KR', sans-serif; -webkit-font-smoothing: antialiased; }
  .wrap { max-width: 430px; margin: 0 auto; min-height: 100vh; padding: 26px 18px 40px; display: flex; flex-direction: column; }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .word { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 600; font-size: 22px; letter-spacing: -0.01em; color: #1C1B18; text-decoration: none; }
  .edition { font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: #8A8377; }
  .card { margin: auto 0; padding: 44px 22px; text-align: center; }
  .card h1 { font-family: 'Cormorant Garamond', Georgia, 'Noto Serif KR', 'Hiragino Mincho ProN', 'Songti TC', serif; font-size: 25px; font-weight: 600; line-height: 1.15; margin: 0 0 10px; }
  .card p { font-size: 12.5px; line-height: 1.6; color: #6F6A60; margin: 0 auto 20px; max-width: 280px; }
  .cta { display: inline-flex; align-items: center; justify-content: center; min-width: 220px; height: 46px; padding: 0 20px; border-radius: 12px; background: #1C1B18; color: #FFFDF9; font-size: 13px; font-weight: 700; text-decoration: none; }
  .foot { text-align: center; font-size: 10px; color: #9A9387; margin-top: 24px; }
  .foot a { color: #9A9387; }
  .code { font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: #B4653E; font-weight: 700; margin-bottom: 10px; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <a class="word" href="/">DearHand</a>
      <span class="edition">410 · ${esc(code.toUpperCase())}</span>
    </div>
    <div class="card">
      <div class="code">#${esc(code.toUpperCase())} · 410 Gone</div>
      <h1>${title}</h1>
      <p>${body}</p>
      <a class="cta" href="/">${cta}</a>
    </div>
    <p class="foot">${privacy}: <a href="mailto:privacy@dearhand.com">privacy@dearhand.com</a></p>
  </div>
</body>
</html>`;
}

export async function middleware(req: NextRequest) {
  // Client-side navigations (RSC / prefetch) let the page handle notFound() itself.
  if (req.headers.get('rsc') === '1' || req.headers.get('next-router-prefetch') === '1') {
    return NextResponse.next();
  }
  const m = req.nextUrl.pathname.match(/^\/h\/([^/]+)\/?$/);
  if (!m) return NextResponse.next();
  const code = decodeURIComponent(m[1]);
  let state: string | null = null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 1500);
  try {
    const target = new URL(`/api/hands/${encodeURIComponent(code)}`, req.nextUrl.origin);
    // Local `next start` binds localhost — the edge sandbox cannot always resolve that name.
    if (target.hostname === 'localhost') target.hostname = '127.0.0.1';
    const res = await fetch(target, {
      cache: 'no-store',
      signal: ctrl.signal,
    });
    if (res.ok) {
      const data = (await res.json()) as { state?: string };
      state = data?.state ?? null;
    }
  } catch {
    // fail open: the page still renders the 404 card for non-active codes
  } finally {
    clearTimeout(timer);
  }
  if (state === 'deleted') {
    const cookieLang = req.cookies.get('dh_lang')?.value;
    const locale: Locale = isLocaleCode(cookieLang) ? cookieLang : detectLocale(req.headers.get('accept-language'));
    return new NextResponse(goneHtml(code, locale), {
      status: 410,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex, follow',
      },
    });
  }
  return NextResponse.next();
}
