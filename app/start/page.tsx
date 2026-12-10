import type { Metadata } from 'next';
import { StartExperience } from './StartExperience';

export const metadata: Metadata = {
  title: '프로필 등록 체험',
  description:
    '직장 이메일 인증부터 손등 사진 · 자필 답변 등록, 생활 리듬 여섯 문항까지. 디어핸드가 프로필을 만드는 과정을 3분 체험으로 눌러보세요.',
  alternates: { canonical: '/start' },
  openGraph: {
    url: '/start',
    title: '프로필 등록 체험 · 디어핸드',
    description: '명함 이메일 인증 → 손등 · 자필 등록 → 생활 리듬. 세 단계, 3분이면 끝나요.',
  },
};

export default function StartPage() {
  return <StartExperience />;
}
