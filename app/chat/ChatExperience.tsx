'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CheckCircle, ChevronLeft, Lock, Send } from '@/components/icons';
import answerMe from '@/public/images/answer-me.webp';
import answerYoon from '@/public/images/answer-yoon.webp';
import handUser from '@/public/images/hand-user.webp';

type Message = {
  id: number;
  from: 'me' | 'them' | 'system';
  text: string;
  time?: string;
};

const INITIAL: Message[] = [
  { id: 1, from: 'system', text: '두 분 모두 수락했어요 · 12월 13일 23:59까지' },
  { id: 2, from: 'them', text: "손글씨 답변 잘 받았어요. '편의점 앞 30초' 저도 그런 편이라 반가웠어요 :)", time: '20:58' },
  { id: 3, from: 'me', text: '반가워요. 저는 그 30초에 라디오를 켜요. 퇴근길 코스가 비슷한 것 같아요.', time: '21:04' },
  { id: 4, from: 'them', text: '혹시 서울숲 쪽으로 퇴근하세요? 저는 성수에서 내려서 한 정거장 걸어요.', time: '21:06' },
];

const REPLIES = [
  '그 얘기, 저도 궁금했어요. 조금 더 들려주실래요?',
  "저는 성수 골목에서 커피 한 잔 하고 집에 가요. 그 시간이 하루에서 제일 좋아요.",
  "'30초' 이야기, 계속 생각나요. 저는 그 시간에 라디오를 켜요.",
  '이번 주말엔 한강 러닝 해볼까 해요. 요즘 아침 공기가 너무 좋더라고요.',
  '오늘 대화, 이상하게 시간이 빨리 가네요.',
];

const SUGGESTIONS = ['올해 가장 잘 산 물건은?', '주말에 충전하는 방법', '요즘 자주 듣는 노래'];

const CONTACT_PATTERN = /(\d{2,3}[-.\s]?\d{3,4}[-.\s]?\d{4})|카톡|카카오톡|인스타|연락처|전화번호|번호\s*알려/i;

function nowLabel() {
  try {
    return new Date().toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Seoul',
    });
  } catch {
    return '';
  }
}

export function ChatExperience() {
  const [messages, setMessages] = useState<Message[]>(INITIAL);
  const [input, setInput] = useState('');
  const [consent, setConsent] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [warn, setWarn] = useState('');
  const [today, setToday] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const replyIndex = useRef(0);
  const revealedRef = useRef(false);

  const totalTurns = messages.filter((m) => m.from !== 'system').length;
  const count = Math.min(totalTurns, 10);

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString('ko-KR', {
        timeZone: 'Asia/Seoul',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
      }),
    );
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages]);

  const push = (message: Omit<Message, 'id'>) => {
    setMessages((prev) => [...prev, { ...message, id: Date.now() + Math.random() }]);
  };

  const reveal = () => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    push({ from: 'system', text: '서로 동의했어요 · 프로필 사진 1장이 열렸어요' });
  };

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    if (CONTACT_PATTERN.test(text)) {
      setWarn('사진이나 연락처를 먼저 요구하는 메시지는 보낼 수 없어요. 대화가 종료될 수 있어요.');
      return;
    }
    setWarn('');
    setInput('');
    push({ from: 'me', text, time: nowLabel() });

    const nextCount = totalTurns + 1;
    window.setTimeout(() => {
      const reply = REPLIES[replyIndex.current % REPLIES.length];
      replyIndex.current += 1;
      push({ from: 'them', text: reply, time: nowLabel() });
      if (nextCount >= 10 && consent) {
        window.setTimeout(reveal, 900);
      } else if (nextCount === 10) {
        push({ from: 'system', text: '10번째 대화예요 · 서로 동의하면 사진 한 장이 열려요' });
      }
    }, 900);
  };

  const agree = () => {
    if (consent) return;
    setConsent(true);
    if (count >= 10) {
      reveal();
    } else {
      push({
        from: 'system',
        text: '사진 공개에 동의했어요 · 지윤님이 아직 고민 중이에요. 10번째 대화에서 다시 물어볼게요',
      });
    }
  };

  const progress = Math.min(count / 10, 1);

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/92 backdrop-blur-md">
        <div className="flex h-[52px] items-center justify-between pl-1.5 pr-3">
          <Link href="/match" aria-label="추천으로" className="flex h-9 w-9 items-center justify-center rounded-full">
            <ChevronLeft />
          </Link>
          <div className="flex flex-col items-center leading-tight">
            <span className="text-[14.5px] font-semibold tracking-[-0.02em]">지윤</span>
            <span className="text-[10.5px] text-faint">판교 · IT 프로덕트 · 만 31세</span>
          </div>
          <button
            type="button"
            onClick={() => setInfoOpen((v) => !v)}
            aria-label="대화 규칙 보기"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[15px] text-mute"
          >
            ⓘ
          </button>
        </div>
        {infoOpen && (
          <div className="fade-in border-t border-line2 bg-[#FDFBF7] px-5 py-3 text-[11.5px] leading-[1.7] text-mute">
            <p>· 자필 답변 두 장은 대화가 끝날 때까지 위에 고정돼요.</p>
            <p>· 사진은 10번째 대화에서 서로 동의해야 한 장 열려요. 거절해도 대화는 이어져요.</p>
            <p>· 사진 · 연락처를 먼저 요구하면 대화가 종료돼요.</p>
          </div>
        )}
      </header>

      <main className="flex-1 pb-2">
        <section className="border-b border-line/70 bg-[#FDFBF7] px-4 pb-3.5 pt-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[11.5px] font-semibold text-wine">
              <span aria-hidden="true">📌</span> 서로의 자필 답변 · 핀 고정
            </span>
            <span className="text-[11px] text-faint">답변 2 · 오늘의 질문</span>
          </div>
          <div className="mt-2.5 flex gap-3">
            {[
              { src: answerMe, label: '나', time: '20:52', rotate: '-1.2deg', alt: '내가 쓴 자필 답변' },
              { src: answerYoon, label: '지윤', time: '20:41', rotate: '1.1deg', alt: '지윤이 쓴 자필 답변' },
            ].map((item) => (
              <figure key={item.label} className="flex-1">
                <div
                  className="rounded-[3px] bg-white p-[4px] shadow-paper"
                  style={{ transform: `rotate(${item.rotate})` }}
                >
                  <Image src={item.src} alt={item.alt} className="h-auto w-full rounded-[2px]" placeholder="blur" />
                </div>
                <figcaption className="mt-2 text-center text-[11px] text-mute">
                  <b className="font-semibold text-ink2">{item.label}</b> · {item.time}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="pad pt-3.5">
          <div className="rounded-card border border-line bg-white px-4 py-3.5 shadow-card">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink2">
                <ShieldIcon />
                프로필 사진 · 단계적 공개
              </span>
              <span className="chip h-[22px] text-[10.5px]">{revealed ? '공개됨' : consent ? '동의함' : '아직 잠김'}</span>
            </div>

            <div className="mt-3 flex gap-1">
              <span className="h-[3px] flex-1 rounded-full bg-wine" />
              <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-line2">
                <span className="block h-full rounded-full bg-wine transition-all" style={{ width: `${progress * 100}%` }} />
              </span>
              <span className={`h-[3px] flex-1 rounded-full ${revealed ? 'bg-wine' : 'bg-line2'}`} />
            </div>
            <div className="mt-2 flex justify-between text-[11px]">
              <span className="font-semibold text-wine">자필 답변</span>
              <span className={count >= 10 ? 'font-semibold text-wine' : 'text-mute'}>대화 {count} / 10</span>
              <span className={revealed ? 'font-semibold text-wine' : 'text-faint'}>프로필 사진</span>
            </div>
            <p className="mt-2 text-[11.5px] leading-[1.6] text-mute">
              10번째 대화에서 서로 동의하면 사진 1장이 열려요. 거절해도 대화는 그대로 이어집니다.
            </p>

            {revealed ? (
              <div className="mt-3 flex items-center gap-3 rounded-field border border-[#F0E2E2] bg-wine-tint p-2">
                <div className="relative h-16 w-16 flex-none overflow-hidden rounded-[10px]">
                  <Image src={handUser} alt="지윤의 프로필 사진" fill sizes="64px" className="object-cover" />
                </div>
                <div>
                  <p className="text-[12.5px] font-semibold text-wine">지윤 · 판교</p>
                  <p className="mt-0.5 text-[11.5px] leading-[1.5] text-ink2">
                    서로 동의해서 한 장만 공개했어요. 얼굴 사진은 여전히 비공개예요.
                  </p>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={agree}
                disabled={consent}
                className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] border border-line bg-[#FBF9F6] text-[12px] font-medium text-ink2 disabled:text-faint"
              >
                <Lock className="h-3.5 w-3.5" />
                {consent ? '동의했어요 · 지윤님 응답 기다리는 중' : '프로필 사진 공개에 동의'}
              </button>
            )}
          </div>
        </section>

        <section className="pad pt-4">
          <div className="flex justify-center">
            <span className="rounded-full bg-line2 px-3 py-1 text-[11px] text-mute">{today || '오늘'}</span>
          </div>

          <div className="mt-3 space-y-2.5">
            {messages.map((m) => {
              if (m.from === 'system') {
                return (
                  <p
                    key={m.id}
                    className="mx-auto w-fit max-w-[92%] rounded-full border border-line bg-white px-3 py-1.5 text-center text-[11px] leading-[1.5] text-mute"
                  >
                    {m.text}
                  </p>
                );
              }
              const mine = m.from === 'me';
              return (
                <div key={m.id} className={`flex items-end gap-1.5 ${mine ? 'justify-end' : 'justify-start'}`}>
                  {mine && m.time && <span className="pb-1 text-[10px] text-faint">{m.time}</span>}
                  <p
                    className={`max-w-[78%] rounded-[16px] px-3.5 py-2.5 text-[13px] leading-[1.55] ${
                      mine
                        ? 'rounded-br-[5px] bg-wine-soft text-ink'
                        : 'rounded-bl-[5px] border border-line bg-white text-ink2'
                    }`}
                  >
                    {m.text}
                  </p>
                  {!mine && m.time && <span className="pb-1 text-[10px] text-faint">{m.time}</span>}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        </section>
      </main>

      <div className="sticky bottom-0 z-20 border-t border-line/70 bg-bg/96 px-4 pb-4 pt-2.5 backdrop-blur-md">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">
          <span className="flex-none pt-1.5 text-[10.5px] text-gold">✦ 첫 질문 추천</span>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => send(s)}
              className="h-8 flex-none rounded-full border border-line bg-white px-3 text-[11.5px] text-ink2"
            >
              {s}
            </button>
          ))}
        </div>

        {warn && (
          <p role="alert" className="mb-1.5 rounded-[8px] bg-[#FDF3F4] px-3 py-2 text-[11px] leading-[1.5] text-[#9E3B4E]">
            {warn}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex items-center gap-2"
        >
          <div className="flex h-[46px] flex-1 items-center rounded-full border border-line bg-white px-4">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="자필 답변 이야기로 시작해 보세요"
              aria-label="메시지"
              className="w-full bg-transparent text-[13px] placeholder:text-[#B9B1A8]"
            />
          </div>
          <button
            type="submit"
            aria-label="보내기"
            disabled={!input.trim()}
            className="flex h-[46px] w-[46px] flex-none items-center justify-center rounded-full bg-wine text-white transition disabled:bg-[#C9AFB6]"
          >
            <Send className="h-[18px] w-[18px]" />
          </button>
        </form>
        <p className="mt-1.5 text-center text-[10.5px] text-faint">사진 · 연락처를 먼저 요구하면 대화가 종료돼요</p>
      </div>
    </div>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 text-wine" aria-hidden="true">
      <path d="M10 2.6l6 2.2v5.1c0 3.4-2.4 6.1-6 7.5-3.6-1.4-6-4.1-6-7.5V4.8l6-2.2z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M7.4 10l1.8 1.8 3.4-3.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
