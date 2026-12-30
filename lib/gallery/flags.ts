/**
 * Mini country flags for the global participation strip.
 * SVGs are vendored from flag-icons (MIT — see public/flags/4x3/LICENSE.flag-icons.txt) and served
 * from /flags/4x3/. Emoji flags are never used: they render as broken letter pairs on Windows.
 */
const KNOWN = new Set([
  'ad', 'ae', 'ar', 'at', 'au', 'be', 'br', 'ca', 'ch', 'cl', 'cn', 'co', 'cz', 'de', 'dk', 'eg',
  'es', 'fi', 'fr', 'gb', 'gr', 'hk', 'hu', 'id', 'ie', 'il', 'in', 'it', 'jp', 'ke', 'kr', 'mx',
  'my', 'nl', 'no', 'nz', 'pe', 'ph', 'pl', 'pt', 'ro', 'sa', 'se', 'sg', 'th', 'tr', 'tw', 'us',
  'vn', 'za', 'ng',
]);

/** `/flags/4x3/kr.svg`, or the neutral `xx` placeholder for an unknown/missing country code. */
export function flagSrc(country: string): string {
  const c = (country || '').toLowerCase();
  return `/flags/4x3/${KNOWN.has(c) ? c : 'xx'}.svg`;
}
