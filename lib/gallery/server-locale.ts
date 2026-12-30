import { cookies, headers } from 'next/headers';
import { COOKIE_LANG } from './config';
import { detectLocale, isLocaleCode, type Locale } from './i18n';

/** Locale for this request: explicit switch cookie → Accept-Language → en */
export function getServerLocale(): Locale {
  const cookie = cookies().get(COOKIE_LANG)?.value;
  if (isLocaleCode(cookie)) return cookie;
  return detectLocale(headers().get('accept-language'));
}

/** Best-effort country for the upload form default (never required, always changeable) */
export function getServerCountry(locale: Locale): string {
  const h = headers();
  const ipCountry = h.get('x-vercel-ip-country');
  if (ipCountry && /^[A-Za-z]{2}$/.test(ipCountry)) return ipCountry.toUpperCase();
  const al = h.get('accept-language') ?? '';
  const m = al.match(/[a-z]{2,3}[-_]([a-z]{2})\b/i);
  if (m) return m[1].toUpperCase();
  switch (locale) {
    case 'ko':
      return 'KR';
    case 'ja':
      return 'JP';
    case 'es':
      return 'ES';
    case 'zh-TW':
      return 'TW';
    default:
      return 'US';
  }
}
