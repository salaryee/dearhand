import type { Metadata } from 'next';
import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { Arrow, CheckCircle, Hand, Lock, Mail, Pen, Sparkle } from '@/components/icons';
import { PROFILE_PREVIEW, SITE, TODAY_QUESTION } from '@/lib/dearhand';
import handHero from '@/public/images/hand-hero.webp';
import answerMain from '@/public/images/answer-main.webp';

export const metadata: Metadata = {
  title: '얼굴보다 먼저, 손끝과 글씨로 건네는 안부',
  description: SITE.description,
  alternates: { canonical: '/' },
};

const values: {
  icon: React.ReactNode;
  kicker: string;
  title: string;
  body: string;
  chip: string;
}[] = [
  {
    icon: <Mail className="h-[18px] w-[18px]" />,
    kicker: '01 · 인증',
    title: '직장은 인증하고, 회사는 숨겨요',
    body: '명함에 적힌 회사 이메일의 도메인만 확인해요. 메일함은 읽지 않고, 프로필에는 판교 · IT/서비스 · 만 31세처럼 동네와 업종만 남겨요.',
    chip: '회사명 비공개',
  },
  {
    icon: <Pen className="h-[18px] w-[18px]" />,
    kicker: '02 · 프로필',
    title: '손등 한 장, 자필 한 장',
    body: '얼굴 사진 대신 손등. 자기소개 대신 종이에 직접 쓴 답변. 캡처와 폰트 이미지는 등록 단계에서 반려돼요.',
    chip: '종이에 직접 쓴 사진만',
  },
  {
    icon: <Sparkle className="h-[18px] w-[18px]" />,
    kicker: '03 · 매칭',
    title: 'AI는 점수 대신 이유를 말해요',
    body: '문체 · 생활 리듬 · 취향 세 가지로 왜 잘 맞는지 문장으로 설명해요. 근거가 없는 추천은 보여주지 않아요.',
    chip: '이유 3줄 · 근거 공개',
  },
];

const steps = [
  {
    n: '01',
    title: '직장 인증',
    body: '명함 이메일의 도메인만 확인해요. 회사명은 프로필에 남지 않아요.',
  },
  {
    n: '02',
    title: '손등 · 자필 등록',
    body: '손등 1장과 오늘의 질문에 손글씨 1장. 세 단계, 3분이면 끝나요.',
  },
  {
    n: '03',
    title: '오늘의 추천',
    body: '하루 한 명. AI가 문체 · 생활 리듬 · 취향으로 고른 이유를 함께 보여줘요.',
  },
  {
    n: '04',
    title: '대화와 공개',
    body: '서로 수락하면 대화가 열려요. 10번째 대화에서 서로 동의하면 사진 한 장이 열리고, 거절해도 대화는 이어져요.',
  },
];

const faqs = [
  {
    q: '회사에 알려지지 않나요?',
    a: '프로필에는 회사명이 남지 않아요. 이메일 도메인은 직장 인증에만 쓰고, 다른 사람에게는 업종 · 지역 · 나이대만 보여요.',
  },
  {
    q: '얼굴은 언제 보나요?',
    a: '자필 답변으로 대화를 시작하고, 10번째 대화에서 서로 동의하면 사진 한 장이 열려요. 한쪽이 거절해도 대화는 그대로 이어져요.',
  },
  {
    q: '지금 바로 시작할 수 있나요?',
    a: '지금은 체험판이에요. 이메일을 실제로 보내거나 서버에 저장하지 않고, 입력한 내용은 내 브라우저에만 남겨요. 화면과 흐름을 미리 눌러볼 수 있어요.',
  },
  {
    q: '어떤 사람이 오나요?',
    a: '명함 이메일이 확인된 직장인만 등록해요. 업종과 지역은 프로필에 보이지만, 회사명과 얼굴은 서로 동의하기 전까지 공개되지 않아요.',
  },
];

function HeroVisual({ hand, paper }: { hand: StaticImageData; paper: StaticImageData }) {
  return (
    <div className="relative mt-7">
      <div className="relative aspect-[4/4.35] overflow-hidden rounded-[22px] bg-[#E7DED1]">
        <Image
          src={hand}
          alt="커피잔 옆 테이블에 가지런히 놓인 손등"
          fill
          priority
          sizes="(max-width: 430px) 100vw, 430px"
          placeholder="blur"
          className="object-cover object-[52%_52%]"
        />
        <span className="absolute left-3 top-3 inline-flex h-6 items-center gap-1 rounded-full bg-white/95 px-2.5 text-[11.5px] font-semibold text-wine shadow-sm backdrop-blur">
          <CheckCircle className="h-3.5 w-3.5" />
          손등 · 자필 인증
        </span>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/25 to-transparent" />
      </div>

      <div className="absolute -bottom-7 right-3 w-[57%] rotate-[-3.2deg] rounded-[3px] bg-white p-[5px] shadow-paper">
        <Image
          src={paper}
          alt="종이에 손글씨로 적은 오늘의 답변"
          sizes="(max-width: 430px) 220px, 240px"
          placeholder="blur"
          className="h-auto w-full rounded-[2px]"
        />
      </div>
    </div>
  );
}

export default function HomePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE.url}/#organization`,
        name: SITE.name,
        alternateName: SITE.englishName,
        url: SITE.url,
        email: SITE.email,
        description: SITE.description,
        slogan: SITE.tagline,
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE.url}/#website`,
        name: `${SITE.name} ${SITE.englishName}`,
        url: SITE.url,
        inLanguage: 'ko-KR',
        publisher: { '@id': `${SITE.url}/#organization` },
        description: SITE.description,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader />

      <main className="flex-1 pb-2">
        {/* Hero */}
        <section className="pad pt-7">
          <p className="eyebrow">Christmas blind dating · 2026</p>
          <h1 className="h1 mt-2.5">
            얼굴보다 먼저,
            <br />
            손끝과 글씨로
            <br />
            건네는 안부
          </h1>
          <p className="sub mt-3.5">
            올 크리스마스, 가장 먼저 도착하는 손글씨 카드.
            <br />
            명함 이메일로 직장만 인증하고, 손등과 글씨로 먼저 마음을 건네요.
          </p>

          <HeroVisual hand={handHero} paper={answerMain} />

          <div className="mt-11">
            <Link href="/start" className="btn btn-primary">
              내 손등으로 시작하기
              <Arrow className="h-[17px] w-[17px]" />
            </Link>
            <p className="mt-2.5 text-center text-[12px] leading-[1.5] text-faint">
              3분이면 충분해요 · 회사명은 끝까지 비공개
            </p>
            <a
              href="#how"
              className="mx-auto mt-4 flex w-fit items-center gap-1 text-[12.5px] font-medium text-ink2"
            >
              어떤 순서로 진행되나요?
              <span aria-hidden="true" className="text-faint">
                ↓
              </span>
            </a>
          </div>
        </section>

        {/* 손등이 먼저인 이유 */}
        <section className="pad mt-12">
          <div className="rounded-card border border-line bg-[#FDFBF7] px-5 py-6">
            <p className="font-serif text-[12px] italic text-gold">A letter, before a face</p>
            <p className="font-pen mt-3 text-[23px] leading-[1.66] text-ink2">
              “얼굴을 보기 전에, 이 사람이 어떤 말투로 하루를 건네는지 알고 싶었어요.”
            </p>
            <p className="mt-3 text-[12px] text-faint">디어핸드가 첫 문장으로 삼는 말</p>
          </div>
        </section>

        {/* 3가지 약속 */}
        <section className="pad mt-12">
          <p className="eyebrow">Three promises</p>
          <h2 className="h2 mt-2">
            얼굴을 지우면,
            <br />
            남는 것
          </h2>
          <p className="sub mt-2.5">디어핸드가 지키는 세 가지예요. 화면에서 직접 확인할 수 있어요.</p>

          <ul className="mt-5 space-y-3">
            {values.map((v) => (
              <li key={v.title} className="card">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-wine-soft text-wine">
                    {v.icon}
                  </span>
                  <span className="text-[11.5px] font-medium tracking-[0.02em] text-faint">{v.kicker}</span>
                </div>
                <h3 className="mt-3.5 text-[15.5px] font-semibold leading-[1.42] tracking-[-0.025em]">
                  {v.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-[1.66] text-mute">{v.body}</p>
                <span className="chip chip-line mt-3.5">{v.chip}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-start gap-2.5 rounded-field border border-[#F0E2E2] bg-wine-tint px-4 py-3.5">
            <Lock className="mt-[3px] h-3.5 w-3.5 flex-none text-wine" />
            <p className="text-[12px] leading-[1.6] text-ink2">
              프로필에 보이는 건 <b className="font-semibold">{PROFILE_PREVIEW.area} · {PROFILE_PREVIEW.field} · {PROFILE_PREVIEW.age}</b>{' '}
              뿐이에요. 같은 회사 사람이 봐도 알아보지 못하게요.
            </p>
          </div>
        </section>

        {/* 진행 순서 */}
        <section id="how" className="pad mt-12 scroll-mt-16">
          <p className="eyebrow">How it goes</p>
          <h2 className="h2 mt-2">네 걸음이면, 대화가 열려요</h2>

          <ol className="mt-5">
            {steps.map((s, i) => (
              <li key={s.n} className="relative flex gap-3.5 pb-6 last:pb-0">
                {i < steps.length - 1 && (
                  <span aria-hidden="true" className="absolute left-[13px] top-8 h-[calc(100%-24px)] w-px bg-line" />
                )}
                <span className="relative z-10 mt-0.5 flex h-[27px] w-[27px] flex-none items-center justify-center rounded-full border border-line bg-white font-serif text-[10.5px] italic text-gold">
                  {s.n}
                </span>
                <div className="pt-0.5">
                  <h3 className="text-[14px] font-semibold tracking-[-0.02em]">{s.title}</h3>
                  <p className="mt-1 text-[12.5px] leading-[1.62] text-mute">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="card mt-2 border border-line shadow-none">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold tracking-[0.02em] text-faint">오늘의 질문</span>
              <span className="chip chip-line h-[22px] text-[11px]">12월 11일</span>
            </div>
            <p className="mt-2.5 flex items-start gap-2 text-[16px] font-medium leading-[1.45] tracking-[-0.03em]">
              <span className="mt-0.5 flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-wine font-serif text-[11px] text-white">
                Q
              </span>
              {TODAY_QUESTION}
            </p>
            <p className="mt-2.5 text-[12px] leading-[1.6] text-mute">
              답은 종이에 직접 써서 사진으로 올려요. 잘 쓰려고 고민하지 않아도 괜찮아요.
            </p>
          </div>
        </section>

        {/* 크리스마스 */}
        <section className="pad mt-12">
          <div className="relative overflow-hidden rounded-[22px] bg-wine px-5 pb-6 pt-6 text-white">
            <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/5" />
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-14 -left-8 h-36 w-36 rounded-full bg-white/[0.04]" />
            <p className="font-serif text-[12px] italic tracking-[0.03em] text-[#E7C9B4]">Only in December</p>
            <h2 className="mt-2 text-[22px] font-semibold leading-[1.38] tracking-[-0.035em]">
              크리스마스 이브에
              <br />
              도착하는 첫 안부
            </h2>
            <p className="mt-3 text-[12.5px] leading-[1.66] text-white/78">
              12월 24일까지 서로 수락한 두 사람에게는 이브 날, 손글씨 카드가 우편으로 도착해요. 카드에는 얼굴 대신
              손등과 첫 문장만 담겨요.
            </p>
            <Link
              href="/start"
              className="mt-5 inline-flex h-[46px] w-full items-center justify-center gap-1.5 rounded-btn bg-[#FBF6F5] text-[14px] font-semibold text-wine transition hover:bg-white"
            >
              손글씨 카드 받아보기
              <Arrow className="h-4 w-4" />
            </Link>
            <p className="mt-2.5 text-center text-[11px] leading-[1.6] text-white/55">
              체험판에서는 카드 배송 없이 흐름만 미리 볼 수 있어요
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="pad mt-12">
          <p className="eyebrow">Before you start</p>
          <h2 className="h2 mt-2">자주 묻는 것</h2>
          <div className="mt-4 divide-y divide-line2 border-y border-line2">
            {faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex items-center justify-between gap-3 text-[13.5px] font-medium tracking-[-0.02em]">
                  {f.q}
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 flex-none items-center justify-center rounded-full border border-line text-mute transition group-open:rotate-45"
                  >
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
                      <path d="M10 4.5v11M4.5 10h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-2.5 pr-8 text-[12.5px] leading-[1.68] text-mute">{f.a}</p>
              </details>
            ))}
          </div>

          <div className="mt-8">
            <Link href="/start" className="btn btn-primary">
              손등으로 먼저 인사하기
              <Hand className="h-[17px] w-[17px]" />
            </Link>
            <p className="mt-2.5 text-center text-[12px] text-faint">이메일만 있으면, 오늘 바로 시작할 수 있어요</p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
