import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { UploadExperience } from '@/components/gallery/UploadExperience';
import { COOKIE_VID } from '@/lib/gallery/config';
import { getDict, type Locale } from '@/lib/gallery/i18n';
import { getServerCountry, getServerLocale } from '@/lib/gallery/server-locale';
import { isValidVid } from '@/lib/gallery/server-cookies';
import { markSessionRef } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

const TITLES: Record<Locale, string> = {
  en: 'Show your hand',
  ko: '내 손등 올리기',
  ja: '手の甲を載せる',
  es: 'Sube tu mano',
  'zh-TW': '上傳你的手',
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = getServerLocale();
  return {
    title: TITLES[locale] ?? TITLES.en,
    alternates: { canonical: '/upload' },
    robots: { index: false, follow: true },
  };
}

/**
 * Real-only launch: `/upload` is open directly — no 3-vote barrier. The AI first-impression
 * report (nickname · one-line impression · keywords · mood balance) is issued the moment a
 * real hand back is photographed, even while there are 0 hands to compare against.
 */
export default async function UploadPage({ searchParams }: { searchParams?: { ref?: string } }) {
  const locale = getServerLocale();
  const t = getDict(locale);
  const vidRaw = cookies().get(COOKIE_VID)?.value;
  const vid = isValidVid(vidRaw) ? vidRaw : null;
  const refParam = typeof searchParams?.ref === 'string' ? searchParams.ref.slice(0, 40) : null;

  // Existing session arriving via ?ref= → remember the shared-link source on the session.
  if (vid && refParam) await markSessionRef(vid, refParam);
  const initialCountry = getServerCountry(locale);

  return (
    <UploadExperience
      locale={locale}
      t={t}
      initialCountry={initialCountry}
      refCode={vid ? null : refParam}
    />
  );
}
