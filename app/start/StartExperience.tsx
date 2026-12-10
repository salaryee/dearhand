'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  checkWorkEmail,
  loadDraft,
  MBTI_LIST,
  PROFILE_PREVIEW,
  RHYTHM_QUESTIONS,
  saveDraft,
  TODAY_LABEL,
  TODAY_QUESTION,
  type Draft,
} from '@/lib/dearhand';
import { Camera, CheckCircle, ChevronLeft, Hand, Lock, Pen, Sparkle } from '@/components/icons';
import answerSample from '@/public/images/answer-main.webp';
import handSample from '@/public/images/hand-user.webp';

const STEP_LABELS = ['직장 인증', '손등 · 자필', '마지막 확인'];

const STEP_CAPTION = [
  '3단계 중 1단계 · 약 2분 남았어요',
  '3단계 중 2단계 · 사진 두 장이면 끝나요',
  '3단계 중 3단계 · 고르는 데 1분이면 충분해요',
];

export function StartExperience() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [hand, setHand] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [mbti, setMbti] = useState('');
  const [rhythm, setRhythm] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const handInput = useRef<HTMLInputElement>(null);
  const answerInput = useRef<HTMLInputElement>(null);

  const check = checkWorkEmail(email);

  useEffect(() => {
    const draft = loadDraft();
    if (draft.email) setEmail(draft.email);
    if (draft.mbti) setMbti(draft.mbti);
    if (draft.rhythm) setRhythm(draft.rhythm);
    if (draft.hasHand) setHand('sample');
    if (draft.hasAnswer) setAnswer('sample');
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const rhythmDone = RHYTHM_QUESTIONS.filter((q) => rhythm[q.id]).length;
  const canNext =
    step === 0
      ? check.status === 'company'
      : step === 1
        ? Boolean(hand && answer)
        : rhythmDone === RHYTHM_QUESTIONS.length;

  const draft: Draft = {
    email: email.trim(),
    domain: check.status === 'company' ? check.domain : undefined,
    masked: check.status === 'company' ? check.masked : undefined,
    hasHand: hand === 'sample' || Boolean(hand),
    hasAnswer: answer === 'sample' || Boolean(answer),
    mbti,
    rhythm,
  };

  const saveToDevice = () => {
    saveDraft(draft);
    setToast('이 기기에 저장했어요');
  };

  const next = () => {
    if (!canNext) return;
    saveDraft(draft);
    if (step < 2) {
      setStep(step + 1);
    } else {
      router.push('/match');
    }
  };

  const pickFile = (kind: 'hand' | 'answer') => (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (kind === 'hand') setHand(url);
    else setAnswer(url);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-line/60 bg-bg/90 pl-1.5 pr-3 backdrop-blur-md">
        <Link href="/" aria-label="홈으로" className="flex h-9 w-9 items-center justify-center rounded-full text-ink">
          <ChevronLeft />
        </Link>
        <span className="text-[15px] font-semibold tracking-[-0.02em]">프로필 등록</span>
        <button type="button" onClick={saveToDevice} className="h-8 px-2 text-[12.5px] text-mute">
          저장
        </button>
      </header>

      <div className="pad pb-6 pt-4">
        <div className="flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step + 1}>
          {STEP_LABELS.map((label, i) => (
            <span
              key={label}
              className={`h-[3px] flex-1 rounded-full transition-colors ${i <= step ? 'bg-wine' : 'bg-line'}`}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11.5px] tracking-[-0.01em]">
          {STEP_LABELS.map((label, i) => (
            <span
              key={label}
              className={i === step ? 'font-semibold text-wine' : i < step ? 'text-ink2' : 'text-faint'}
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      <main className="pad flex-1">
        {step === 0 && (
          <section className="rise-in">
            <p className="eyebrow">Winter blind dating · 2026</p>
            <h1 className="h1 mt-2">
              인증은 회사로,
              <br />
              프로필은 손등으로.
            </h1>
            <p className="sub mt-2.5">
              회사명은 어디에도 남지 않아요.
              <br />
              같은 회사 사람이 봐도 알아보지 못하게요.
            </p>

            <div className="card mt-5">
              <div className="flex items-center justify-between">
                <span className="label">직장 이메일</span>
                {check.status === 'company' && <span className="chip chip-ok">인증 완료</span>}
              </div>

              <label className="mt-3 block">
                <span className="sr-only">직장 이메일</span>
                <div
                  className={`field ${check.status === 'freemail' || check.status === 'invalid' ? 'border-[#D9A9B1] bg-[#FDF7F8]' : ''}`}
                >
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    spellCheck={false}
                    placeholder="jiwon.lee@company.co.kr"
                    className="w-full bg-transparent placeholder:text-[#B9B1A8]"
                    aria-describedby="email-feedback"
                  />
                  {check.status === 'company' && (
                    <span className="ml-1 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-wine-soft text-wine">
                      <CheckCircle className="h-4 w-4" />
                    </span>
                  )}
                </div>
              </label>

              <div id="email-feedback" aria-live="polite">
                {check.status === 'empty' && (
                  <p className="note mt-2">
                    <Lock className="h-3.5 w-3.5 flex-none text-mute" />
                    회사 도메인만 확인해요. 메일은 읽지 않아요.
                  </p>
                )}
                {check.status === 'invalid' && (
                  <p className="note mt-2 text-[#9E3B4E]">
                    이메일 주소를 다시 확인해 주세요. 예: jiwon.lee@company.co.kr
                  </p>
                )}
                {check.status === 'freemail' && (
                  <p className="note mt-2 text-[#9E3B4E]">
                    {check.domain} 같은 무료 메일은 직장 인증에 쓸 수 없어요. 회사 도메인의 명함 이메일을 넣어주세요.
                  </p>
                )}
                {check.status === 'company' && (
                  <p className="note mt-2 text-ink2">
                    <Lock className="h-3.5 w-3.5 flex-none text-wine" />
                    <span>
                      회사 도메인만 확인했어요. 프로필에는 회사명 없이{' '}
                      <span className="whitespace-nowrap">업종 · 지역 · 나이</span>만 보여요.
                    </span>
                  </p>
                )}
              </div>

              {check.status !== 'company' && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEmail('jiwon.lee@naver.com')}
                    className="chip chip-line h-7 text-[11.5px]"
                  >
                    무료 메일 예시
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmail('jiwon.lee@acme.co.kr')}
                    className="chip chip-line h-7 text-[11.5px]"
                  >
                    회사 메일 예시
                  </button>
                </div>
              )}

              <div className="mt-4 rounded-field border border-[#F0E2E2] bg-wine-tint px-3.5 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] tracking-[0.02em] text-[#9C8F8B]">프로필에 보이는 정보</span>
                  <span className="flex items-center gap-1 text-[11.5px] font-medium text-wine">
                    <Lock className="h-3 w-3" /> 회사명 비공개
                  </span>
                </div>
                <p className="mt-1 text-[14px] font-semibold tracking-[-0.01em]">
                  {PROFILE_PREVIEW.area} · {PROFILE_PREVIEW.field} · {PROFILE_PREVIEW.age}
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-field border border-dashed border-line bg-[#FDFBF7] px-4 py-3.5">
              <p className="text-[12px] font-semibold tracking-[-0.01em]">명함 이메일을 쓰는 이유</p>
              <p className="mt-1 text-[12px] leading-[1.65] text-mute">
                직장인만 모이는 공간이라, 회사 도메인 메일이 확인된 사람만 등록할 수 있어요. 메일함은 읽지 않고 도메인만
                확인해요.
              </p>
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="rise-in">
            <p className="eyebrow">Hand, not face</p>
            <h1 className="h1 mt-2">
              얼굴 대신 손등,
              <br />
              말 대신 글씨.
            </h1>
            <p className="sub mt-2.5">잘 찍으려고 애쓰지 않아도 괜찮아요. 손등과 글씨는 숨길 수 없으니까요.</p>

            <div className="card mt-5">
              <div className="flex items-center justify-between">
                <span className="label">손등 사진</span>
                {hand ? <span className="chip chip-ok">1장 등록됨</span> : <span className="chip chip-line">필수</span>}
              </div>

              <div className="mt-3 flex items-start gap-3.5">
                <div className="relative h-[84px] w-[84px] flex-none overflow-hidden rounded-[14px] bg-[#EFE9E0]">
                  {hand ? (
                    hand === 'sample' ? (
                      <Image src={handSample} alt="등록한 손등 사진" fill sizes="84px" className="object-cover" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={hand} alt="등록한 손등 사진" className="h-full w-full object-cover" />
                    )
                  ) : (
                    <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-[10px] text-faint">
                      <Camera className="h-5 w-5" />
                      아직 없어요
                    </span>
                  )}
                  {hand && (
                    <span className="absolute bottom-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white/95 text-wine">
                      <CheckCircle className="h-4 w-4" />
                    </span>
                  )}
                </div>

                <ul className="flex-1 space-y-1.5 pt-0.5">
                  {['손등이 화면 가득 차게', '시계 · 소매 · 반지 그대로', '필터 없이 자연광에서'].map((t) => (
                    <li key={t} className="flex items-center gap-1.5 text-[12px] text-ink2">
                      <CheckCircle className="h-3.5 w-3.5 flex-none text-wine/70" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => handInput.current?.click()} className="btn-ghost flex-1">
                  <Camera className="h-3.5 w-3.5" />
                  {hand ? '다시 찍기' : '사진 올리기'}
                </button>
                <button type="button" onClick={() => setGuideOpen((v) => !v)} className="btn-ghost flex-1">
                  촬영 가이드
                </button>
              </div>
              <input ref={handInput} type="file" accept="image/*" className="hidden" onChange={pickFile('hand')} />

              {!hand && (
                <button type="button" onClick={() => setHand('sample')} className="mt-2 w-full text-[11.5px] text-mute underline underline-offset-4">
                  카메라 없이 예시 사진으로 체험하기
                </button>
              )}

              {guideOpen && (
                <ul className="mt-3 space-y-1.5 rounded-field bg-[#FBF9F6] px-3.5 py-3 text-[11.5px] leading-[1.6] text-mute">
                  <li>· 창가 자연광에서, 그림자가 손 위로 지지 않게</li>
                  <li>· 손등이 프레임을 가득 채우고 손끝은 살짝만</li>
                  <li>· 시계·반지·소매는 그대로 두어도 괜찮아요</li>
                  <li>· 보정 앱은 거치지 않아요. 원본 그대로 올려주세요</li>
                </ul>
              )}
            </div>

            <div className="card mt-3">
              <div className="flex items-center justify-between">
                <span className="label">
                  오늘의 자필 질문 <span className="ml-1 text-[11.5px] font-medium text-faint">{TODAY_LABEL}</span>
                </span>
                {answer ? <span className="chip chip-ok">등록 완료</span> : <span className="chip chip-line">필수</span>}
              </div>

              <p className="mt-3 flex items-start gap-2 text-[16px] font-medium leading-[1.45] tracking-[-0.03em]">
                <span className="mt-0.5 flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-wine font-serif text-[11px] text-white">
                  Q
                </span>
                {TODAY_QUESTION}
              </p>

              <div className="mt-3.5 flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => answerInput.current?.click()}
                  className="relative w-[112px] flex-none rotate-[-1.4deg] rounded-[4px] bg-white p-[3px] text-left shadow-paper"
                >
                  {answer ? (
                    answer === 'sample' ? (
                      <Image src={answerSample} alt="작성한 자필 답변" className="h-auto w-full rounded-[2px]" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={answer} alt="작성한 자필 답변" className="h-auto w-full rounded-[2px]" />
                    )
                  ) : (
                    <span className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-1 rounded-[2px] bg-[#FBF7EE] text-[11px] text-faint">
                      <Pen className="h-5 w-5" />
                      손글씨 사진
                    </span>
                  )}
                </button>

                <div className="flex-1 pt-0.5">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-wine">
                    <CheckCircle className="h-3.5 w-3.5" />
                    {answer ? '사진 등록 완료' : '종이에 직접 쓴 사진만'}
                  </p>
                  <p className="mt-1.5 text-[12px] leading-[1.6] text-mute">
                    캡처와 폰트 이미지는 등록 단계에서 반려돼요. 잘못 쓴 글씨도 그대로 올려주세요.
                  </p>
                  <button
                    type="button"
                    onClick={() => answerInput.current?.click()}
                    className="btn-ghost mt-2.5 h-8 text-[11.5px]"
                  >
                    {answer ? '다시 올리기' : '사진 올리기'}
                  </button>
                </div>
              </div>

              <input ref={answerInput} type="file" accept="image/*" className="hidden" onChange={pickFile('answer')} />

              {!answer && (
                <button type="button" onClick={() => setAnswer('sample')} className="mt-2 w-full text-[11.5px] text-mute underline underline-offset-4">
                  예시 답변으로 체험하기
                </button>
              )}
            </div>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] text-faint">
              <Lock className="h-3 w-3" />
              사진은 서로 수락하기 전까지 상대에게 보이지 않아요
            </p>
          </section>
        )}

        {step === 2 && (
          <section className="rise-in">
            <p className="eyebrow">Last step</p>
            <h1 className="h1 mt-2">
              마지막으로,
              <br />
              생활의 리듬만.
            </h1>
            <p className="sub mt-2.5">AI가 문체 · 생활 리듬 · 취향을 비교할 수 있게, 여섯 가지만 알려주세요.</p>

            <div className="card mt-5">
              <div className="flex items-center justify-between">
                <span className="label">MBTI</span>
                {mbti && <span className="chip chip-ok">{mbti}</span>}
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {MBTI_LIST.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setMbti(type)}
                    aria-pressed={mbti === type}
                    className={`h-9 rounded-[10px] border text-[12px] font-medium tracking-[0.02em] transition ${
                      mbti === type
                        ? 'border-wine bg-wine text-white'
                        : 'border-line bg-white text-ink2 hover:border-[#DCD2C4]'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-[11.5px] text-faint">모르면 비워두어도 괜찮아요. 나머지 답으로 매칭해요.</p>
            </div>

            {RHYTHM_QUESTIONS.map((q, i) => (
              <div key={q.id} className="card mt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="label">
                    <span className="mr-1.5 font-serif text-[11px] italic text-gold">{String(i + 1).padStart(2, '0')}</span>
                    {q.question}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {q.options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setRhythm((prev) => ({ ...prev, [q.id]: option }))}
                      aria-pressed={rhythm[q.id] === option}
                      className={`h-9 rounded-full border px-3.5 text-[12px] font-medium transition ${
                        rhythm[q.id] === option
                          ? 'border-wine bg-wine-soft text-wine'
                          : 'border-line bg-white text-ink2 hover:border-[#DCD2C4]'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="mt-4 rounded-field border border-line bg-white px-4 py-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold tracking-[0.02em] text-faint">등록 요약</span>
                <span className="text-[11.5px] text-mute">
                  {rhythmDone}/{RHYTHM_QUESTIONS.length} 문항 · MBTI {mbti || '미입력'}
                </span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-[12px] text-ink2">
                <li className="flex items-center gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5 text-wine/70" />
                  직장 인증 · {check.status === 'company' ? check.masked : '미완료'}
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5 text-wine/70" />
                  손등 사진 · {hand ? '1장' : '미등록'} / 자필 답변 · {answer ? '1장' : '미등록'}
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5 text-wine/70" />
                  프로필 공개 범위 · {PROFILE_PREVIEW.area} · {PROFILE_PREVIEW.field} · {PROFILE_PREVIEW.age}
                </li>
              </ul>
            </div>

            <p className="mt-3 text-center text-[11.5px] leading-[1.6] text-faint">
              입력한 내용은 서버로 보내지 않고, 이 기기의 브라우저에만 저장해요
            </p>
          </section>
        )}
      </main>

      <div className="sticky bottom-0 z-20 mt-6 border-t border-line/70 bg-bg/95 px-5 pb-5 pt-3 backdrop-blur-md">
        <button type="button" onClick={next} disabled={!canNext} className="btn btn-primary">
          {step < 2 ? (
            '다음 단계로'
          ) : (
            <>
              AI 추천 받기
              <Sparkle className="h-4 w-4" />
            </>
          )}
        </button>
        <p className="mt-2 text-center text-[11.5px] text-faint">{STEP_CAPTION[step]}</p>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink/90 px-4 py-2 text-[12px] text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      <div className="flex items-center justify-center gap-1.5 pb-4 text-[11px] text-faint">
        <Hand className="h-3 w-3" />
        디어핸드 체험판 · 실제 인증은 이뤄지지 않아요
      </div>
    </div>
  );
}
