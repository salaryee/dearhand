'use client';

import { useEffect, useState } from 'react';
import { fmt, type Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';

function formatLeft(ms: number, locale: Locale): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (locale === 'ko') return h > 0 ? `${h}시간 ${m}분` : `${m}분`;
  if (locale === 'ja') return h > 0 ? `${h}時間${m}分` : `${m}分`;
  if (locale === 'zh-TW') return h > 0 ? `${h}小時${m}分` : `${m}분`;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

type Props = {
  t: Dict;
  locale: Locale;
  dailyVotes: number;
  boostDailyVotes: number;
  /** the card's own hand boost (ISO) — active while in the future */
  boostUntil: string | null;
};

export function BoostCard({ t, locale, dailyVotes, boostDailyVotes, boostUntil }: Props) {
  const [now, setNow] = useState<number>(() => Date.now());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const untilMs = boostUntil ? new Date(boostUntil).getTime() : 0;
  const active = untilMs > now;
  const done = Math.min(dailyVotes, boostDailyVotes);

  return (
    <div className="dhw-boost">
      <div>
        <div className="dhw-boost-t">{t.result.boostTitle}</div>
        <div className="dhw-boost-s">{t.result.boostSub}</div>
      </div>
      {active ? (
        <span className="dhw-boost-pill on">{fmt(t.result.boostActive, { t: mounted ? formatLeft(untilMs - now, locale) : '24h' })}</span>
      ) : (
        <span className="dhw-boost-pill">{fmt(t.result.boostPill, { n: done })}</span>
      )}
    </div>
  );
}
