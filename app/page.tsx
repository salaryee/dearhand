import { cookies } from 'next/headers';
import { BattleExperience } from '@/components/gallery/BattleExperience';
import { COOKIE_VID, GALLERY } from '@/lib/gallery/config';
import { getDict } from '@/lib/gallery/i18n';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { isValidVid } from '@/lib/gallery/server-cookies';
import { getGlobalParticipation, getPair, getProgress, markSessionRef } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * Screen 1 & 2 — blind 1:1 hand-back duel (no login).
 * Same-gender pairs only; one tap reveals identity + the warm note, 3 votes unlock upload
 * (only 1 vote when the visitor arrived through a shared link, `?ref=...`).
 */
export default async function BattlePage({ searchParams }: { searchParams?: { ref?: string } }) {
  const locale = getServerLocale();
  const t = getDict(locale);
  const vidRaw = cookies().get(COOKIE_VID)?.value;
  const vid = isValidVid(vidRaw) ? vidRaw : null;
  const refParam = typeof searchParams?.ref === 'string' ? searchParams.ref.slice(0, 40) : null;

  // Existing session arriving via ?ref= → remember the shared-link source before progress is read.
  if (vid && refParam) await markSessionRef(vid, refParam);

  const [pair, progress, participation] = await Promise.all([getPair(vid, []), getProgress(vid), getGlobalParticipation()]);

  return (
    <BattleExperience
      locale={locale}
      t={t}
      initialPair={pair}
      initialProgress={progress}
      refParam={refParam}
      participation={participation}
      minPicks={GALLERY.minOppVotesForPick}
    />
  );
}
