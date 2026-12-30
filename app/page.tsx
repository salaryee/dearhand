import { redirect } from 'next/navigation';
import { HomeExperience } from '@/components/gallery/HomeExperience';
import { getDict } from '@/lib/gallery/i18n';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { getGlobalParticipation } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * First-visit home screen (TDS v2 one-screen landing).
 * Shared links (`/?ref=...`) skip the home and go straight to the blind duel at `/play?ref=...`.
 */
export default async function HomePage({ searchParams }: { searchParams?: { ref?: string | string[] } }) {
  const refRaw = Array.isArray(searchParams?.ref) ? searchParams?.ref[0] : searchParams?.ref;
  const refParam = typeof refRaw === 'string' ? refRaw.slice(0, 40) : null;
  if (refParam) redirect(`/play?ref=${encodeURIComponent(refParam)}`);

  const locale = getServerLocale();
  const t = getDict(locale);
  const participation = await getGlobalParticipation();
  // Match the mockup's `6개국` while fewer than 3 countries are live and the counter is hidden.
  const countryCount = participation?.totalCountries ?? 6;

  return <HomeExperience locale={locale} t={t} countryCount={countryCount} />;
}
