'use client';

import { useCallback, useEffect, useState } from 'react';
import { V41Icon } from './icons';
import { LOUNGE_OPEN_TEXT } from '@/lib/lounge';

/**
 * `1기 참여하기` 단일 주 버튼 + 안내 바텀시트.
 * v4.1 1단계는 실제 가입 서버 연결 전이므로, 가짜 대기 번호 없이
 * 오픈 일시와 "사전 등록 준비 중"임을 솔직하게 안내만 한다.
 */
export function JoinCta({
  label = '1기 참여하기',
  className = 'btn-coral',
}: {
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close]);

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {label}
      </button>

      {open && (
        <div className="v41-modal" role="dialog" aria-modal="true" aria-labelledby="v41-join-title">
          <button type="button" className="v41-modal-scrim" aria-label="닫기" onClick={close} />
          <div className="v41-modal-panel">
            <div className="v41-grab" aria-hidden="true" />
            <button type="button" className="v41-modal-x" aria-label="닫기" onClick={close}>
              <V41Icon name="close" size={18} />
            </button>

            <span className="v41-modal-kicker">
              <V41Icon name="calendar" size={14} />
              {LOUNGE_OPEN_TEXT} 오픈 · 사전 등록 준비 중
            </span>
            <h2 id="v41-join-title" className="v41-modal-title">
              1기 참여는
              <br />
              2027년 1월 15일(금) 밤 10시에 열려요
            </h2>
            <p className="v41-modal-desc">
              지금은 실제 가입 서버를 연결하기 전이에요. 오픈 당일 이 화면에서 바로 1기 참여를 받을게요.
            </p>

            <div className="v41-modal-note">
              <V41Icon name="shieldCheck" size={16} />
              <p>회사 메일은 재직 확인에 한 번만 쓰고, 회사명은 끝까지 비공개예요.</p>
            </div>

            <button type="button" className="btn-coral" onClick={close}>
              확인
            </button>
          </div>
        </div>
      )}
    </>
  );
}
