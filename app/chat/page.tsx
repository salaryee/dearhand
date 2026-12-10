import type { Metadata } from 'next';
import { ChatExperience } from './ChatExperience';

export const metadata: Metadata = {
  title: '대화 · 지윤',
  description: '자필 답변으로 시작한 대화. 10번째 대화에서 서로 동의하면 사진 한 장이 열려요.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/chat' },
};

export default function ChatPage() {
  return <ChatExperience />;
}
