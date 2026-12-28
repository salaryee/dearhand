'use client';

import { useEffect, useState } from 'react';
import { LOUNGE_OPEN_MS } from '@/lib/lounge';

type Parts = { days: number; hours: number; minutes: number; seconds: number; done: boolean };

function getParts(now: number): Parts {
  const diff = Math.max(0, LOUNGE_OPEN_MS - now);
  const total = Math.floor(diff / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    done: diff <= 0,
  };
}

const UNITS = [
  ['days', '일'],
  ['hours', '시간'],
  ['minutes', '분'],
  ['seconds', '초'],
] as const;

/** 2027-01-15(금) 22:00 오픈까지 남은 시간 (브라우저 기준, 1초마다 갱신) */
export function Countdown() {
  const [parts, setParts] = useState<Parts | null>(null);

  useEffect(() => {
    const tick = () => setParts(getParts(Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (parts?.done) {
    return <p className="ln-cd-done">1기 오픈했어요</p>;
  }

  const nums = parts
    ? { days: parts.days, hours: parts.hours, minutes: parts.minutes, seconds: parts.seconds }
    : null;

  return (
    <div
      className="ln-cd"
      role="timer"
      aria-label={
        parts
          ? `1기 오픈까지 ${parts.days}일 ${parts.hours}시간 ${parts.minutes}분`
          : '1기 오픈 카운트다운'
      }
    >
      {UNITS.map(([key, unit]) => (
        <div className="ln-cd-cell" key={key}>
          <span className="ln-cd-num">{nums ? String(nums[key]).padStart(2, '0') : '--'}</span>
          <span className="ln-cd-unit">{unit}</span>
        </div>
      ))}
    </div>
  );
}
