import { redirect } from 'next/navigation';
import { HomeExperience } from '@/components/gallery/HomeExperience';
import { getDict } from '@/lib/gallery/i18n';
import { getServerLocale } from '@/lib/gallery/server-locale';

export const dynamic = 'force-dynamic';

/**
 * First-visit home screen (TDS v2 one-screen landing, real-only launch).
 * Core value: your hand back’s first impression, read by AI right away → `/upload`.
 * Shared links (`/?ref=...`) skip the home and go straight to `/play?ref=...`.
 */
export default async function HomePage({ searchParams }: { searchParams?: { ref?: string | string[] } }) {
  const refRaw = Array.isArray(searchParams?.ref) ? searchParams?.ref[0] : searchParams?.ref;
  const refParam = typeof refRaw === 'string' ? refRaw.slice(0, 40) : null;
  if (refParam) redirect(`/play?ref=${encodeURIComponent(refParam)}`);

  const locale = getServerLocale();
  const t = getDict(locale);

  return <HomeExperience locale={locale} t={t} />;
}
