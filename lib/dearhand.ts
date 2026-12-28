export const SITE = {
  name: '디어핸드',
  englishName: 'DearHand',
  host: 'dearhand.com',
  url: 'https://dearhand.com',
  email: 'hello@dearhand.com',
  tagline: '얼굴 없이 손등과 손글씨로 먼저 만나는, 같은 회사 메일이 숨겨지는 직장인 소개팅',
  description:
    '얼굴 없이 손등과 손글씨로 먼저 만나는, 같은 회사 메일이 숨겨지는 직장인 소개팅 · 디어핸드. 2027년 1월 15일(금) 22:00 1기 오픈.',
} as const;

export const FREE_MAIL_DOMAINS = [
  'gmail.com',
  'naver.com',
  'daum.net',
  'hanmail.net',
  'kakao.com',
  'nate.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
  'tistory.com',
  'gmx.com',
  'qq.com',
  '163.com',
] as const;

export type EmailCheck =
  | { status: 'empty' }
  | { status: 'invalid' }
  | { status: 'freemail'; domain: string }
  | { status: 'company'; domain: string; masked: string };

const EMAIL_RE = /^[a-z0-9._%+-]+@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i;

export function maskDomain(domain: string): string {
  const parts = domain.split('.');
  if (parts.length < 2) return '****';
  const head = parts[0];
  const visible = head.slice(0, 1);
  return [visible + '****', ...parts.slice(1)].join('.');
}

export function checkWorkEmail(raw: string): EmailCheck {
  const value = raw.trim().toLowerCase();
  if (!value) return { status: 'empty' };
  const match = value.match(EMAIL_RE);
  if (!match) return { status: 'invalid' };
  const domain = match[1];
  if ((FREE_MAIL_DOMAINS as readonly string[]).includes(domain)) {
    return { status: 'freemail', domain };
  }
  if (!domain.includes('.')) return { status: 'invalid' };
  return { status: 'company', domain, masked: maskDomain(domain) };
}

/** What a verified business email shows on the public profile — never the company name. */
export const PROFILE_PREVIEW = {
  area: '판교',
  field: 'IT/서비스',
  age: '만 31세',
} as const;

export const TODAY_QUESTION = '올겨울 가장 기대되는 작은 순간은?';
export const TODAY_LABEL = '12월 11일 · 매일 0시 갱신';

export const MBTI_LIST = [
  'INTJ', 'INTP', 'ENTJ', 'ENTP',
  'INFJ', 'INFP', 'ENFJ', 'ENFP',
  'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ',
  'ISTP', 'ISFP', 'ESTP', 'ESFP',
] as const;

export type RhythmQuestion = {
  id: string;
  question: string;
  short: string;
  options: string[];
};

export const RHYTHM_QUESTIONS: RhythmQuestion[] = [
  {
    id: 'contact',
    question: '연락은 하루에 몇 번이 편해요?',
    short: '연락',
    options: ['2~3번', '5~10번', '수시로'],
  },
  {
    id: 'morning',
    question: '주말 아침은 어떻게 시작해요?',
    short: '주말 아침',
    options: ['늦잠', '러닝·산책', '브런치'],
  },
  {
    id: 'drink',
    question: '술은 얼마나 즐겨요?',
    short: '음주',
    options: ['거의 안 마셔요', '월 1~2회', '주 1회 이상'],
  },
  {
    id: 'smoke',
    question: '담배는 피워요?',
    short: '흡연',
    options: ['비흡연', '가끔', '매일'],
  },
  {
    id: 'home',
    question: '지금 사는 곳은 어디예요?',
    short: '거주',
    options: ['성수·판교', '서울 그 외', '경기·인천'],
  },
  {
    id: 'first',
    question: '처음 만나면 어디가 좋아요?',
    short: '첫 만남',
    options: ['조용한 카페', '전시·산책', '맛집·술'],
  },
];

export type Draft = {
  email?: string;
  domain?: string;
  masked?: string;
  hasHand?: boolean;
  hasAnswer?: boolean;
  mbti?: string;
  rhythm?: Record<string, string>;
};

const DRAFT_KEY = 'dearhand.draft.v1';
const MATCH_KEY = 'dearhand.match.v1';

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode / quota — the experience still works in memory */
  }
}

export const loadDraft = () => read<Draft>(DRAFT_KEY, {});
export const saveDraft = (draft: Draft) => write(DRAFT_KEY, draft);
export const loadMatchState = () => read<{ accepted?: boolean }>(MATCH_KEY, {});
export const saveMatchState = (state: { accepted?: boolean }) => write(MATCH_KEY, state);

export function clearLocalData() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DRAFT_KEY);
    window.localStorage.removeItem(MATCH_KEY);
  } catch {
    /* ignore */
  }
}
