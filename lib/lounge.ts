/**
 * 1기 대기 라운지 (`/lounge`) 공개 규칙 · 문구 · 임계값.
 *
 * 지금은 실측 인증 인원이 0~19명(초기)이라 숫자를 일절 보여주지 않는다.
 * 추후 Supabase 집계를 연결할 때는 `getLoungeTier(verifiedCount)`에 실측값만 넘기면
 * 1~19 / 20~59 / 60+ 구간에 맞는 항목만 자동으로 열린다.
 */

export const LOUNGE_OPEN_ISO = '2027-01-15T22:00:00+09:00';
export const LOUNGE_OPEN_MS = new Date(LOUNGE_OPEN_ISO).getTime();
export const LOUNGE_OPEN_TEXT = '2027-01-15(금) 22:00';
export const LOUNGE_OPEN_LONG = '2027년 1월 15일(금) 밤 10시';
export const LOUNGE_BATCH_LABEL = '수도권 1기';
export const LOUNGE_MATCH_DAYS = '매주 화·금 22:00';

export type LoungeTierId = 'seed' | 'growing' | 'nearly';

export type LoungeTier = {
  id: LoungeTierId;
  /** 화면에 쓰지 않는 내부 구간 기준 (1~19 / 20~59 / 60+) */
  min: number;
  max: number | null;
  label: string;
  /** 총 인증 인원 숫자 공개 여부 */
  showTotalCount: boolean;
  /** 권역 · 업종 · 연령대 단독 분포 공개 여부 */
  showDistributions: boolean;
  /** 합류 로그 공개 여부 */
  showJoinLog: boolean;
  /** 오픈 준비 게이지 공개 여부 */
  showProgress: boolean;
  /** 오픈 임박 게이지(강조) 공개 여부 */
  showNearGauge: boolean;
};

export const LOUNGE_TIERS: Record<LoungeTierId, LoungeTier> = {
  /** 1~19명 (실측 0명 포함) — 업종 배지 · 카운트다운 · 익명 손글씨만 */
  seed: {
    id: 'seed',
    min: 1,
    max: 19,
    label: '1~19명',
    showTotalCount: false,
    showDistributions: false,
    showJoinLog: false,
    showProgress: false,
    showNearGauge: false,
  },
  /** 20~59명 — 총 합산 인원 + 오픈 준비 게이지 + 단독 분포 + 합류 로그 */
  growing: {
    id: 'growing',
    min: 20,
    max: 59,
    label: '20~59명',
    showTotalCount: true,
    showDistributions: true,
    showJoinLog: true,
    showProgress: true,
    showNearGauge: false,
  },
  /** 60명+ — 위 항목 유지 + 오픈 임박 게이지 */
  nearly: {
    id: 'nearly',
    min: 60,
    max: null,
    label: '60명+',
    showTotalCount: true,
    showDistributions: true,
    showJoinLog: true,
    showProgress: true,
    showNearGauge: true,
  },
};

/** 실측 인증 인원 → 공개 범위. 0~19명은 모두 `seed`(숫자 비공개) 규칙을 따른다. */
export function getLoungeTier(verifiedCount: number): LoungeTier {
  const n = Number.isFinite(verifiedCount) ? Math.max(0, Math.floor(verifiedCount)) : 0;
  if (n >= LOUNGE_TIERS.nearly.min) return LOUNGE_TIERS.nearly;
  if (n >= LOUNGE_TIERS.growing.min) return LOUNGE_TIERS.growing;
  return LOUNGE_TIERS.seed;
}

/** 분포 버킷 최소 공개 단위 — 5명 미만은 `기타`로 합산한다. */
export const MIN_BUCKET_SIZE = 5;

export type Bucket = { key: string; label: string; count: number };

/**
 * 20명+ 구간에서만 쓰는 분포 버킷 정리.
 * 5명 미만 버킷은 하나의 `기타` 버킷으로 합산해 개별 식별을 막는다.
 */
export function collapseSmallBuckets(buckets: Bucket[], minSize = MIN_BUCKET_SIZE): Bucket[] {
  const kept: Bucket[] = [];
  let etc = 0;
  for (const b of buckets) {
    const count = Math.max(0, Math.floor(b.count));
    if (b.key === 'etc') {
      etc += count;
    } else if (count >= minSize) {
      kept.push({ ...b, count });
    } else if (count > 0) {
      etc += count;
    }
  }
  if (etc > 0) kept.push({ key: 'etc', label: '기타', count: etc });
  return kept.sort((a, b) => b.count - a.count);
}

/** 참여 예정 업종 배지 — 숫자 없이 업종 이름만 보여준다. */
export const LOUNGE_INDUSTRIES = [
  'IT',
  '금융',
  '외국계',
  '제조',
  '공공',
  '병원',
  '미디어',
  '유통',
  '스타트업',
] as const;

/** 익명 손글씨 한 줄 — 지금은 실제 참여자가 없어 예시만 보여준다. */
export const LOUNGE_HANDWRITING_EXAMPLE = {
  example: true,
  line: '같은 회사 사람이 아닌 것만으로도, 첫인사가 편해요.',
  caption: '실제 참여자 손글씨는 공개에 동의한 문장만 검수를 거쳐 올라와요.',
} as const;

/** 오늘의 한 줄 질문 — 1탭 투표, 결과 수치는 공개하지 않는다. */
export const LOUNGE_TODAY_QUESTION = {
  id: 'first-cafe-2026-12-28',
  text: '첫 만남 카페, 조용한 골목 vs 북적이는 곳?',
  options: [
    { id: 'quiet', label: '조용한 골목' },
    { id: 'busy', label: '북적이는 곳' },
  ],
} as const;

export type LoungeVoteOptionId = (typeof LOUNGE_TODAY_QUESTION.options)[number]['id'];

/** 이 기기에 저장해 둔 오늘의 선택 키 (날짜가 바뀌면 새 질문으로 초기화) */
export const LOUNGE_VOTE_STORAGE_KEY = 'dearhand.lounge.vote.v1';
