import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { UploadExperience } from '@/components/gallery/UploadExperience';
import { COOKIE_VID, GALLERY } from '@/lib/gallery/config';
import { storeMode } from '@/lib/gallery/db';
import { getDict, type Locale } from '@/lib/gallery/i18n';
import { fetchInternalJson } from '@/lib/gallery/server-api';
import { getServerCountry, getServerLocale } from '@/lib/gallery/server-locale';
import { isValidVid } from '@/lib/gallery/server-cookies';
import { getProgress, markSessionRef } from '@/lib/gallery/service';
import type { Progress } from '@/lib/gallery/types';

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

/** Screen 3 — live-camera-only capture + 5 required items + 18+/19+ confirmation + 3-check Vision AI + warm note. */
export default async function UploadPage({ searchParams }: { searchParams?: { ref?: string } }) {
  const locale = getServerLocale();
  const t = getDict(locale);
  const vidRaw = cookies().get(COOKIE_VID)?.value;
  const vid = isValidVid(vidRaw) ? vidRaw : null;
  const refParam = typeof searchParams?.ref === 'string' ? searchParams.ref.slice(0, 40) : null;

  // Mock store on serverless keeps the votes in the API function only — read the gate there.
  // (Supabase mode shares one database, so the page keeps reading it directly.)
  const api = storeMode() === 'mock' && vid
    ? await fetchInternalJson<{ progress?: Progress }>(
        refParam ? `/api/session?ref=${encodeURIComponent(refParam)}` : '/api/session',
        vid,
      )
    : null;
  let progress: Progress;
  if (api?.progress) {
    progress = api.progress;
  } else {
    if (vid && refParam) await markSessionRef(vid, refParam);
    progress = await getProgress(vid);
  }
  const initialCountry = getServerCountry(locale);

  return (
    <UploadExperience
      locale={locale}
      t={t}
      threshold={progress.unlockThreshold}
      votedCount={progress.votedCount}
      unlocked={progress.unlocked || GALLERY.unlockThreshold <= 0}
      initialCountry={initialCountry}
      refCode={vid ? null : refParam}
    />
  );
}
