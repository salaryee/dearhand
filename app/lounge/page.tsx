import type { Metadata } from 'next';
import Link from 'next/link';
import { Countdown } from '@/components/v41/Countdown';
import { DailyVote } from '@/components/v41/DailyVote';
import { JoinCta } from '@/components/v41/JoinModal';
import { V41Icon } from '@/components/v41/icons';
import {
  getLoungeTier,
  LOUNGE_BATCH_LABEL,
  LOUNGE_HANDWRITING_EXAMPLE,
  LOUNGE_INDUSTRIES,
  LOUNGE_OPEN_TEXT,
} from '@/lib/lounge';

export const metadata: Metadata = {
  title: '1기 대기 라운지',
  description:
    '2027-01-15(금) 22:00 1기 오픈. 디어핸드 1기 대기 라운지에서 오픈 카운트다운과 참여 예정 업종, 오늘의 한 줄 질문을 확인해 보세요.',
  alternates: { canonical: '/lounge' },
  openGraph: {
    url: '/lounge',
    title: '1기 대기 라운지 · 디어핸드',
    description: '2027-01-15(금) 22:00 1기 오픈 · 수도권 1기',
  },
};

/**
 * 실측 인증 인원.
 * 지금은 0명(0~19명 초기 구간)이라 숫자를 일절 노출하지 않는다.
 * Supabase 집계를 연결할 때는 이 값만 실측으로 바꾸면 `getLoungeTier`가
 * 1~19 / 20~59 / 60+ 공개 범위를 자동으로 전환한다.
 */
const VERIFIED_COUNT = 0;

export default function LoungePage() {
  const tier = getLoungeTier(VERIFIED_COUNT);

  return (
    <div className="dh41 lounge">
      <header className="ln-top">
        <Link href="/" className="ln-back" aria-label="메인으로">
          <V41Icon name="chevronLeft" size={22} />
        </Link>
        <p className="ln-title">1기 대기 라운지</p>
      </header>

      <main className="ln-main">
        <div className="ln-intro">
          <p className="ln-eyebrow">1기 대기 라운지</p>
          <h1 className="ln-h1">1기 오픈을 준비하고 있어요</h1>
          <p className="ln-sub">
            {LOUNGE_OPEN_TEXT} · {LOUNGE_BATCH_LABEL}
          </p>
        </div>

        <section className="ln-open" aria-label="1기 오픈 카운트다운">
          <div className="ln-open-top">
            <span className="ln-kicker">1기 오픈까지</span>
            <span className="ln-batch">{LOUNGE_BATCH_LABEL}</span>
          </div>
          <Countdown />
          <p className="ln-open-date">
            <V41Icon name="calendar" size={14} />
            {LOUNGE_OPEN_TEXT} 오픈
          </p>
        </section>

        {/* 20명+ 구간(showTotalCount)부터만 총 인원 · 오픈 준비 게이지를 연다 */}
        {tier.showTotalCount && (
          <section className="ln-sec ln-total" aria-label="1기 인증 현황">
            <div className="ln-sec-head">
              <h2>1기 인증 현황</h2>
              {tier.showNearGauge && <span className="ln-tag">오픈 임박</span>}
            </div>
            <p className="ln-total-num">
              지금까지 <b>{VERIFIED_COUNT}명</b>이 재직 확인을 마쳤어요
            </p>
            {tier.showProgress && (
              <div className="ln-progress" aria-hidden="true">
                <i style={{ width: `${Math.min(100, Math.round((VERIFIED_COUNT / 60) * 100))}%` }} />
              </div>
            )}
          </section>
        )}

        <section className="ln-sec">
          <div className="ln-sec-head">
            <h2>참여 예정 업종</h2>
          </div>
          <p className="ln-sec-sub">업종만 보여드려요. 회사명은 끝까지 비공개예요.</p>
          <ul className="ln-industries">
            {LOUNGE_INDUSTRIES.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          {!tier.showTotalCount && (
            <p className="ln-inote">참여자가 모이면 인원과 분포를 공개해요.</p>
          )}
        </section>

        <section className="ln-sec">
          <div className="ln-sec-head">
            <h2>익명 손글씨 한 줄</h2>
          </div>
          <figure className="ln-hw">
            <span className="ln-hw-badge">[예시]</span>
            <blockquote className="ln-hw-text">{LOUNGE_HANDWRITING_EXAMPLE.line}</blockquote>
            <figcaption className="ln-hw-cap">{LOUNGE_HANDWRITING_EXAMPLE.caption}</figcaption>
          </figure>
        </section>

        <section className="ln-sec">
          <div className="ln-sec-head">
            <h2>오늘의 한 줄 질문</h2>
            <span className="ln-tag">1탭 투표</span>
          </div>
          <DailyVote />
        </section>
      </main>

      <div className="ln-cta-wrap">
        <JoinCta />
        <p className="ln-cta-note">{LOUNGE_OPEN_TEXT} 오픈 · 사전 등록 준비 중</p>
      </div>

      <footer className="ln-foot">
        <Link href="/privacy">개인정보 처리 방침</Link>
        <span aria-hidden="true">·</span>
        <span>© 2026 DearHand</span>
      </footer>
    </div>
  );
}
