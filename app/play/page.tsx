import { cookies } from 'next/headers';
import { BattleExperience } from '@/components/gallery/BattleExperience';
import { COOKIE_VID, GALLERY } from '@/lib/gallery/config';
import { getDict } from '@/lib/gallery/i18n';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { isValidVid } from '@/lib/gallery/server-cookies';
import { getPlayState, getProgress, markSessionRef } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * Screen 1 & 2 — blind 1:1 hand-back duel (no login), real hands only.
 *
 * Real-only launch gate: a gender opens the duel only once it has
 * `MIN_REAL_HANDS_PER_GENDER` (10) active real hands (`isDemo === false`). While closed the
 * screen shows `아직 비교할 사진이 부족해요` + `현재 {n}/10` and a direct `내 손등 올리기` → `/upload`
 * (no 3-vote barrier). Once a gender is open, the existing loop (3 votes → unlock, 5 daily
 * votes → +10 guaranteed showings) runs as before.
 */
export default async function PlayPage({ searchParams }: { searchParams?: { ref?: string } }) {
  const locale = getServerLocale();
  const t = getDict(locale);
  const vidRaw = cookies().get(COOKIE_VID)?.value;
  const vid = isValidVid(vidRaw) ? vidRaw : null;
  const refParam = typeof searchParams?.ref === 'string' ? searchParams.ref.slice(0, 40) : null;

  // Existing session arriving via ?ref= → remember the shared-link source before progress is read.
  if (vid && refParam) await markSessionRef(vid, refParam);

  const [{ pair, gate }, progress] = await Promise.all([getPlayState(vid, []), getProgress(vid)]);

  return (
    <BattleExperience
      locale={locale}
      t={t}
      initialPair={pair}
      initialProgress={progress}
      gate={gate}
      refParam={refParam}
      minPicks={GALLERY.minOppVotesForPick}
    />
  );
}
