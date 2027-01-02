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
  // Deleted hand — if this device remembered it as "내 손", drop it so home falls back cleanly.
  // (JSON string keeps the code literal safe; `<` is escaped so it can never close the tag.)
  const codeJson = JSON.stringify(code).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, follow">
<title>${title} · DearHand</title>
<style>
  @font-face { font-family: 'Pretendard'; src: url('/fonts/PretendardVariable.woff2') format('woff2'); font-weight: 45 920; font-display: swap; }
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #FFFFFF; color: #191F28; font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Hiragino Sans', 'PingFang TC', sans-serif; font-size: 15px; letter-spacing: -0.015em; -webkit-font-smoothing: antialiased; word-break: keep-all; }
  .wrap { max-width: 430px; margin: 0 auto; min-height: 100vh; padding: 0 20px 32px; display: flex; flex-direction: column; }
  .top { height: 54px; display: flex; align-items: center; justify-content: space-between; }
  .word { font-weight: 800; font-size: 19px; letter-spacing: -0.03em; color: #191F28; text-decoration: none; }
  .word span { color: #3182F6; }
  .edition { font-size: 11px; font-weight: 700; letter-spacing: 0.03em; color: #8B95A1; }
  .card { margin: auto 0; padding: 40px 8px; text-align: center; }
  .code { display: inline-block; margin-bottom: 14px; padding: 6px 12px; border-radius: 999px; background: #E8F3FF; color: #1B64DA; font-size: 12px; font-weight: 700; }
  .card h1 { font-size: 22px; font-weight: 800; line-height: 1.3; letter-spacing: -0.03em; margin: 0 0 10px; color: #191F28; }
  .card p { font-size: 14px; line-height: 1.6; color: #6B7684; margin: 0 auto 22px; max-width: 280px; }
  .cta { display: inline-flex; align-items: center; justify-content: center; min-width: 220px; height: 54px; padding: 0 22px; border-radius: 16px; background: #3182F6; color: #FFFFFF; font-size: 16px; font-weight: 700; letter-spacing: -0.02em; text-decoration: none; }
  .foot { text-align: center; font-size: 10px; color: #B0B8C1; margin-top: 24px; }
  .foot a { color: #B0B8C1; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <a class="word" href="/">Dear<span>Hand</span></a>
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
  <script>try{if(localStorage.getItem('dearhand_my_hand_code')===${codeJson})localStorage.removeItem('dearhand_my_hand_code')}catch(e){}</script>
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
