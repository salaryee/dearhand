import type { Metadata } from 'next';
import { MatchCard } from './MatchCard';

export const metadata: Metadata = {
  title: '오늘의 추천',
  description:
    '문체 · 생활 리듬 · 취향으로 고른 오늘의 한 명. AI가 왜 잘 맞는지 이유 세 줄과 근거를 함께 보여드려요.',
  alternates: { canonical: '/match' },
  openGraph: {
    url: '/match',
    title: '오늘의 추천 · 디어핸드',
    description: '손등과 자필 답변으로 먼저 만나는 오늘의 한 명. AI가 고른 이유를 문장으로 확인하세요.',
  },
};

export default function MatchPage() {
  return <MatchCard />;
}
