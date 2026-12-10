'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Arrow, CheckCircle, ChevronLeft, Hand, Lock, Pen, Sparkle } from '@/components/icons';
import { loadDraft, saveMatchState, TODAY_QUESTION } from '@/lib/dearhand';
import handHero from '@/public/images/hand-hero.webp';
import answerYoon from '@/public/images/answer-yoon.webp';

const JIYOON = {
  name: '지윤',
  area: '판교',
  field: 'IT 프로덕트',
  age: '만 31세',
  mbti: 'ENFP',
  facts: [
    { label: '', value: 'ENFP' },
    { label: '키', value: '168' },
    { label: '', value: '비흡연' },
    { label: '음주', value: '월 1~2회' },
    { label: '', value: '성수 · 판교' },
    { label: '주말', value: '러닝' },
  ],
  rhythm: {
    contact: '5~10번',
    morning: '러닝·산책',
    drink: '월 1~2회',
    smoke: '비흡연',
    home: '성수·판교',
    first: '조용한 카페',
  } as Record<string, string>,
};

const reasons = [
  {
    n: '01',
    title: '문체',
    body: "두 분 모두 '30초', '30분'처럼 짧은 시간을 세는 표현을 씁니다. 대화 템포가 비슷해요.",
  },
  {
    n: '02',
    title: '생활 리듬',
    body: '연락은 하루 5~10번, 주말 오전은 혼자. 생활 리듬 여섯 문항 중 다섯 개가 같은 답이에요.',
  },
  {
    n: '03',
    title: '취향',
    body: '성수의 조용한 바, 한강 러닝, 필름카메라. 처음 만날 곳이 겹칩니다.',
  },
];

export function MatchCard() {
  const router = useRouter();
  const [stage, setStage] = useState<'idle' | 'confirm' | 'sent' | 'later'>('idle');
  const [today, setToday] = useState('');
  const [matchCount, setMatchCount] = useState(5);

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString('ko-KR', {
        timeZone: 'Asia/Seoul',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
      }),
    );
    const draft = loadDraft();
    if (draft.rhythm) {
      const same = Object.entries(JIYOON.rhythm).filter(([key, value]) => draft.rhythm?.[key] === value).length;
      setMatchCount(same || 1);
    }
  }, []);

  const secondReason = useMemo(
    () => `대화 템포가 비슷하고, 주말을 보내는 방식도 닮았어요. 생활 리듬 여섯 문항 중 ${matchCount}개가 같은 답이에요.`,
    [matchCount],
  );

  const accept = () => {
    saveMatchState({ accepted: true });
    setStage('sent');
    window.setTimeout(() => router.push('/chat'), 1600);
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-line/60 bg-bg/90 pl-1.5 pr-3 backdrop-blur-md">
        <Link href="/start" aria-label="프로필 등록으로" className="flex h-9 w-9 items-center justify-center rounded-full">
          <ChevronLeft />
        </Link>
        <span className="text-[15px] font-semibold tracking-[-0.02em]">오늘의 추천</span>
        <span className="text-[12px] text-faint">1 / 1</span>
      </header>

      <main className="pad flex-1 pb-40 pt-5">
        <p className="eyebrow">Today&apos;s pick · {today || '12월 11일 금요일'}</p>

        <div className="mt-2 flex items-end justify-between">
          <h1 className="text-[30px] font-semibold leading-[1.15] tracking-[-0.04em]">{JIYOON.name}</h1>
          <span className="pb-1 text-[12px] text-faint">자필 답변 2장</span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-field border border-line bg-white px-3 py-2 text-[11.5px] text-ink2">
          <span className="flex items-center gap-1 font-semibold text-wine">
            <CheckCircle className="h-3.5 w-3.5" />
            인증
          </span>
          <span className="text-line">·</span>
          <span>{JIYOON.area}</span>
          <span className="text-line">·</span>
          <span>{JIYOON.field}</span>
          <span className="text-line">·</span>
          <span>{JIYOON.age}</span>
          <span className="text-line">·</span>
          <span>{JIYOON.mbti}</span>
        </div>

        <p className="mt-4 flex items-start gap-2 text-[13px] font-medium leading-[1.5] text-ink2">
          <span className="mt-0.5 flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-wine font-serif text-[11px] text-white">
            Q
          </span>
          <span>
            <span className="mr-1 text-[11px] font-medium text-faint">오늘의 질문</span>
            {TODAY_QUESTION}
          </span>
        </p>

        <div className="relative mt-3.5">
          <div className="relative aspect-[4/3.1] overflow-hidden rounded-[20px] bg-[#E7DED1]">
            <Image
              src={handHero}
              alt="지윤의 손등 사진"
              fill
              priority
              sizes="(max-width: 430px) 100vw, 430px"
              placeholder="blur"
              className="object-cover object-[52%_40%]"
            />
            <span className="absolute left-3 top-3 inline-flex h-6 items-center gap-1 rounded-full bg-white/92 px-2.5 text-[11.5px] font-semibold text-wine backdrop-blur">
              <CheckCircle className="h-3.5 w-3.5" />
              손등 · 자필 인증
            </span>
          </div>

          <div className="absolute -bottom-6 right-3 w-[54%] rotate-[2.4deg] rounded-[3px] bg-white p-[5px] shadow-paper">
            <Image
              src={answerYoon}
              alt="지윤이 손글씨로 쓴 오늘의 답변"
              sizes="(max-width: 430px) 210px, 220px"
              placeholder="blur"
              className="h-auto w-full rounded-[2px]"
            />
          </div>
        </div>

        <div className="mt-11 grid grid-cols-3 gap-1.5">
          {JIYOON.facts.map((f) => (
            <span
              key={f.label + f.value}
              className="flex h-9 items-center justify-center gap-1 rounded-[10px] border border-line bg-white text-[12px] text-ink2"
            >
              {f.label && <span className="text-[10.5px] text-faint">{f.label}</span>}
              <b className="font-semibold text-ink">{f.value}</b>
            </span>
          ))}
        </div>

        <div className="card mt-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[13.5px] font-semibold">
              <Sparkle className="h-4 w-4 text-wine" />
              AI가 본 잘 맞는 이유
            </span>
            <span className="text-[11.5px] font-medium text-wine">생활 리듬 {matchCount}/6 일치</span>
          </div>
          <div className="hairline my-3.5" />
          <ul className="space-y-4">
            {reasons.map((r) => (
              <li key={r.n} className="flex gap-3">
                <span className="mt-[3px] font-serif text-[10.5px] italic text-faint">{r.n}</span>
                <div>
                  <p className="text-[12.5px] font-semibold text-wine">{r.title}</p>
                  <p className="mt-1 text-[12.5px] leading-[1.62] text-ink2">
                    {r.title === '생활 리듬' ? secondReason : r.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="hairline my-3.5" />
          <p className="text-[11.5px] leading-[1.6] text-faint">
            근거 · 자필 답변 4문장 · MBTI · 생활 리듬 6문항
            <br />
            얼굴 사진은 서로 동의해야 한 장만 공개돼요.
          </p>
        </div>

        {stage === 'sent' && (
          <div className="rise-in mt-4 rounded-field border border-[#F0E2E2] bg-wine-tint px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-wine">
              <CheckCircle className="h-4 w-4" />
              대화 신청을 보냈어요
            </p>
            <p className="mt-1 text-[12px] leading-[1.6] text-ink2">
              체험판이라 지윤님이 바로 수락했어요. 잠시 후 대화가 열려요.
            </p>
          </div>
        )}

        {stage === 'later' && (
          <div className="rise-in mt-4 rounded-field border border-line bg-white px-4 py-4">
            <p className="text-[13px] font-semibold tracking-[-0.02em]">오늘의 추천은 여기까지예요</p>
            <p className="mt-1 text-[12px] leading-[1.6] text-mute">
              새 추천은 내일 0시에 도착해요. 지금은 체험판이라 오늘 한 명만 보여드려요.
            </p>
            <div className="mt-3 flex gap-2">
              <Link href="/" className="btn-ghost flex-1">
                홈으로
              </Link>
              <button type="button" onClick={() => setStage('idle')} className="btn-ghost flex-1">
                다시 보기
              </button>
            </div>
          </div>
        )}
      </main>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-line/70 bg-bg/95 px-5 pb-5 pt-3 backdrop-blur-md">
        <p className="mb-2.5 text-center text-[11.5px] leading-[1.5] text-faint">
          신청하면 서로의 자필 답변만 먼저 열려요
        </p>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => setStage('later')}
            className="btn btn-secondary w-[34%]"
            aria-label="다음에"
          >
            다음에
          </button>
          <button type="button" onClick={() => setStage('confirm')} className="btn btn-primary flex-1">
            대화 신청하기
          </button>
        </div>
      </div>

      {stage === 'confirm' && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 px-4 pb-4 backdrop-blur-[2px]">
          <div className="rise-in w-full max-w-[398px] rounded-[22px] bg-bg p-5">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-wine-soft text-wine">
                <Pen className="h-4 w-4" />
              </span>
              <p className="text-[14.5px] font-semibold tracking-[-0.02em]">지윤님에게 대화를 신청할까요?</p>
            </div>
            <ul className="mt-3.5 space-y-1.5 text-[12px] leading-[1.6] text-ink2">
              <li className="flex gap-1.5">
                <CheckCircle className="mt-[3px] h-3.5 w-3.5 flex-none text-wine/70" />
                서로의 자필 답변 두 장만 먼저 열려요.
              </li>
              <li className="flex gap-1.5">
                <CheckCircle className="mt-[3px] h-3.5 w-3.5 flex-none text-wine/70" />
                사진은 10번째 대화에서 서로 동의해야 한 장 열려요.
              </li>
              <li className="flex gap-1.5">
                <CheckCircle className="mt-[3px] h-3.5 w-3.5 flex-none text-wine/70" />
                회사명은 지금도, 이후에도 공개되지 않아요.
              </li>
            </ul>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setStage('idle')} className="btn btn-secondary flex-1">
                취소
              </button>
              <button type="button" onClick={accept} className="btn btn-primary flex-1">
                신청하기
              </button>
            </div>
            <p className="mt-2.5 flex items-center justify-center gap-1 text-center text-[11px] text-faint">
              <Lock className="h-3 w-3" /> 체험판에서는 실제로 전송되지 않아요
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
