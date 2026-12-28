'use client';

import { useEffect, useState } from 'react';
import { V41Icon } from './icons';
import {
  LOUNGE_TODAY_QUESTION,
  LOUNGE_VOTE_STORAGE_KEY,
  type LoungeVoteOptionId,
} from '@/lib/lounge';

function kstDateKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/**
 * 오늘의 한 줄 질문 — 1탭 투표.
 * 결과 수치·성비·인원은 절대 만들지 않고, 내 선택만 이 기기에 저장한다.
 */
export function DailyVote() {
  const [choice, setChoice] = useState<LoungeVoteOptionId | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOUNGE_VOTE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { date?: string; choice?: string };
      if (
        parsed.date === kstDateKey() &&
        (parsed.choice === 'quiet' || parsed.choice === 'busy')
      ) {
        setChoice(parsed.choice);
        setSaved(true);
      }
    } catch {
      /* 저장소를 못 쓰는 브라우저에서도 화면은 그대로 동작 */
    }
  }, []);

  const pick = (id: LoungeVoteOptionId) => {
    setChoice(id);
    setSaved(true);
    try {
      localStorage.setItem(
        LOUNGE_VOTE_STORAGE_KEY,
        JSON.stringify({ date: kstDateKey(), choice: id }),
      );
    } catch {
      /* noop */
    }
  };

  return (
    <div className="ln-vote-wrap">
      <p className="ln-q" id="ln-today-q">
        {LOUNGE_TODAY_QUESTION.text}
      </p>
      <div className="ln-vote" role="group" aria-labelledby="ln-today-q">
        {LOUNGE_TODAY_QUESTION.options.map((opt) => {
          const on = choice === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              className={`ln-opt${on ? ' on' : ''}`}
              aria-pressed={on}
              onClick={() => pick(opt.id)}
            >
              <span>{opt.label}</span>
              {on && (
                <span className="ln-opt-check" aria-hidden="true">
                  <V41Icon name="check" size={13} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="ln-vote-note" aria-live="polite">
        {saved
          ? '오늘의 선택을 저장했어요. 내일 새 질문으로 다시 물어볼게요.'
          : '한 번 눌러 오늘의 선택을 남겨 주세요. 결과는 참여자가 모이면 공개해요.'}
      </p>
    </div>
  );
}
