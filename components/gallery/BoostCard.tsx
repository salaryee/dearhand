'use client';

import { fmt, type Dict } from '@/lib/gallery/i18n';

type Props = {
  t: Dict;
  dailyVotes: number;
  boostDailyVotes: number;
  /** own hand's remaining guaranteed priority-match exposures (+10 per 5-vote day) */
  guaranteedRemaining: number;
};

/**
 * Concrete boost reward: "Vote 5 today = +10 guaranteed matches".
 * Each guaranteed exposure is consumed one by one when the hand is placed in a duel.
 */
export function BoostCard({ t, dailyVotes, boostDailyVotes, guaranteedRemaining }: Props) {
  const done = Math.min(dailyVotes, boostDailyVotes);

  return (
    <div className="dhw-boost">
      <div>
        <div className="dhw-boost-t">{t.result.boostTitle}</div>
        <div className="dhw-boost-s">{t.result.boostSub}</div>
      </div>
      {guaranteedRemaining > 0 ? (
        <span className="dhw-boost-pill on">{fmt(t.result.boostActive, { r: guaranteedRemaining })}</span>
      ) : (
        <span className="dhw-boost-pill">{fmt(t.result.boostPill, { n: done })}</span>
      )}
    </div>
  );
}
