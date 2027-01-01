import { redirect } from 'next/navigation';
import { HomeExperience } from '@/components/gallery/HomeExperience';
import { getDict } from '@/lib/gallery/i18n';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { getHomeSnapshot } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * First-visit home screen (TDS v3 one-screen landing, real-only launch).
 * Core value: your hand back's first impression, read by AI right away → `/upload`.
 * The server snapshot carries the 1-line participation flag capsule (real hands only) and
 * the 10-photo gate progress for the secondary `1:1 비교` link (`1:1 비교 · {n}/10`).
 * Shared links (`/?ref=...`) skip the home and go straight to `/play?ref=...`.
 */
export default async function HomePage({ searchParams }: { searchParams?: { ref?: string | string[] } }) {
  const refRaw = Array.isArray(searchParams?.ref) ? searchParams?.ref[0] : searchParams?.ref;
  const refParam = typeof refRaw === 'string' ? refRaw.slice(0, 40) : null;
  if (refParam) redirect(`/play?ref=${encodeURIComponent(refParam)}`);

  const locale = getServerLocale();
  const t = getDict(locale);
  const snapshot = await getHomeSnapshot();

  return <HomeExperience locale={locale} t={t} snapshot={snapshot} />;
}
