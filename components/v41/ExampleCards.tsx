'use client';

import { useEffect, useRef, useState } from 'react';
import { V41Icon } from './icons';

type ExampleCard = {
  id: string;
  region: string;
  birth: string;
  verify: string;
  hand: string;
  handAlt: string;
  handPosition: string;
  handFlip?: boolean;
  answer: string;
  answerAlt: string;
  answerPosition: string;
  chips: string[];
};

/** 실제 프로필과 같은 형식의 예시 카드 3장 (회사명 · 직무 · 세부 주소 · 얼굴 없음) */
export const LANDING_EXAMPLES: ExampleCard[] = [
  {
    id: 'seoul-94',
    region: '서울',
    birth: '94년생',
    verify: '법인 10인+ 확인',
    hand: '/images/hand-hero.webp',
    handAlt: '카페 테이블 위에 놓인 손등 사진 예시',
    handPosition: '50% 46%',
    answer: '/images/answer-me.webp',
    answerAlt: '손글씨로 쓴 답변 사진 예시',
    answerPosition: '50% 50%',
    chips: ['조용한 카페', '주말 러닝', '비흡연'],
  },
  {
    id: 'gyeonggi-92',
    region: '경기',
    birth: '92년생',
    verify: '법인 10인+ 확인',
    hand: '/images/hand-user.webp',
    handAlt: '책상 위에 놓인 손등 사진 예시',
    handPosition: '50% 50%',
    answer: '/images/answer-main.webp',
    answerAlt: '손글씨로 쓴 답변 사진 예시',
    answerPosition: '50% 50%',
    chips: ['전시·산책', '와인 한 잔', '아침형'],
  },
  {
    id: 'incheon-96',
    region: '인천',
    birth: '96년생',
    verify: '법인 10인+ 확인',
    hand: '/images/hand-hero.webp',
    handAlt: '손목과 손등을 가까이 담은 사진 예시',
    handPosition: '50% 72%',
    handFlip: true,
    answer: '/images/answer-thumb.webp',
    answerAlt: '손글씨로 쓴 답변 사진 예시',
    answerPosition: '50% 44%',
    chips: ['홈카페', '강아지 좋아요', '계획형'],
  },
];

const CARD_GAP = 10;

export function ExampleCards() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onScroll = () => {
      const card = el.querySelector<HTMLElement>('.ex-card');
      if (!card) return;
      const step = card.offsetWidth + CARD_GAP;
      const next = Math.min(
        LANDING_EXAMPLES.length - 1,
        Math.max(0, Math.round(el.scrollLeft / step)),
      );
      setActive(next);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <section className="ld-cards" aria-roledescription="carousel" aria-label="예시 프로필 카드 3장">
      <div className="ex-track" ref={trackRef} tabIndex={0}>
        {LANDING_EXAMPLES.map((card, i) => (
          <article
            key={card.id}
            className="ex-card"
            aria-roledescription="slide"
            aria-label={`예시 카드 ${i + 1} / ${LANDING_EXAMPLES.length}`}
          >
            <div className="ex-top">
              <span className="ex-badge">예시</span>
              <span className="ex-verify">
                <V41Icon name="shieldCheck" size={14} />
                {card.verify}
              </span>
            </div>

            <div className="ex-media">
              <div className="ex-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.hand}
                  alt={card.handAlt}
                  style={{
                    objectPosition: card.handPosition,
                    transform: card.handFlip ? 'scaleX(-1)' : undefined,
                  }}
                />
              </div>
              <figure className="ex-note">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.answer}
                  alt={card.answerAlt}
                  style={{ objectPosition: card.answerPosition }}
                />
              </figure>
            </div>

            <div className="ex-meta">
              <span className="ex-region">{card.region}</span>
              <span className="ex-sep" aria-hidden="true" />
              <span className="ex-birth">{card.birth}</span>
            </div>

            <ul className="ex-chips" aria-label="선택 칩">
              {card.chips.map((chip) => (
                <li key={chip}>{chip}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="ex-dots" aria-hidden="true">
        {LANDING_EXAMPLES.map((card, i) => (
          <span key={card.id} className={`ex-dot${i === active ? ' on' : ''}`} />
        ))}
      </div>
    </section>
  );
}
