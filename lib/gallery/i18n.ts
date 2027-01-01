/**
 * 5-locale dictionary for the hand gallery (UI v2 — Toss(TDS) style).
 * Default + fallback = `en`. UI copy on the gallery screens (`/`, `/upload`, `/h/[code]`)
 * never uses the words "dating" / "소개팅" / "정체" / "승률" (see plan constraint).
 *
 * Copy tone: plain, warm, readable at a glance — like saying it out loud in everyday
 * polite speech. No poetic lines, no developer jargon, no mechanical stats words.
 */
import type { AgeBand, HandType, Locale } from './types';

export type { AgeBand, HandType, Locale };

export const LOCALES: { code: Locale; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ko', label: '한국어' },
  { code: 'ja', label: '日本語' },
  { code: 'es', label: 'Español' },
  { code: 'zh-TW', label: '繁體中文' },
];

export function isLocaleCode(v: unknown): v is Locale {
  return v === 'en' || v === 'ko' || v === 'ja' || v === 'es' || v === 'zh-TW';
}

/**
 * Accept-Language / navigator.language → one of the 5 locales.
 * Anything outside the five falls back to `en`.
 */
export function normalizeLocale(raw: string | null | undefined): Locale | null {
  if (!raw) return null;
  const first = raw.split(',')[0]?.trim().toLowerCase() ?? '';
  if (!first) return null;
  const base = first.split(/[-_]/)[0];
  if (base === 'ko') return 'ko';
  if (base === 'ja') return 'ja';
  if (base === 'es') return 'es';
  if (base === 'zh') return 'zh-TW';
  if (base === 'en') return 'en';
  return null;
}

/** Parse an Accept-Language header by quality and pick the first supported locale. */
export function detectLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return 'en';
  const entries = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      let q = 1;
      for (const p of params) {
        const m = p.trim().match(/^q=([0-9.]+)$/);
        if (m) q = Number(m[1]) || 0;
      }
      return { tag: tag.trim().toLowerCase(), q };
    })
    .filter((e) => e.tag && e.q > 0)
    .sort((a, b) => b.q - a.q);

  for (const e of entries) {
    const hit = normalizeLocale(e.tag);
    if (hit) return hit;
  }
  return 'en';
}

export type Dict = {
  langName: string;
  common: {
    wordmark: string;
    langSwitch: string;
    loading: string;
    error: string;
    backHome: string;
    privacyLabel: string;
    close: string;
  };
  /** first-visit home (`/`) — one-screen TDS landing: AI first-impression report */
  home: {
    eyebrow: string;
    /** bold title line 1 (`내 손등 첫인상,`) */
    title1: string;
    /** bold title line 2 (`AI가 바로 읽어드려요`) */
    title2: string;
    sub: string;
    /** badge on the AI report preview card (`AI 리포트 미리보기`) */
    previewBadge: string;
    /** trust chip 1 (`직접 찍은 사진만`) */
    chipLive: string;
    /** trust chip 2 (`AI 첫인상 리포트`) */
    chipAi: string;
    /** blue CTA to `/upload` (`내 손등 AI 리포트 받기`) */
    cta: string;
    /** small secondary link to `/play` when the duel is open (`1:1 비교 보기`) */
    compare: string;
    /** small secondary link while the 10-photo gate is closed (`1:1 비교 · {n}/10`) */
    compareLocked: string;
    /** preview card mini flow — step 1 (`사진 1장`) */
    flowPhoto: string;
    /** preview card mini flow — step 2 (`AI 리포트`) */
    flowReport: string;
    /** 1-line flag capsule when no real hand exists yet (`첫 참여 국가가 되어 보세요`) */
    flagEmpty: string;
    /** 1-line flag capsule (1–99 real hands): `{n}개국 참여 중` */
    flagCountries: string;
  };
  battle: {
    /** ① blind screen title / subtitle */
    title: string;
    sub: string;
    /** ② reveal screen title / subtitle */
    revealTitle: string;
    revealSub: string;
    /** `?ref=` one-pick banner (blind screen) */
    refBanner: string;
    /** `10명 중 {n}명이 끌렸어요` — `{n}` is 1..10 */
    tenWord: string;
    /** shown instead of a number while the sample is too small */
    collecting: string;
    /** selected-card badge */
    pickedBadge: string;
    /** summary box label: `고른 손의 한 줄 인상 · {손 유형}` */
    summaryLabel: string;
    /** reveal v2 — light note card label (`한 줄 인상`) */
    noteLabel: string;
    /** reveal v2 — under the blue `10명 중 {n}명` number (`이 손에 끌렸어요`) */
    pickedLabel: string;
    /** reveal v2 — small label above the compared hand row (`함께 비교한 다른 손`) */
    otherLabel: string;
    /** reveal v2 — `{ym} 기록` sub line */
    recorded: string;
    /** blue next CTA */
    next: string;
    /** under the CTA: `내 손 결과 카드까지 {n}번 남았어요` */
    remaining: string;
    /** under the CTA once unlocked */
    subUnlocked: string;
    /** real-hand gate on `/play` — shown while no gender has the minimum real hands */
    gateTitle: string;
    /** `10장이 모이면 바로 열려요 · 현재 {n}/10` */
    gateSub: string;
    gateCta: string;
    /** label on the gate progress card (`모인 사진`) */
    gateCountLabel: string;
    coldTitle: string;
    coldBody: string;
    coldCta: string;
    /** ③ unlock modal */
    unlockTitle: string;
    unlockRow1: string;
    unlockRow2: string;
    unlockCta: string;
    unlockLater: string;
    /** reveal v2 — blue CTA once the visitor has their own hand up (`/h/[code]`) */
    myCardCta: string;
    /** reveal v2 — quiet secondary button after 3 / 3 (`다음 손 보기`) */
    keepExploring: string;
    /** top-right pill once unlocked, before uploading their own hand */
    pillUpload: string;
    /** top-right pill once the visitor's own result card exists */
    pillCard: string;
  };
  upload: {
    step: string;
    qrTitle: string;
    qrBody: string;
    qrUseDevice: string;
    camBack: string;
    camTip: string;
    timer: string;
    safariHint: string;
    capture: string;
    retake: string;
    camError: string;
    camDenied: string;
    camRetry: string;
    stepHandPending: string;
    stepSafePending: string;
    stepNotePending: string;
    stepHandDone: string;
    stepSafeDone: string;
    stepNoteDoing: string;
    stepNoteDone: string;
    stepChecking: string;
    gender: string;
    female: string;
    male: string;
    femaleF: string;
    maleM: string;
    age: string;
    country: string;
    countryAuto: string;
    handWork: string;
    submit: string;
    rejNotHand: string;
    rejUnsafe: string;
    rejSpoof: string;
    rejGeneric: string;
    retakeAfterReject: string;
    adultLabel: string;
    circuitOpen: string;
    ipLimit: string;
  };
  result: {
    /** short single-line middle metric: `10명 중 {n}명` */
    tenShort: string;
    /** `10명 중 {n}명이 끌렸어요` — `{n}` is 1..10 */
    tenWord: string;
    top: string;
    amongF: string;
    amongM: string;
    pickedByMen: string;
    pickedByWomen: string;
    matches: string;
    collectingEarly: string;
    visitedCountries: string;
    moreCountries: string;
    resonantEmpty: string;
    boostTitle: string;
    boostSub: string;
    boostPill: string;
    boostActive: string;
    saveStory: string;
    copyLink: string;
    copied: string;
    deleteLabel: string;
    deleteTitle: string;
    deleteBody: string;
    deleteConfirm: string;
    deleteCancel: string;
    deleteOnlyOwner: string;
    notFoundTitle: string;
    notFoundBody: string;
    notFoundCta: string;
    storySaved: string;
    storyHint: string;
    close: string;
    justAdded: string;
    /** result card v2 — blue badge on the report card (`첫인상 리포트`) */
    impressionBadge: string;
    /** result card v3 — 4-axis archetype section title (`손등 4축 유형`) */
    typeSectionTitle: string;
    /** result card v2 legacy — `손등 분위기 균형` section title (rows stored before v3) */
    balanceTitle: string;
    /** result card v2 — right side of the balance header (`사진 인상 기준`) */
    balanceSub: string;
    /** result card v2 — live choice box title (`사람들의 실제 선택`) */
    liveTitle: string;
    /** result card v2 — live choice box sub line (small sample / general) */
    liveSub: string;
    /** result card v2 — unit under `6 / 10` (`명 호감`) */
    liveUnit: string;
    /** result card v2 — honest small-sample line, `{n}` = number of people so far (`아직 {n}명 참여 중`) */
    waiting: string;
    /** result card v2 — primary CTA (`링크 보내고 내 첫인상 물어보기`) */
    shareCta: string;
    /** result card v2 — secondary CTA (`이미지 카드로 저장하기`) */
    saveImage: string;
  };
  handTypes: Record<HandType, string>;
  ageBands: Record<AgeBand, string>;
  /** objective "domain" phrases used by the mock note writer */
  noteDomains: Record<HandType, string>;
  /** two warm note templates per locale; `{d}` is replaced by noteDomains[handType] */
  noteTemplates: [string, string];
};

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

const EN: Dict = {
  langName: 'English',
  common: {
    wordmark: 'DearHand',
    langSwitch: 'Language',
    loading: 'Loading…',
    error: 'Something went wrong. Please try again.',
    backHome: 'Back to the hands',
    privacyLabel: 'Removal requests',
    close: 'Close',
  },
  home: {
    eyebrow: 'Global hand-back first impressions',
    title1: 'Your hand’s first impression,',
    title2: 'read by AI right away',
    sub: 'One photo, and AI scores four axes and names your hand type right away',
    previewBadge: 'AI report preview',
    chipLive: 'Only live photos',
    chipAi: 'AI first-impression report',
    cta: 'Get my hand’s AI report',
    compare: 'See 1:1 comparisons',
    compareLocked: '1:1 compare · {n}/10',
    flowPhoto: '1 photo',
    flowReport: 'AI report',
    flagEmpty: 'Be the first country to join',
    flagCountries: '{n} countries joined',
  },
  battle: {
    title: 'Pick the hand you like',
    sub: 'The moment you pick, its country and story open up',
    revealTitle: 'Here’s the story of the hand you picked',
    revealSub: 'See which country it’s from and what everyday life shaped it',
    refBanner: 'You came from a shared link. Pick the hand you like.',
    tenWord: '{n} in 10 chose this hand',
    collecting: 'Gathering first impressions',
    pickedBadge: 'Your pick',
    summaryLabel: 'One-line impression',
    noteLabel: 'One-line impression',
    pickedLabel: 'chose this hand',
    otherLabel: 'The other hand you compared',
    recorded: '{ym}',
    next: 'See the next hand',
    remaining: 'Only {n} more to go for your own result card',
    subUnlocked: 'You can add your hand now',
    coldTitle: 'No hands to show right now',
    coldBody: 'Check back in a bit. New hands come in every day.',
    coldCta: 'Refresh',
    unlockTitle: 'Shall we add your hand too?',
    unlockRow1: 'Live camera only · no album uploads',
    unlockRow2: 'AI safety check · hand back and clean photo',
    unlockCta: 'Photograph my hand',
    unlockLater: 'I’ll keep looking around',
    myCardCta: 'See my result card',
    keepExploring: 'Keep looking around',
    pillUpload: 'Add my hand ›',
    pillCard: 'My card ›',
    gateTitle: 'Not enough photos to compare yet',
    gateSub: 'It opens as soon as 10 photos are in · {n}/10 now',
    gateCta: 'Add my hand',
    gateCountLabel: 'Photos in',
  },
  upload: {
    step: 'STEP 2 / 2',
    qrTitle: 'Open the camera on your phone',
    qrBody:
      "Scan the QR code with your phone camera. You can't pick from your album — hands are taken right here, live.",
    qrUseDevice: "Use this device's camera instead",
    camBack: 'Rear camera',
    camTip: 'Lay your hand on a desk and snap · A bright spot works best',
    timer: '3s timer',
    safariHint: "Camera won't open? Open in Safari",
    capture: 'Take photo',
    retake: 'Retake',
    camError: "Camera isn't available. Allow camera access and try again.",
    camDenied: 'Camera access is blocked. Allow it in your browser, then try again.',
    camRetry: 'Try again',
    stepHandPending: 'Hand photo check',
    stepSafePending: 'Safety & spoof check',
    stepNotePending: 'One-line note',
    stepHandDone: 'Hand photo confirmed',
    stepSafeDone: 'Safety & spoof check passed',
    stepNoteDoing: 'Writing your one-line note…',
    stepNoteDone: 'Your one-line note is ready',
    stepChecking: 'Checking…',
    gender: 'Gender',
    female: 'Female',
    male: 'Male',
    femaleF: 'Female (F)',
    maleM: 'Male (M)',
    age: 'Age group',
    country: 'Country',
    countryAuto: 'auto-detected',
    handWork: 'What your hands mostly do',
    submit: 'Create my result card',
    rejNotHand: "We couldn't see your hand back clearly. Fit it inside the frame and take it again.",
    rejUnsafe: 'Just your hand back, nothing else in the photo. Please take it again.',
    rejSpoof: 'That looks like a photo of a screen or a print. Take a photo of your real hand now.',
    rejGeneric: "We couldn't confirm the photo. Please take another one.",
    retakeAfterReject: 'Retake photo',
    adultLabel: 'I am 18 or older, and this is my own hand.',
    circuitOpen: 'No more new spots today. Come back tomorrow.',
    ipLimit: "You've reached 3 checks today. Try again tomorrow.",
  },
  result: {
    tenShort: '{n} in 10',
    tenWord: '{n} in 10 chose this hand',
    top: 'Top {p}%',
    amongF: 'Among women',
    amongM: 'Among men',
    pickedByMen: 'Chosen by men',
    pickedByWomen: 'Chosen by women',
    matches: 'Times compared',
    collectingEarly: 'Gathering first impressions',
    visitedCountries: '{n} countries visited',
    moreCountries: '+{n} more',
    resonantEmpty: 'No votes from other countries yet',
    boostTitle: 'Pick 5 times → +10 guaranteed showings',
    boostSub: 'Make 5 picks and your hand gets priority in the next matchup',
    boostPill: '{n} / 5 picks',
    boostActive: 'Guaranteed showings: +{r} left',
    saveStory: 'Save story card PNG',
    copyLink: 'Copy unique link',
    copied: 'Link copied',
    deleteLabel: 'Delete now with delete token',
    deleteTitle: 'Delete this hand?',
    deleteBody: "Your hand and card are gone right away. You can't undo this.",
    deleteConfirm: 'Delete for good',
    deleteCancel: 'Keep it',
    deleteOnlyOwner: 'You can only delete this hand on the device where you uploaded it.',
    notFoundTitle: 'This hand is no longer public',
    notFoundBody: 'The owner removed it or it was hidden after reports. Plenty of other hands are waiting.',
    notFoundCta: 'See other hands →',
    storySaved: 'Story card saved',
    storyHint: "If the download didn't start, press and hold the image below to save it.",
    close: 'Close',
    justAdded: 'Your hand is up. Share your link to get votes faster.',
    impressionBadge: 'First impression',
    typeSectionTitle: '4-axis hand type',
    balanceTitle: 'Hand-back mood balance',
    balanceSub: 'Based on the photo',
    liveTitle: 'What people actually chose',
    liveSub: 'It changes as people pick',
    liveUnit: 'liked it',
    waiting: 'Only {n} people joined so far',
    shareCta: 'Share link, ask my first impression',
    saveImage: 'Save as image card',
  },
  handTypes: {
    keyboard_office: 'Keyboard & Office',
    craft_kitchen: 'Craft & Kitchen',
    draw_design: 'Draw & Design',
    music_art: 'Music & Art',
    care_health: 'Care & Health',
    tools_field: 'Tools & Field',
    sports_fitness: 'Sports & Fitness',
    service_drive: 'Service & Drive',
    home_family: 'Home & Family',
    study_other: 'Study & Other',
  },
  ageBands: { '20s': '20s', '30s': '30s', '40s': '40s', '50s+': '50s+' },
  noteDomains: {
    keyboard_office: 'a keyboard and a desk',
    craft_kitchen: 'a kitchen and a workbench',
    draw_design: 'a drawing desk',
    music_art: 'an instrument and a stage',
    care_health: 'care work',
    tools_field: 'tools and a work site',
    sports_fitness: 'training and the gym',
    service_drive: 'a shop counter and a driver\u2019s seat',
    home_family: 'home and family',
    study_other: 'books and study',
  },
  noteTemplates: [
    'A hand that spends every day with {d}. Calm, and easy to trust.',
    'Most days go to {d}. Years of it show in this hand.',
  ],
};

const KO: Dict = {
  langName: '한국어',
  common: {
    wordmark: 'DearHand',
    langSwitch: '언어',
    loading: '불러오는 중…',
    error: '문제가 생겼어요. 다시 시도해 주세요.',
    backHome: '손 모아보기로 돌아가기',
    privacyLabel: '삭제 요청',
    close: '닫기',
  },
  home: {
    eyebrow: '글로벌 손등 첫인상',
    title1: '내 손등 첫인상,',
    title2: 'AI가 바로 읽어드려요',
    sub: '사진 한 장 올리면 유형 코드·4축 점수·키워드까지 바로 정리해 드려요',
    previewBadge: 'AI 리포트 미리보기',
    chipLive: '직접 찍은 사진만',
    chipAi: 'AI 첫인상 리포트',
    cta: '내 손등 AI 리포트 받기',
    compare: '1:1 비교 보기',
    compareLocked: '1:1 비교 · {n}/10',
    flowPhoto: '사진 1장',
    flowReport: 'AI 리포트',
    flagEmpty: '첫 참여 국가가 되어 보세요',
    flagCountries: '{n}개국 참여 중',
  },
  battle: {
    title: '호감 가는 손을 골라보세요',
    sub: '고르는 순간, 그 손의 나라와 이야기가 열려요',
    revealTitle: '방금 고른 손의 이야기예요',
    revealSub: '어느 나라, 어떤 일상의 손인지 확인해 보세요',
    refBanner: '공유 링크로 오셨어요. 마음이 가는 손을 골라보세요.',
    tenWord: '10명 중 {n}명이 끌렸어요',
    collecting: '첫인상 쌓이는 중',
    pickedBadge: '내 선택',
    summaryLabel: '고른 손의 한 줄 인상',
    noteLabel: '한 줄 인상',
    pickedLabel: '이 손에 끌렸어요',
    otherLabel: '함께 비교한 다른 손',
    recorded: '{ym} 기록',
    next: '다음 손 보기',
    remaining: '내 손 결과 카드까지 {n}번 남았어요',
    subUnlocked: '이제 내 손도 올릴 수 있어요',
    coldTitle: '지금은 보여줄 손이 없어요',
    coldBody: '잠시 뒤 다시 들러 주세요. 새 손이 매일 올라와요.',
    coldCta: '다시 불러오기',
    unlockTitle: '내 손도 올려볼까요?',
    unlockRow1: '실시간 촬영 전용 · 앨범에서는 고를 수 없어요',
    unlockRow2: 'AI 안심 확인 · 손등인지, 문제없는 사진인지 봐요',
    unlockCta: '내 손등 찍기',
    unlockLater: '계속 둘러볼게요',
    myCardCta: '내 결과 카드 보기',
    keepExploring: '계속 둘러보기',
    pillUpload: '내 손 찍기 ›',
    pillCard: '내 카드 ›',
    gateTitle: '아직 비교할 사진이 부족해요',
    gateSub: '10장이 모이면 바로 열려요 · 현재 {n}/10',
    gateCta: '내 손등 올리기',
    gateCountLabel: '모인 사진',
  },
  upload: {
    step: 'STEP 2 / 2',
    qrTitle: '휴대폰으로 카메라를 열어 주세요',
    qrBody: '휴대폰 카메라로 QR을 찍어 주세요. 손등은 앨범에서 고를 수 없고, 지금 그 자리에서 직접 찍어야 해요.',
    qrUseDevice: '이 기기의 카메라로 계속하기',
    camBack: '후면 카메라',
    camTip: '손등은 책상에 내려놓고 찰칵 · 밝은 곳이 좋아요',
    timer: '3s 타이머',
    safariHint: '카메라가 안 열리면 Safari로 열기',
    capture: '손등 찍기',
    retake: '다시 찍기',
    camError: '카메라를 쓸 수 없어요. 카메라 권한을 허용하고 다시 시도해 주세요.',
    camDenied: '카메라 권한이 막혀 있어요. 브라우저에서 허용한 뒤 다시 시도해 주세요.',
    camRetry: '다시 시도',
    stepHandPending: '손등 사진 확인',
    stepSafePending: '안심 · 도용 검사',
    stepNotePending: '한 줄 인상 작성',
    stepHandDone: '손등 사진 확인됨',
    stepSafeDone: '안심 · 도용 검사 통과',
    stepNoteDoing: '한 줄 인상 작성 중…',
    stepNoteDone: '한 줄 인상 준비됨',
    stepChecking: '확인 중…',
    gender: '성별',
    female: '여성',
    male: '남성',
    femaleF: '여성 (F)',
    maleM: '남성 (M)',
    age: '연령대',
    country: '국가',
    countryAuto: '자동 감지',
    handWork: '손이 주로 하는 일',
    submit: '내 결과 카드 만들기',
    rejNotHand: '손등이 잘 안 담겼어요. 점선 안에 손등을 맞춰 한 번 더 찍어 주세요.',
    rejUnsafe: '손등만 나온 사진이면 돼요. 다시 찍어 주세요.',
    rejSpoof: '화면이나 사진을 다시 찍은 것 같아요. 지금 손등을 바로 찍어 주세요.',
    rejGeneric: '사진을 확인하지 못했어요. 한 번 더 찍어 주세요.',
    retakeAfterReject: '다시 찍기',
    adultLabel: '만 19세 이상 성인이며 본인 손입니다',
    circuitOpen: '오늘은 새로 올릴 수 있는 자리가 다 찼어요. 내일 다시 와 주세요.',
    ipLimit: '오늘은 3번까지 확인할 수 있어요. 내일 다시 시도해 주세요.',
  },
  result: {
    tenShort: '10명 중 {n}명',
    tenWord: '10명 중 {n}명이 끌렸어요',
    top: '상위 {p}%',
    amongF: '여성 중',
    amongM: '남성 중',
    pickedByMen: '남성의 선택',
    pickedByWomen: '여성의 선택',
    matches: '비교 횟수',
    collectingEarly: '첫인상 쌓이는 중',
    visitedCountries: '{n}개국 방문',
    moreCountries: '외 {n}개국',
    resonantEmpty: '아직 다른 나라 투표는 없어요',
    boostTitle: '5번 고르면 확정 노출 +10회',
    boostSub: '5번 고르면 내 손이 다음 대결에 우선 올라가요',
    boostPill: '{n} / 5번',
    boostActive: '확정 노출 +{r}번 남음',
    saveStory: '스토리 카드 PNG 저장',
    copyLink: '고유 링크 복사',
    copied: '링크를 복사했어요',
    deleteLabel: '삭제 토큰으로 즉시 파기',
    deleteTitle: '이 손을 삭제할까요?',
    deleteBody: '손등과 카드가 바로 사라져요. 되돌릴 수 없어요.',
    deleteConfirm: '영구 삭제',
    deleteCancel: '그대로 두기',
    deleteOnlyOwner: '삭제는 등록한 기기에서만 할 수 있어요.',
    notFoundTitle: '이 손은 더 이상 공개되지 않아요',
    notFoundBody: '등록자가 삭제했거나 신고로 숨겨졌어요. 다른 손들이 기다리고 있어요.',
    notFoundCta: '다른 손 보러 가기 →',
    storySaved: '스토리 카드를 저장했어요',
    storyHint: '저장이 시작되지 않으면 아래 이미지를 길게 눌러 저장해 주세요.',
    close: '닫기',
    justAdded: '내 손이 올라갔어요. 링크를 공유하면 투표가 더 빨리 쌓여요.',
    impressionBadge: '첫인상 리포트',
    typeSectionTitle: '손등 4축 유형',
    balanceTitle: '손등 분위기 균형',
    balanceSub: '사진 인상 기준',
    liveTitle: '사람들의 실제 선택',
    liveSub: '친구가 고를 때마다 숫자가 바뀌어요',
    liveUnit: '명 호감',
    waiting: '아직 {n}명 참여 중',
    shareCta: '링크 보내고 내 첫인상 물어보기',
    saveImage: '이미지 카드로 저장하기',
  },
  handTypes: {
    keyboard_office: '키보드 & 사무',
    craft_kitchen: '요리 & 공방',
    draw_design: '그림 & 디자인',
    music_art: '음악 & 예술',
    care_health: '케어 & 건강',
    tools_field: '현장 & 도구',
    sports_fitness: '스포츠 & 운동',
    service_drive: '서비스 & 운전',
    home_family: '집 & 가족',
    study_other: '공부 & 기타',
  },
  ageBands: { '20s': '20대', '30s': '30대', '40s': '40대', '50s+': '50대+' },
  noteDomains: {
    keyboard_office: '키보드와 책상',
    craft_kitchen: '주방과 작업대',
    draw_design: '그림 작업대',
    music_art: '악기와 무대',
    care_health: '돌봄 현장',
    tools_field: '공구와 현장',
    sports_fitness: '운동과 훈련',
    service_drive: '매장과 운전석',
    home_family: '집안일',
    study_other: '책과 공부',
  },
  noteTemplates: [
    '매일 {d}에 손을 대는 손이에요. 차분하고 믿음이 가요.',
    '하루 대부분을 {d}에 써요. 오래 해 온 일이 손에 그대로 남아 있어요.',
  ],
};

const JA: Dict = {
  langName: '日本語',
  common: {
    wordmark: 'DearHand',
    langSwitch: '言語',
    loading: '読み込み中…',
    error: '問題が起きました。もう一度お試しください。',
    backHome: 'ギャラリーに戻る',
    privacyLabel: '削除のご依頼',
    close: '閉じる',
  },
  home: {
    eyebrow: '世界の手の甲の第一印象',
    title1: '手の甲の第一印象、',
    title2: 'AIがすぐに読み解きます',
    sub: '写真1枚で、タイプコード・4軸スコア・キーワードまでAIがすぐ読み取ります',
    previewBadge: 'AIレポートのプレビュー',
    chipLive: 'その場で撮った写真だけ',
    chipAi: 'AI第一印象レポート',
    cta: '手の甲のAIレポートを受け取る',
    compare: '1:1比較を見る',
    compareLocked: '1:1比較 · {n}/10',
    flowPhoto: '写真1枚',
    flowReport: 'AIレポート',
    flagEmpty: '最初の参加国になってみませんか',
    flagCountries: '{n}か国が参加中',
  },
  battle: {
    title: '好みの手を選んでみてください',
    sub: '選んだ瞬間、その手の国と物語が開きます',
    revealTitle: 'いま選んだ手のおはなしです',
    revealSub: 'どこの国で、どんな毎日を過ごす手なのか見てみましょう',
    refBanner: '共有リンクから来ました。気になる手を選んでみてください。',
    tenWord: '10人中{n}人が選びました',
    collecting: '第一印象を集めています',
    pickedBadge: 'あなたの選択',
    summaryLabel: '選んだ手のひとこと印象',
    noteLabel: 'ひとこと印象',
    pickedLabel: 'この手に惹かれました',
    otherLabel: '一緒に比べたもう一方の手',
    recorded: '{ym} 記録',
    next: '次の手を見る',
    remaining: 'あなたの結果カードまであと {n} 回',
    subUnlocked: 'もう自分の手を載せられます',
    coldTitle: 'いま見せられる手がありません',
    coldBody: 'しばらくしてからもう一度のぞいてみてください。新しい手が毎日増えています。',
    coldCta: '再読み込み',
    unlockTitle: '自分の手も載せてみませんか？',
    unlockRow1: 'その場で撮影のみ · アルバムからは選べません',
    unlockRow2: 'AIが安心チェック · 手の甲か、危ない写真でないか',
    unlockCta: '手の甲を撮る',
    unlockLater: 'このまま見て回ります',
    myCardCta: '結果カードを見る',
    keepExploring: 'もっと見て回る',
    pillUpload: '手を載せる ›',
    pillCard: 'マイカード ›',
    gateTitle: 'まだ比べられる写真が足りません',
    gateSub: '10枚そろうとすぐに開きます · 現在 {n}/10',
    gateCta: '手の甲を載せる',
    gateCountLabel: '集まった写真',
  },
  upload: {
    step: 'STEP 2 / 2',
    qrTitle: 'スマホでカメラを開いてください',
    qrBody:
      'スマホのカメラで QR コードを読み取ってください。アルバムからは選べません。手の甲はその場で撮影します。',
    qrUseDevice: 'この端末のカメラを使う',
    camBack: '背面カメラ',
    camTip: '手の甲は机に置いてパシャリ · 明るい場所がおすすめ',
    timer: '3秒タイマー',
    safariHint: 'カメラが開かないときは Safari で開く',
    capture: '手の甲を撮る',
    retake: '撮り直す',
    camError: 'カメラを使えません。カメラの許可を確認して、もう一度お試しください。',
    camDenied: 'カメラの利用がブロックされています。ブラウザで許可してから、もう一度お試しください。',
    camRetry: 'もう一度試す',
    stepHandPending: '手の甲の写真チェック',
    stepSafePending: '安全・不正利用チェック',
    stepNotePending: 'ひと言の作成',
    stepHandDone: '手の甲の写真を確認',
    stepSafeDone: '安全・不正利用チェック合格',
    stepNoteDoing: 'ひと言を書いています…',
    stepNoteDone: 'ひと言の準備ができました',
    stepChecking: '確認中…',
    gender: '性別',
    female: '女性',
    male: '男性',
    femaleF: '女性 (F)',
    maleM: '男性 (M)',
    age: '年齢層',
    country: '国',
    countryAuto: '自動検出',
    handWork: '手が主にしていること',
    submit: '結果カードを作る',
    rejNotHand: '手の甲がはっきり写っていません。点線の枠に合わせて、もう一度撮ってください。',
    rejUnsafe: '手の甲だけが写った写真で大丈夫です。もう一度撮ってください。',
    rejSpoof: '画面や写真を撮ったもののようです。今、手の甲をそのまま撮ってください。',
    rejGeneric: '写真を確認できませんでした。もう一度撮ってください。',
    retakeAfterReject: '撮り直す',
    adultLabel: '18 歳以上で、自分の手の甲の写真です。',
    circuitOpen: '今日は新しく載せられる枠がいっぱいです。また明日来てください。',
    ipLimit: '今日の確認は 3 回までです。また明日お試しください。',
  },
  result: {
    tenShort: '10人中{n}人',
    tenWord: '10人中{n}人が選びました',
    top: '上位 {p}%',
    amongF: '女性の中で',
    amongM: '男性の中で',
    pickedByMen: '男性の選択',
    pickedByWomen: '女性の選択',
    matches: '比較回数',
    collectingEarly: '第一印象を集めています',
    visitedCountries: '{n} か国が訪問',
    moreCountries: '他 {n} か国',
    resonantEmpty: 'まだほかの国の投票はありません',
    boostTitle: '5回選ぶと確定表示 +10回',
    boostSub: '5 回選ぶと、あなたの手が次の対戦に優先して出ます',
    boostPill: '{n} / 5 回',
    boostActive: '確定表示 あと {r} 回',
    saveStory: 'ストーリーカード PNG 保存',
    copyLink: '専用リンクをコピー',
    copied: 'リンクをコピーしました',
    deleteLabel: '削除トークンですぐ削除',
    deleteTitle: 'この手を削除しますか？',
    deleteBody: '手とカードはすぐに消えます。元には戻せません。',
    deleteConfirm: '完全に削除',
    deleteCancel: '残す',
    deleteOnlyOwner: '削除できるのは、載せた端末だけです。',
    notFoundTitle: 'この手はもう公開されていません',
    notFoundBody: '本人が削除したか、報告で非表示になりました。ほかの手が待っています。',
    notFoundCta: 'ほかの手を見る →',
    storySaved: 'ストーリーカードを保存しました',
    storyHint: 'ダウンロードが始まらないときは、下の画像を長押しして保存してください。',
    close: '閉じる',
    justAdded: 'あなたの手が載りました。リンクを共有すると投票が早く集まります。',
    impressionBadge: '第一印象レポート',
    typeSectionTitle: '手の甲の4軸タイプ',
    balanceTitle: '手の甲の雰囲気バランス',
    balanceSub: '写真の印象基準',
    liveTitle: 'みんなの実際の選択',
    liveSub: '誰かが選ぶたびに数字が変わります',
    liveUnit: '人が好印象',
    waiting: 'まだ {n} 人だけ参加中',
    shareCta: 'リンクを送って第一印象を聞いてみる',
    saveImage: '画像カードとして保存',
  },
  handTypes: {
    keyboard_office: 'キーボード・事務',
    craft_kitchen: '料理・工房',
    draw_design: '絵・デザイン',
    music_art: '音楽・芸術',
    care_health: 'ケア・健康',
    tools_field: '現場・道具',
    sports_fitness: 'スポーツ・運動',
    service_drive: '接客・運転',
    home_family: '家事・家族',
    study_other: '勉強・その他',
  },
  ageBands: { '20s': '20代', '30s': '30代', '40s': '40代', '50s+': '50代+' },
  noteDomains: {
    keyboard_office: 'キーボードと机',
    craft_kitchen: '台所と作業台',
    draw_design: '絵を描く机',
    music_art: '楽器と舞台',
    care_health: 'ケアの現場',
    tools_field: '道具と現場',
    sports_fitness: '運動とトレーニング',
    service_drive: '店先と運転席',
    home_family: '家事',
    study_other: '本と勉強',
  },
  noteTemplates: [
    '毎日{d}に手を置いている手です。落ち着いていて、どこか頼れます。',
    '一日の大半を{d}に使っています。長年の癖がそのまま手に残っています。',
  ],
};

const ES: Dict = {
  langName: 'Español',
  common: {
    wordmark: 'DearHand',
    langSwitch: 'Idioma',
    loading: 'Cargando…',
    error: 'Algo salió mal. Inténtalo de nuevo.',
    backHome: 'Volver a la galería',
    privacyLabel: 'Solicitudes de eliminación',
    close: 'Cerrar',
  },
  home: {
    eyebrow: 'Primera impresión global',
    title1: 'Tu mano, leída',
    title2: 'por la IA al instante',
    sub: 'Con una sola foto, la IA te da tu tipo de mano, 4 ejes y palabras clave al instante',
    previewBadge: 'Vista previa del informe de IA',
    chipLive: 'Solo fotos en vivo',
    chipAi: 'Informe de primera impresión con IA',
    cta: 'Recibir el informe de mi mano',
    compare: 'Ver comparativas 1:1',
    compareLocked: 'Comparar 1:1 · {n}/10',
    flowPhoto: '1 foto',
    flowReport: 'Informe IA',
    flagEmpty: 'Sé el primer país en participar',
    flagCountries: '{n} países participando',
  },
  battle: {
    title: 'Elige la mano que más te guste',
    sub: 'Al elegirla, verás de qué país es y su historia',
    revealTitle: 'Esta es la historia de la mano que elegiste',
    revealSub: 'Mira de qué país viene y cómo es su día a día',
    refBanner: 'Llegaste desde un enlace compartido. Elige la mano que prefieras.',
    tenWord: '{n} de cada 10 eligió esta mano',
    collecting: 'Reuniendo primeras impresiones',
    pickedBadge: 'Tu elección',
    summaryLabel: 'Impresión en una frase',
    noteLabel: 'Impresión en una frase',
    pickedLabel: 'eligieron esta mano',
    otherLabel: 'La otra mano comparada',
    recorded: '{ym}',
    next: 'Ver la siguiente mano',
    remaining: 'Solo {n} más para tu tarjeta de resultado',
    subUnlocked: 'Ya puedes subir tu mano',
    coldTitle: 'Ahora no hay manos para mostrar',
    coldBody: 'Vuelve en un rato. Cada día llegan manos nuevas.',
    coldCta: 'Actualizar',
    unlockTitle: '¿Subimos también tu mano?',
    unlockRow1: 'Solo cámara en vivo · nada desde la galería',
    unlockRow2: 'Control de seguridad con IA · dorso de mano y foto limpia',
    unlockCta: 'Fotografiar mi mano',
    unlockLater: 'Seguir mirando',
    myCardCta: 'Ver mi tarjeta de resultado',
    keepExploring: 'Seguir explorando',
    pillUpload: 'Subir mi mano ›',
    pillCard: 'Mi tarjeta ›',
    gateTitle: 'Aún faltan fotos para comparar',
    gateSub: 'Se abre en cuanto haya 10 fotos · ahora {n}/10',
    gateCta: 'Subir mi mano',
    gateCountLabel: 'Fotos reunidas',
  },
  upload: {
    step: 'STEP 2 / 2',
    qrTitle: 'Abre la cámara en tu móvil',
    qrBody:
      'Escanea el código QR con la cámara de tu móvil. No puedes elegir una foto de la galería: la mano se toma aquí mismo, en vivo.',
    qrUseDevice: 'Usar la cámara de este dispositivo',
    camBack: 'Cámara trasera',
    camTip: 'Apoya la mano en la mesa y dispara · Mejor con buena luz',
    timer: 'Temporizador 3s',
    safariHint: '¿No se abre la cámara? Ábrelo en Safari',
    capture: 'Tomar foto',
    retake: 'Repetir',
    camError: 'La cámara no está disponible. Permite el acceso y vuelve a intentarlo.',
    camDenied: 'El acceso a la cámara está bloqueado. Permítelo en tu navegador y vuelve a intentarlo.',
    camRetry: 'Reintentar',
    stepHandPending: 'Control de la foto',
    stepSafePending: 'Control de seguridad',
    stepNotePending: 'Frase de una línea',
    stepHandDone: 'Foto de la mano confirmada',
    stepSafeDone: 'Control de seguridad y copia superado',
    stepNoteDoing: 'Escribiendo tu frase…',
    stepNoteDone: 'Tu frase está lista',
    stepChecking: 'Comprobando…',
    gender: 'Género',
    female: 'Mujer',
    male: 'Hombre',
    femaleF: 'Mujer (F)',
    maleM: 'Hombre (M)',
    age: 'Edad',
    country: 'País',
    countryAuto: 'detectado',
    handWork: 'Qué hacen más tus manos',
    submit: 'Crear mi tarjeta',
    rejNotHand: 'No se ve bien el dorso de tu mano. Colócalo dentro del marco y vuelve a tomarla.',
    rejUnsafe: 'Solo el dorso de tu mano, nada más en la foto. Vuelve a tomarla.',
    rejSpoof: 'Parece la foto de una pantalla o de un papel. Toma ahora una foto de tu mano real.',
    rejGeneric: 'No pudimos confirmar la foto. Toma otra, por favor.',
    retakeAfterReject: 'Repetir foto',
    adultLabel: 'Confirmo que tengo 18 años o más y que esta es mi propia mano.',
    circuitOpen: 'Hoy ya se llenaron los cupos nuevos. Vuelve mañana.',
    ipLimit: 'Hoy ya se comprobó 3 veces. Inténtalo de nuevo mañana.',
  },
  result: {
    tenShort: '{n} de 10',
    tenWord: '{n} de cada 10 eligió esta mano',
    top: 'Top {p}%',
    amongF: 'Entre mujeres',
    amongM: 'Entre hombres',
    pickedByMen: 'Elegida por hombres',
    pickedByWomen: 'Elegida por mujeres',
    matches: 'Veces comparada',
    collectingEarly: 'Reuniendo primeras impresiones',
    visitedCountries: '{n} países visitaron',
    moreCountries: '+{n} países',
    resonantEmpty: 'Aún no hay votos de otros países',
    boostTitle: 'Elige 5 veces → +10 apariciones aseguradas',
    boostSub: 'Con 5 elecciones, tu mano pasa primero al siguiente duelo',
    boostPill: '{n} / 5',
    boostActive: '+{r} apariciones aseguradas',
    saveStory: 'Guardar tarjeta PNG',
    copyLink: 'Copiar enlace único',
    copied: 'Enlace copiado',
    deleteLabel: 'Eliminar ya con el token',
    deleteTitle: '¿Eliminar esta mano?',
    deleteBody: 'Tu mano y su tarjeta desaparecen al instante. No se puede deshacer.',
    deleteConfirm: 'Eliminar definitivamente',
    deleteCancel: 'Conservarla',
    deleteOnlyOwner: 'Solo puedes eliminar esta mano desde el dispositivo donde la subiste.',
    notFoundTitle: 'Esta mano ya no es pública',
    notFoundBody: 'Su dueño la eliminó o se ocultó tras varios reportes. Hay muchas otras esperando.',
    notFoundCta: 'Ver otras manos →',
    storySaved: 'Tarjeta guardada',
    storyHint: 'Si no empieza la descarga, mantén pulsada la imagen de abajo para guardarla.',
    close: 'Cerrar',
    justAdded: 'Tu mano ya está publicada. Comparte tu enlace para recibir votos más rápido.',
    impressionBadge: 'Primera impresión',
    typeSectionTitle: 'Tipo de mano en 4 ejes',
    balanceTitle: 'Equilibrio de la mano',
    balanceSub: 'Según la foto',
    liveTitle: 'Lo que la gente eligió',
    liveSub: 'Cambia cada vez que alguien elige',
    liveUnit: 'la eligieron',
    waiting: 'Aún {n} personas participando',
    shareCta: 'Comparte el enlace y pregunta',
    saveImage: 'Guardar como tarjeta',
  },
  handTypes: {
    keyboard_office: 'Teclado y oficina',
    craft_kitchen: 'Cocina y taller',
    draw_design: 'Dibujo y diseño',
    music_art: 'Música y arte',
    care_health: 'Cuidado y salud',
    tools_field: 'Herramientas y campo',
    sports_fitness: 'Deporte y fitness',
    service_drive: 'Servicio y volante',
    home_family: 'Hogar y familia',
    study_other: 'Estudio y otros',
  },
  ageBands: { '20s': '20s', '30s': '30s', '40s': '40s', '50s+': '50s+' },
  noteDomains: {
    keyboard_office: 'un teclado y un escritorio',
    craft_kitchen: 'una cocina y un taller',
    draw_design: 'una mesa de dibujo',
    music_art: 'un instrumento y un escenario',
    care_health: 'el cuidado de personas',
    tools_field: 'las herramientas y el trabajo de campo',
    sports_fitness: 'el entrenamiento y el gimnasio',
    service_drive: 'un mostrador y el volante',
    home_family: 'la casa y la familia',
    study_other: 'los libros y el estudio',
  },
  noteTemplates: [
    'Una mano que pasa el día con {d}. Serena y de fiar.',
    'La mayor parte del día está en {d}. Se nota en la mano.',
  ],
};

const ZH_TW: Dict = {
  langName: '繁體中文',
  common: {
    wordmark: 'DearHand',
    langSwitch: '語言',
    loading: '載入中…',
    error: '出了問題，請再試一次。',
    backHome: '回到首頁',
    privacyLabel: '刪除申請',
    close: '關閉',
  },
  home: {
    eyebrow: '全球手背第一印象',
    title1: '你的手背第一印象，',
    title2: 'AI 馬上幫你解讀',
    sub: '只要一張照片，AI 馬上整理出類型代碼、四軸分數和關鍵字',
    previewBadge: 'AI 報告預覽',
    chipLive: '只收現場拍的照片',
    chipAi: 'AI 第一印象報告',
    cta: '取得我的手背 AI 報告',
    compare: '看 1:1 比較',
    compareLocked: '1:1 比較 · {n}/10',
    flowPhoto: '1 張照片',
    flowReport: 'AI 報告',
    flagEmpty: '成為第一個參與的國家吧',
    flagCountries: '{n} 國參與中',
  },
  battle: {
    title: '選一隻你看得順眼的手',
    sub: '選的瞬間，那隻手的國家與故事就會揭曉',
    revealTitle: '這就是你剛剛選的手',
    revealSub: '看看它來自哪個國家、過著怎樣的生活',
    refBanner: '你是從分享連結來的。選一隻你喜歡的手吧。',
    tenWord: '10 人中有 {n} 人選了這隻手',
    collecting: '第一印象累積中',
    pickedBadge: '你的選擇',
    summaryLabel: '所選手的印象一句話',
    noteLabel: '一句印象',
    pickedLabel: '被這隻手吸引',
    otherLabel: '一起比較的另一隻手',
    recorded: '{ym} 記錄',
    next: '看下一隻手',
    remaining: '距離你的結果卡還剩 {n} 次',
    subUnlocked: '現在可以上傳你的手了',
    coldTitle: '現在沒有可看的手',
    coldBody: '等一下再回來看看。每天都有新的手上架。',
    coldCta: '重新整理',
    unlockTitle: '也想上傳你的手嗎？',
    unlockRow1: '只能現場拍攝 · 不能從相簿挑',
    unlockRow2: 'AI 安心檢查 · 是不是手背、有沒有問題',
    unlockCta: '拍下我的手背',
    unlockLater: '先繼續逛逛',
    myCardCta: '看我的結果卡',
    keepExploring: '繼續逛逛',
    pillUpload: '上傳我的手 ›',
    pillCard: '我的卡片 ›',
    gateTitle: '目前可以比較的照片還不夠',
    gateSub: '滿 10 張就會馬上開啟 · 目前 {n}/10',
    gateCta: '上傳我的手',
    gateCountLabel: '已收集照片',
  },
  upload: {
    step: 'STEP 2 / 2',
    qrTitle: '用手機開啟相機',
    qrBody: '用手機相機掃描 QR 碼。不能從相簿挑，手背只能在這裡現場拍。',
    qrUseDevice: '用這台裝置的鏡頭',
    camBack: '後鏡頭',
    camTip: '把手背放在桌上按一下 · 光線明亮的地方最好',
    timer: '3 秒計時',
    safariHint: '相機打不開嗎？用 Safari 開啟',
    capture: '拍手背',
    retake: '重拍',
    camError: '無法使用相機。請允許相機權限後再試一次。',
    camDenied: '相機權限被封鎖了。請在瀏覽器允許後再試一次。',
    camRetry: '再試一次',
    stepHandPending: '確認手背照片',
    stepSafePending: '安全 · 盜用檢查',
    stepNotePending: '一句印象',
    stepHandDone: '已確認手背照片',
    stepSafeDone: '安全 · 盜用檢查通過',
    stepNoteDoing: '正在寫一句印象…',
    stepNoteDone: '一句印象已完成',
    stepChecking: '確認中…',
    gender: '性別',
    female: '女生',
    male: '男生',
    femaleF: '女生 (F)',
    maleM: '男生 (M)',
    age: '年齡層',
    country: '國家',
    countryAuto: '自動偵測',
    handWork: '你的手主要在做什麼',
    submit: '製作我的結果卡',
    rejNotHand: '手背沒有拍清楚。請把手背對準框內再拍一次。',
    rejUnsafe: '只要手背的乾淨照片就好，請重拍。',
    rejSpoof: '看起來像翻拍螢幕或照片。請現在直接拍下你的手背。',
    rejGeneric: '無法確認這張照片，請再拍一次。',
    retakeAfterReject: '重拍',
    adultLabel: '我確認已滿 18 歲，且這是本人手背。',
    circuitOpen: '今天可以新上架的名額已滿，請明天再來。',
    ipLimit: '今天已確認 3 次，請明天再試。',
  },
  result: {
    tenShort: '10 人中 {n} 人',
    tenWord: '10 人中有 {n} 人選了這隻手',
    top: '前 {p}%',
    amongF: '女生之中',
    amongM: '男生之中',
    pickedByMen: '男生選擇',
    pickedByWomen: '女生選擇',
    matches: '比較次數',
    collectingEarly: '第一印象累積中',
    visitedCountries: '{n} 個國家造訪',
    moreCountries: '其他 {n} 國',
    resonantEmpty: '還沒有其他國家的投票',
    boostTitle: '選 5 次 → 保證曝光 +10 次',
    boostSub: '選滿 5 次，你的手會優先出現在下一場對決',
    boostPill: '{n} / 5 次',
    boostActive: '保證曝光還剩 +{r} 次',
    saveStory: '儲存限時動態卡片 PNG',
    copyLink: '複製專屬連結',
    copied: '已複製連結',
    deleteLabel: '用刪除權杖立即銷毀',
    deleteTitle: '要刪除這隻手嗎？',
    deleteBody: '你的手和卡片會立刻消失，無法復原。',
    deleteConfirm: '永久刪除',
    deleteCancel: '先留著',
    deleteOnlyOwner: '只能在當初上傳的裝置刪除。',
    notFoundTitle: '這隻手已經不公開了',
    notFoundBody: '已被本人刪除，或因為檢舉而隱藏。還有其他手在等你。',
    notFoundCta: '看其他手 →',
    storySaved: '已儲存故事卡',
    storyHint: '如果沒有開始下載，請長按下方圖片儲存。',
    close: '關閉',
    justAdded: '你的手上架了。分享連結，投票會累積得更快。',
    impressionBadge: '第一印象報告',
    typeSectionTitle: '手背四軸型',
    balanceTitle: '手背氛圍平衡',
    balanceSub: '依照片印象',
    liveTitle: '大家的實際選擇',
    liveSub: '每次有人選，數字都會變',
    liveUnit: '人喜歡',
    waiting: '目前 {n} 人參與',
    shareCta: '分享連結，問問我的第一印象',
    saveImage: '儲存成圖片卡片',
  },
  handTypes: {
    keyboard_office: '鍵盤與辦公',
    craft_kitchen: '料理與手作',
    draw_design: '繪畫與設計',
    music_art: '音樂與藝術',
    care_health: '照護與健康',
    tools_field: '工具與現場',
    sports_fitness: '運動與健身',
    service_drive: '服務與駕駛',
    home_family: '家務與家庭',
    study_other: '學習與其他',
  },
  ageBands: { '20s': '20代', '30s': '30代', '40s': '40代', '50s+': '50代+' },
  noteDomains: {
    keyboard_office: '鍵盤和書桌',
    craft_kitchen: '廚房和工作台',
    draw_design: '畫圖桌',
    music_art: '樂器和舞台',
    care_health: '照顧人的工作',
    tools_field: '工具和現場',
    sports_fitness: '運動和訓練',
    service_drive: '櫃檯和方向盤',
    home_family: '家事',
    study_other: '書本和課業',
  },
  noteTemplates: [
    '每天和{d}打交道的雙手，沉穩、讓人放心。',
    '一天大半時間都花在{d}，長年累積都留在手上。',
  ],
};

export const DICTS: Record<Locale, Dict> = {
  en: EN,
  ko: KO,
  ja: JA,
  es: ES,
  'zh-TW': ZH_TW,
};

export function getDict(locale: Locale): Dict {
  return DICTS[locale] ?? EN;
}
