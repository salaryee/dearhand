import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { ChevronLeft } from '@/components/icons';
import { SITE } from '@/lib/dearhand';
import { ClearDataButton } from './ClearDataButton';

export const metadata: Metadata = {
  title: '개인정보 처리 방침',
  description: '디어핸드 체험판이 어떤 정보를 다루고, 어디에 남기고, 어떻게 지울 수 있는지 안내합니다.',
  alternates: { canonical: '/privacy' },
  robots: { index: true, follow: true },
};

const sections = [
  {
    title: '1. 지금 다루는 정보',
    body: [
      '체험판은 회원가입도, 서버 저장도 없어요. 화면에서 입력한 명함 이메일, 손등 · 자필 사진, MBTI와 생활 리듬 답변은 서버로 전송되지 않습니다.',
      '이메일과 답변은 “저장”을 누르거나 다음 단계로 넘어갈 때 내 브라우저의 로컬 저장소(localStorage)에만 남습니다. 사진은 화면을 닫으면 사라지고 어디에도 업로드되지 않아요.',
    ],
  },
  {
    title: '2. 무엇에 쓰나요',
    body: [
      '입력한 내용은 다음 단계 화면을 이어서 보여주는 데만 씁니다. 광고, 통계, 추천 알고리즘 학습에 쓰지 않아요.',
      '명함 이메일은 회사 도메인인지만 화면에서 판별합니다. 실제로 메일을 보내거나 인증 메일을 발송하지 않아요.',
    ],
  },
  {
    title: '3. 누구에게 보이나요',
    body: [
      '아무에게도 보내지 않습니다. 제3자 제공, 외부 분석 도구, 광고 픽셀을 쓰지 않아요.',
      '서비스가 정식으로 열리면 이 방침을 먼저 고지하고, 그때 필요한 동의를 따로 받습니다.',
    ],
  },
  {
    title: '4. 얼마나 보관하나요',
    body: [
      '내 브라우저에 저장된 기록은 아래 버튼으로 지우거나, 브라우저의 사이트 데이터 삭제로 언제든 없앨 수 있어요. 지우면 되돌릴 수 없습니다.',
    ],
  },
  {
    title: '5. 문의',
    body: [`궁금한 점은 ${SITE.email}로 보내주세요. 확인하는 대로 답장드릴게요.`],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <header className="sticky top-0 z-30 flex h-[52px] items-center border-b border-line/60 bg-bg/90 pl-1.5 pr-3 backdrop-blur-md">
        <Link href="/" aria-label="홈으로" className="flex h-9 w-9 items-center justify-center rounded-full">
          <ChevronLeft />
        </Link>
        <span className="ml-1 text-[15px] font-semibold tracking-[-0.02em]">개인정보 처리 방침</span>
      </header>

      <main className="pad flex-1 pb-8 pt-6">
        <p className="eyebrow">Privacy</p>
        <h1 className="h1 mt-2">내 정보는
          <br />
          내 기기에만.
        </h1>
        <p className="sub mt-3">
          디어핸드는 손등과 글씨처럼 조심스러운 것을 다루는 서비스예요. 그래서 체험판부터 무엇을 어디에 두는지
          분명하게 적어둡니다.
        </p>
        <p className="mt-2 text-[11.5px] text-faint">시행일 2026년 12월 11일 · 체험판 v0.1</p>

        <div className="mt-6 space-y-5">
          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-[14px] font-semibold tracking-[-0.02em]">{s.title}</h2>
              {s.body.map((p) => (
                <p key={p} className="mt-1.5 text-[12.5px] leading-[1.72] text-mute">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>

        <ClearDataButton />
        <p className="mt-2 text-[11px] text-faint">브라우저 저장소에서만 지워요. 서버에는 아무것도 없습니다.</p>
      </main>

      <SiteFooter />
    </>
  );
}
