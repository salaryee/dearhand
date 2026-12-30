import { cookies } from 'next/headers';
import { BattleExperience } from '@/components/gallery/BattleExperience';
import { COOKIE_VID } from '@/lib/gallery/config';
import { getDict } from '@/lib/gallery/i18n';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { isValidVid } from '@/lib/gallery/server-cookies';
import { getPair, getProgress } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

/**
 * Screen 1 & 2 — blind 1:1 hand-back duel (no login).
 * Same-gender pairs only; one tap reveals identity + the warm note, 10 votes unlock upload.
 */
export default async function BattlePage() {
  const locale = getServerLocale();
  const t = getDict(locale);
  const vidRaw = cookies().get(COOKIE_VID)?.value;
  const vid = isValidVid(vidRaw) ? vidRaw : null;

  const [pair, progress] = await Promise.all([getPair(vid, []), getProgress(vid)]);

  return <BattleExperience locale={locale} t={t} initialPair={pair} initialProgress={progress} />;
}
