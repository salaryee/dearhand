import type { Metadata } from 'next';
import Link from 'next/link';
import { LanguageSwitcher } from '@/components/gallery/LanguageSwitcher';
import { RankBoard } from '@/components/gallery/RankBoard';
import { Wordmark } from '@/components/gallery/icons';
import { getDict } from '@/lib/gallery/i18n';
import { buildRankBoard } from '@/lib/gallery/leagues';
import { getServerLocale } from '@/lib/gallery/server-locale';
import { getLeagueInputs } from '@/lib/gallery/service';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = getServerLocale();
  const t = getDict(locale);
  return {
    title: t.league.boardTitle,
    description: t.league.boardSub,
    alternates: { canonical: '/rank' },
    openGraph: { url: '/rank', title: `${t.league.boardTitle} — DearHand`, description: t.league.boardSub },
  };
}

/**
 * B안 — 「다중 리그 랭킹 보드」 (/rank).
 * All standings are computed from active real hands + their real votes only (`getLeagueInputs`,
 * demo rows excluded). The board lists the leagues that are open (>= 10 hands) and, honestly,
 * the ones that are not yet (`미국 20대 · 4장 더 모이면 오픈`).
 */
export default async function RankPage() {
  const locale = getServerLocale();
  const t = getDict(locale);
  const { hands, votes } = await getLeagueInputs();
  const view = buildRankBoard(hands, votes, locale, t);

  return (
    <div className="dhw dhg dhg-rankpage">
      <header className="dhw-top">
        <Link href="/" aria-label={t.common.wordmark}>
          <Wordmark className="dhw-word" />
        </Link>
        <div className="dhw-top-right">
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>
      <div className="dhg-main dhg-rank-main">
        <RankBoard view={view} t={t} locale={locale} />
      </div>
    </div>
  );
}
