/**
 * 5-locale dictionary for the warm-gallery MVP.
 * Default + fallback = `en`. UI copy on the gallery screens (`/`, `/upload`, `/h/[code]`)
 * never uses the words "dating" / "소개팅" (see plan constraint).
 *
 * Copy tone (Toss-style): plain, light, readable at a glance — like saying it out loud
 * in everyday polite speech. No poetic lines, no developer jargon.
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
  };
  battle: {
    headline: string;
    subBlind: string;
    subReveal: string;
    subUnlocked: string;
    refBanner: string;
    globalLabel: string;
    win: string;
    newHand: string;
    picked: string;
    next: string;
    hint: string;
    report: string;
    votingAs: string;
    woman: string;
    man: string;
    unlockTitle: string;
    unlockBody: string;
    unlockCta: string;
    coldTitle: string;
    coldBody: string;
    coldCta: string;
    demoTag: string;
  };
  report: {
    title: string;
    body: string;
    pickPhoto: string;
    photoA: string;
    photoB: string;
    reasons: string[];
    cancel: string;
    submit: string;
    done: string;
  };
  upload: {
    eyebrow: string;
    lockedTitle: string;
    lockedBody: string;
    lockedCta: string;
    lockedProgress: string;
    qrTitle: string;
    qrBody: string;
    qrUseDevice: string;
    galleryBlocked: string;
    threeCheck: string;
    guide: string;
    capture: string;
    retake: string;
    camError: string;
    camDenied: string;
    camRetry: string;
    gender: string;
    female: string;
    male: string;
    age: string;
    country: string;
    handWork: string;
    autoSaved: string;
    submit: string;
    verifying: string;
    verifySteps: string[];
    rejNotHand: string;
    rejUnsafe: string;
    rejSpoof: string;
    rejGeneric: string;
    noteHint: string;
    fillHint: string;
    retakeAfterReject: string;
    adultLabel: string;
    adultHint: string;
    circuitOpen: string;
    ipLimit: string;
  };
  result: {
    archiveLabel: string;
    liveCamera: string;
    quoteLabel: string;
    top: string;
    amongF: string;
    amongM: string;
    pickedByMen: string;
    pickedByWomen: string;
    matches: string;
    resonant: string;
    boostTitle: string;
    boostSub: string;
    boostPill: string;
    boostActive: string;
    voteNow: string;
    saveStory: string;
    copyLink: string;
    copied: string;
    deleteLabel: string;
    deleteTitle: string;
    deleteBody: string;
    deleteConfirm: string;
    deleteCancel: string;
    deleteOnlyOwner: string;
    saveGoogle: string;
    saveGoogleSoon: string;
    notFoundTitle: string;
    notFoundBody: string;
    notFoundCta: string;
    storySaved: string;
    storyHint: string;
    close: string;
    demoTag: string;
    justAdded: string;
    deleteAnytime: string;
    emptyStat: string;
    collectingTop: string;
    collectingPick: string;
    bookmarkHint: string;
    resonantEmpty: string;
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
    backHome: 'Back to the gallery',
    privacyLabel: 'Removal requests',
  },
  battle: {
    headline: 'Which hand catches your eye?',
    subBlind: 'Pick one to start. It reveals right away.',
    subReveal: '{n} more picks and you can add your hand too.',
    subUnlocked: 'You can add your hand now',
    win: '{p}% win',
    newHand: 'New here',
    picked: 'Your pick',
    next: 'Next matchup →',
    hint: 'Hands are matched by gender',
    report: 'Report photo',
    votingAs: 'Your gender',
    woman: 'Woman',
    man: 'Man',
    unlockTitle: 'You can add your hand now',
    unlockBody: "You've made {n} picks. Add your hand back and get your first-impression line.",
    unlockCta: 'Add my hand →',
    coldTitle: 'No hands to show right now',
    coldBody: 'Check back in a bit. New hands come in every day.',
    coldCta: 'Refresh',
    demoTag: 'DEMO',
    refBanner: 'You came from a shared link. One pick and you can add your hand.',
    globalLabel: 'Countries taking part',
  },
  report: {
    title: 'Report this photo',
    body: "Tell us what's wrong. If 3 different people report a photo, it's hidden automatically.",
    pickPhoto: 'Which photo?',
    photoA: 'Top photo',
    photoB: 'Bottom photo',
    reasons: ['Not a hand back', 'Inappropriate', 'Copied or re-photographed', 'Something else'],
    cancel: 'Cancel',
    submit: 'Send report',
    done: "Thanks. We'll take a look.",
  },
  upload: {
    eyebrow: 'Live photos only',
    lockedTitle: 'Make {n} picks to add your hand',
    lockedBody: 'Every pick makes the rankings fairer. Your progress is saved on this device.',
    lockedCta: 'Start picking →',
    lockedProgress: '{v} / {n} picks',
    qrTitle: 'Open the camera on your phone',
    qrBody:
      "Scan the QR code with your phone camera. You can't pick from your album — hands are taken right here, live.",
    qrUseDevice: "Use this device's camera instead",
    galleryBlocked: 'No album',
    threeCheck: 'AI check',
    guide: 'Fit the back of your hand inside the frame',
    capture: 'Take photo',
    retake: 'Retake',
    camError: "Camera isn't available. Allow camera access and try again.",
    camDenied: 'Camera access is blocked. Allow it in your browser, then try again.',
    camRetry: 'Try again',
    gender: 'Gender (required)',
    female: 'Female',
    male: 'Male',
    age: 'Age group',
    country: 'Country (auto)',
    handWork: 'What your hands do most (10)',
    autoSaved: 'Auto-saved: {ym} · Real hand back, confirmed',
    submit: 'Post and get one line',
    verifying: 'Checking your photo…',
    verifySteps: ['Is it a hand back', 'Is it clean and safe', "Isn't it a screen or a re-photo"],
    rejNotHand: "We couldn't see your hand back clearly. Fit it inside the frame and take it again.",
    rejUnsafe: 'Just your hand back, nothing else in the photo. Please take it again.',
    rejSpoof: 'That looks like a photo of a screen or a print. Take a photo of your real hand now.',
    rejGeneric: "We couldn't confirm the photo. Please take another one.",
    noteHint: 'Your first-impression line is written once from your hand record.',
    fillHint: 'Choose every field to continue',
    retakeAfterReject: 'Retake photo',
    adultLabel: 'I am 18 or older, and this is my own hand.',
    adultHint: 'Confirm your age to continue',
    circuitOpen: 'No more new spots today. Come back tomorrow.',
    ipLimit: "You've reached 3 checks today. Try again tomorrow.",
  },
  result: {
    archiveLabel: 'Hand Card',
    liveCamera: 'Taken live',
    quoteLabel: 'First-impression line',
    top: 'Top {p}%',
    amongF: 'Among women',
    amongM: 'Among men',
    pickedByMen: 'Picked by men',
    pickedByWomen: 'Picked by women',
    matches: 'Matchups',
    resonant: 'Most picked in',
    boostTitle: 'Pick 5 more and your hand shows up 10 more times',
    boostSub: 'Make 5 picks and your hand gets priority in the next matchup',
    boostPill: '{n} / 5 picks',
    boostActive: 'Guaranteed showings: +{r} left',
    voteNow: 'Start picking',
    saveStory: 'Save story card',
    copyLink: 'Copy link',
    copied: 'Link copied',
    deleteLabel: 'Delete',
    deleteTitle: 'Delete this hand?',
    deleteBody: "Your hand and card are gone right away. You can't undo this.",
    deleteConfirm: 'Delete for good',
    deleteCancel: 'Keep it',
    deleteOnlyOwner: 'You can only delete this hand on the device where you uploaded it.',
    saveGoogle: 'Save with Google',
    saveGoogleSoon: 'Coming soon. For now, bookmark the link.',
    notFoundTitle: 'This hand is no longer public',
    notFoundBody: 'The owner removed it or it was hidden after reports. Plenty of other hands are waiting.',
    notFoundCta: 'See other hands →',
    storySaved: 'Story card saved',
    storyHint: "If the download didn't start, press and hold the image below to save it.",
    close: 'Close',
    demoTag: 'Demo',
    justAdded: 'Your hand is up. Share your link to get votes faster.',
    deleteAnytime: 'Delete anytime',
    emptyStat: '—',
    collectingTop: 'Still collecting votes ({n}/{need})',
    collectingPick: 'Collecting votes ({m}/{need})',
    bookmarkHint: 'Bookmark this page to come back anytime',
    resonantEmpty: 'No votes from other countries yet',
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
    backHome: '갤러리로 돌아가기',
    privacyLabel: '삭제 요청',
  },
  battle: {
    headline: '어느 손이 더 끌리나요?',
    subBlind: '먼저 하나 골라보세요. 정체는 바로 공개돼요.',
    subReveal: '{n}번 더 고르면 내 손도 올릴 수 있어요.',
    subUnlocked: '이제 내 손도 올릴 수 있어요',
    win: '승률 {p}%',
    newHand: '새로 올라옴',
    picked: '내 선택',
    next: '다음 대결 →',
    hint: '같은 성별끼리 비교해요',
    report: '사진 신고',
    votingAs: '내 성별',
    woman: '여성',
    man: '남성',
    unlockTitle: '이제 내 손도 올릴 수 있어요',
    unlockBody: '{n}번 골라 주셨어요. 내 손등도 올리고 첫인상 한 줄 받아 보세요.',
    unlockCta: '내 손 올리기 →',
    coldTitle: '지금은 보여줄 손이 없어요',
    coldBody: '잠시 뒤 다시 들러 주세요. 새 손이 매일 올라와요.',
    coldCta: '다시 불러오기',
    demoTag: '데모',
    refBanner: '공유 링크로 오셨어요. 한 번 골라 주시면 내 손을 올릴 수 있어요.',
    globalLabel: '참여 중인 나라',
  },
  report: {
    title: '사진 신고하기',
    body: '어떤 점이 문제인지 알려 주세요. 서로 다른 사람 3명이 신고하면 사진이 자동으로 숨겨져요.',
    pickPhoto: '어떤 사진인가요?',
    photoA: '위 사진',
    photoB: '아래 사진',
    reasons: ['손등 사진이 아니에요', '부적절해요', '도용이나 재촬영 같아요', '다른 문제예요'],
    cancel: '취소',
    submit: '신고 보내기',
    done: '감사해요. 확인해 볼게요.',
  },
  upload: {
    eyebrow: '직접 찍은 사진만',
    lockedTitle: '{n}번 고르면 내 손을 올릴 수 있어요',
    lockedBody: '하나씩 고를 때마다 순위가 더 공정해져요. 지금까지 고른 기록은 이 기기에 저장돼요.',
    lockedCta: '지금 고르러 가기 →',
    lockedProgress: '{v} / {n}번',
    qrTitle: '휴대폰으로 카메라를 열어 주세요',
    qrBody: '휴대폰 카메라로 QR을 찍어 주세요. 손등은 앨범에서 고를 수 없고, 지금 그 자리에서 직접 찍어야 해요.',
    qrUseDevice: '이 기기의 카메라로 계속하기',
    galleryBlocked: '앨범 불가',
    threeCheck: 'AI 확인',
    guide: '점선 안에 손등을 맞춰 주세요',
    capture: '손등 찍기',
    retake: '다시 찍기',
    camError: '카메라를 쓸 수 없어요. 카메라 권한을 허용하고 다시 시도해 주세요.',
    camDenied: '카메라 권한이 막혀 있어요. 브라우저에서 허용한 뒤 다시 시도해 주세요.',
    camRetry: '다시 시도',
    gender: '성별 (필수)',
    female: '여성',
    male: '남성',
    age: '연령대',
    country: '국가 (자동)',
    handWork: '내 손이 주로 하는 일 (10)',
    autoSaved: '자동 기록: {ym} · 직접 찍은 손등이에요',
    submit: '올리고 한 줄 평 받기',
    verifying: '사진 확인 중…',
    verifySteps: ['손등이 맞는지', '불건전한 내용은 없는지', '화면이나 사진을 다시 찍은 건 아닌지'],
    rejNotHand: '손등이 잘 안 담겼어요. 점선 안에 손등을 맞춰 한 번 더 찍어 주세요.',
    rejUnsafe: '손등만 나온 사진이면 돼요. 다시 찍어 주세요.',
    rejSpoof: '화면이나 사진을 다시 찍은 것 같아요. 지금 손등을 바로 찍어 주세요.',
    rejGeneric: '사진을 확인하지 못했어요. 한 번 더 찍어 주세요.',
    noteHint: '첫인상 한 줄은 내 손 기록으로 한 번만 만들어져요.',
    fillHint: '항목을 모두 골라 주세요',
    retakeAfterReject: '다시 찍기',
    adultLabel: '만 19세 이상이며, 본인 손등 사진이에요.',
    adultHint: '연령 확인에 체크해 주세요',
    circuitOpen: '오늘은 새로 올릴 수 있는 자리가 다 찼어요. 내일 다시 와 주세요.',
    ipLimit: '오늘은 3번까지 확인할 수 있어요. 내일 다시 시도해 주세요.',
  },
  result: {
    archiveLabel: '손등 카드',
    liveCamera: '직접 촬영',
    quoteLabel: '첫인상 한 줄',
    top: '상위 {p}%',
    amongF: '여성 중',
    amongM: '남성 중',
    pickedByMen: '남성의 선택',
    pickedByWomen: '여성의 선택',
    matches: '대결',
    resonant: '가장 많이 고른 나라',
    boostTitle: '5번 더 고르면 내 손이 10번 더 노출돼요',
    boostSub: '5번 고르면 내 손이 다음 대결에 우선 올라가요',
    boostPill: '{n} / 5번',
    boostActive: '확정 노출 +{r}번 남음',
    voteNow: '고르러 가기',
    saveStory: '스토리 카드 저장',
    copyLink: '링크 복사',
    copied: '링크를 복사했어요',
    deleteLabel: '삭제',
    deleteTitle: '이 손을 삭제할까요?',
    deleteBody: '손등과 카드가 바로 사라져요. 되돌릴 수 없어요.',
    deleteConfirm: '영구 삭제',
    deleteCancel: '그대로 두기',
    deleteOnlyOwner: '삭제는 등록한 기기에서만 할 수 있어요.',
    saveGoogle: 'Google로 저장',
    saveGoogleSoon: '준비 중이에요. 지금은 링크를 즐겨찾기로 저장해 두세요.',
    notFoundTitle: '이 손은 더 이상 공개되지 않아요',
    notFoundBody: '등록자가 삭제했거나 신고로 숨겨졌어요. 다른 손들이 기다리고 있어요.',
    notFoundCta: '다른 손 보러 가기 →',
    storySaved: '스토리 카드를 저장했어요',
    storyHint: '저장이 시작되지 않으면 아래 이미지를 길게 눌러 저장해 주세요.',
    close: '닫기',
    demoTag: '데모',
    justAdded: '내 손이 올라갔어요. 링크를 공유하면 투표가 더 빨리 쌓여요.',
    deleteAnytime: '언제든 삭제',
    emptyStat: '—',
    collectingTop: '아직 투표가 쌓이는 중이에요 ({n}/{need})',
    collectingPick: '투표 쌓이는 중 ({m}/{need})',
    bookmarkHint: '즐겨찾기해 두면 언제든 다시 볼 수 있어요',
    resonantEmpty: '아직 다른 나라 투표는 없어요',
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
  },
  battle: {
    headline: 'どの手が気になりますか？',
    subBlind: 'まずはひとつ選んでみてください。選んだらすぐに正体が見えます。',
    subReveal: 'あと {n} 回選ぶと、自分の手も載せられます。',
    subUnlocked: '自分の手も載せられるようになりました',
    win: '勝率 {p}%',
    newHand: '新着',
    picked: 'あなたの選択',
    next: '次の対戦 →',
    hint: '同性どうしで比べます',
    report: '写真を報告',
    votingAs: 'あなたの性別',
    woman: '女性',
    man: '男性',
    unlockTitle: '自分の手も載せられるようになりました',
    unlockBody: '{n} 回選びました。手の甲を載せて、第一印象のひと言を受け取りましょう。',
    unlockCta: '自分の手を載せる →',
    coldTitle: 'いま見せられる手がありません',
    coldBody: 'しばらくしてからもう一度のぞいてみてください。新しい手が毎日増えています。',
    coldCta: '再読み込み',
    demoTag: 'デモ',
    refBanner: '共有リンクから来ました。1 回選ぶと自分の手を載せられます。',
    globalLabel: '参加中の国',
  },
  report: {
    title: 'この写真を報告',
    body: '気になる点を教えてください。別の 3 人が報告すると、写真は自動で非表示になります。',
    pickPhoto: 'どの写真ですか？',
    photoA: '上の写真',
    photoB: '下の写真',
    reasons: ['手の甲ではない', '不適切', '盗用・撮り直しの疑い', 'その他'],
    cancel: 'キャンセル',
    submit: '報告を送る',
    done: 'ありがとうございます。確認します。',
  },
  upload: {
    eyebrow: 'その場で撮った写真だけ',
    lockedTitle: '{n} 回選ぶと自分の手を載せられます',
    lockedBody: '選ぶたびに、本物の手の順位が公平になっていきます。選んだ記録はこの端末に保存されます。',
    lockedCta: '今すぐ選ぶ →',
    lockedProgress: '{v} / {n} 回',
    qrTitle: 'スマホでカメラを開いてください',
    qrBody:
      'スマホのカメラで QR コードを読み取ってください。アルバムからは選べません。手の甲はその場で撮影します。',
    qrUseDevice: 'この端末のカメラを使う',
    galleryBlocked: 'アルバム不可',
    threeCheck: 'AI チェック',
    guide: '点線の枠に手の甲を合わせてください',
    capture: '手の甲を撮る',
    retake: '撮り直す',
    camError: 'カメラを使えません。カメラの許可を確認して、もう一度お試しください。',
    camDenied: 'カメラの利用がブロックされています。ブラウザで許可してから、もう一度お試しください。',
    camRetry: 'もう一度試す',
    gender: '性別（必須）',
    female: '女性',
    male: '男性',
    age: '年齢層',
    country: '国（自動）',
    handWork: '手が主にしていること（10）',
    autoSaved: '自動保存：{ym} · その場で撮った手の甲です',
    submit: '載せてひと言を受け取る',
    verifying: '写真を確認中…',
    verifySteps: ['手の甲かどうか', '不適切な内容がないか', '画面や写真を撮り直したものではないか'],
    rejNotHand: '手の甲がはっきり写っていません。点線の枠に合わせて、もう一度撮ってください。',
    rejUnsafe: '手の甲だけが写った写真で大丈夫です。もう一度撮ってください。',
    rejSpoof: '画面や写真を撮ったもののようです。今、手の甲をそのまま撮ってください。',
    rejGeneric: '写真を確認できませんでした。もう一度撮ってください。',
    noteHint: '第一印象のひと言は、手の記録から一度だけ作られます。',
    fillHint: 'すべての項目を選んでください',
    retakeAfterReject: '撮り直す',
    adultLabel: '18 歳以上で、自分の手の甲の写真です。',
    adultHint: '年齢の確認にチェックしてください',
    circuitOpen: '今日は新しく載せられる枠がいっぱいです。また明日来てください。',
    ipLimit: '今日の確認は 3 回までです。また明日お試しください。',
  },
  result: {
    archiveLabel: '手の甲カード',
    liveCamera: 'その場で撮影',
    quoteLabel: '第一印象のひと言',
    top: '上位 {p}%',
    amongF: '女性の中で',
    amongM: '男性の中で',
    pickedByMen: '男性の選択',
    pickedByWomen: '女性の選択',
    matches: '対戦',
    resonant: '一番選ばれた国',
    boostTitle: 'あと 5 回選ぶと、あなたの手が 10 回多く表示されます',
    boostSub: '5 回選ぶと、あなたの手が次の対戦に優先して出ます',
    boostPill: '{n} / 5 回',
    boostActive: '確定表示 あと {r} 回',
    voteNow: '選びに行く',
    saveStory: 'ストーリーカードを保存',
    copyLink: 'リンクをコピー',
    copied: 'リンクをコピーしました',
    deleteLabel: '削除',
    deleteTitle: 'この手を削除しますか？',
    deleteBody: '手とカードはすぐに消えます。元には戻せません。',
    deleteConfirm: '完全に削除',
    deleteCancel: '残す',
    deleteOnlyOwner: '削除できるのは、載せた端末だけです。',
    saveGoogle: 'Google で保存',
    saveGoogleSoon: '準備中です。今はリンクをブックマークしてください。',
    notFoundTitle: 'この手はもう公開されていません',
    notFoundBody: '本人が削除したか、報告で非表示になりました。ほかの手が待っています。',
    notFoundCta: 'ほかの手を見る →',
    storySaved: 'ストーリーカードを保存しました',
    storyHint: 'ダウンロードが始まらないときは、下の画像を長押しして保存してください。',
    close: '閉じる',
    demoTag: 'デモ',
    justAdded: 'あなたの手が載りました。リンクを共有すると投票が早く集まります。',
    deleteAnytime: 'いつでも削除',
    emptyStat: '—',
    collectingTop: 'まだ投票を集めています ({n}/{need})',
    collectingPick: '投票を集めています ({m}/{need})',
    bookmarkHint: 'ブックマークしておくといつでも見られます',
    resonantEmpty: 'まだほかの国の投票はありません',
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
  },
  battle: {
    headline: '¿Qué mano te atrae más?',
    subBlind: 'Elige una para empezar. La identidad se muestra al instante.',
    subReveal: 'Elige {n} veces más y también podrás subir tu mano.',
    subUnlocked: 'Ya puedes subir tu mano',
    win: '{p}% de victorias',
    newHand: 'Nueva',
    picked: 'Tu elección',
    next: 'Siguiente duelo →',
    hint: 'Se comparan manos del mismo género',
    report: 'Denunciar foto',
    votingAs: 'Tu género',
    woman: 'Mujer',
    man: 'Hombre',
    unlockTitle: 'Ya puedes subir tu mano',
    unlockBody: 'Ya elegiste {n} veces. Sube el dorso de tu mano y recibe tu frase de primera impresión.',
    unlockCta: 'Subir mi mano →',
    coldTitle: 'Ahora no hay manos para mostrar',
    coldBody: 'Vuelve en un rato. Cada día llegan manos nuevas.',
    coldCta: 'Actualizar',
    demoTag: 'DEMO',
    refBanner: 'Llegaste desde un enlace compartido. Con una elección ya puedes subir tu mano.',
    globalLabel: 'Países que participan',
  },
  report: {
    title: 'Denunciar esta foto',
    body: 'Cuéntanos qué pasa. Si 3 personas distintas denuncian una foto, se oculta automáticamente.',
    pickPhoto: '¿Qué foto?',
    photoA: 'Foto de arriba',
    photoB: 'Foto de abajo',
    reasons: ['No es el dorso de una mano', 'Inapropiada', 'Copiada o re-fotografiada', 'Otro motivo'],
    cancel: 'Cancelar',
    submit: 'Enviar denuncia',
    done: 'Gracias. Lo revisaremos.',
  },
  upload: {
    eyebrow: 'Solo fotos recién tomadas',
    lockedTitle: 'Elige {n} veces para subir tu mano',
    lockedBody: 'Cada elección hace más justo el ranking de manos reales. Tu avance se guarda en este dispositivo.',
    lockedCta: 'Empezar a elegir →',
    lockedProgress: '{v} / {n} elecciones',
    qrTitle: 'Abre la cámara en tu móvil',
    qrBody:
      'Escanea el código QR con la cámara de tu móvil. No puedes elegir una foto de la galería: la mano se toma aquí mismo, en vivo.',
    qrUseDevice: 'Usar la cámara de este dispositivo',
    galleryBlocked: 'Sin galería',
    threeCheck: 'Control con IA',
    guide: 'Coloca el dorso de tu mano dentro del marco',
    capture: 'Tomar foto',
    retake: 'Repetir',
    camError: 'La cámara no está disponible. Permite el acceso y vuelve a intentarlo.',
    camDenied: 'El acceso a la cámara está bloqueado. Permítelo en tu navegador y vuelve a intentarlo.',
    camRetry: 'Reintentar',
    gender: 'Género (obligatorio)',
    female: 'Mujer',
    male: 'Hombre',
    age: 'Edad',
    country: 'País (automático)',
    handWork: 'Qué hacen más tus manos (10)',
    autoSaved: 'Guardado automático: {ym} · Foto tomada aquí mismo',
    submit: 'Subir y recibir mi frase',
    verifying: 'Revisando tu foto…',
    verifySteps: ['Que sea el dorso de una mano', 'Que sea limpia y segura', 'Que no sea una pantalla ni una re-foto'],
    rejNotHand: 'No se ve bien el dorso de tu mano. Colócalo dentro del marco y vuelve a tomarla.',
    rejUnsafe: 'Solo el dorso de tu mano, nada más en la foto. Vuelve a tomarla.',
    rejSpoof: 'Parece la foto de una pantalla o de un papel. Toma ahora una foto de tu mano real.',
    rejGeneric: 'No pudimos confirmar la foto. Toma otra, por favor.',
    noteHint: 'Tu frase de primera impresión se escribe una sola vez a partir del registro de tu mano.',
    fillHint: 'Elige todos los campos para continuar',
    retakeAfterReject: 'Repetir foto',
    adultLabel: 'Confirmo que tengo 18 años o más y que esta es mi propia mano.',
    adultHint: 'Confirma tu edad para continuar',
    circuitOpen: 'Hoy ya se llenaron los cupos nuevos. Vuelve mañana.',
    ipLimit: 'Hoy ya se comprobó 3 veces. Inténtalo de nuevo mañana.',
  },
  result: {
    archiveLabel: 'Tarjeta de mano',
    liveCamera: 'Tomada en vivo',
    quoteLabel: 'Frase de primera impresión',
    top: 'Top {p}%',
    amongF: 'Entre mujeres',
    amongM: 'Entre hombres',
    pickedByMen: 'Elegida por hombres',
    pickedByWomen: 'Elegida por mujeres',
    matches: 'Duelos',
    resonant: 'Donde más la eligen',
    boostTitle: 'Elige 5 veces más y tu mano aparece 10 veces más',
    boostSub: 'Con 5 elecciones, tu mano pasa primero al siguiente duelo',
    boostPill: '{n} / 5',
    boostActive: '+{r} apariciones aseguradas',
    voteNow: 'Ir a elegir',
    saveStory: 'Guardar tarjeta',
    copyLink: 'Copiar enlace',
    copied: 'Enlace copiado',
    deleteLabel: 'Eliminar',
    deleteTitle: '¿Eliminar esta mano?',
    deleteBody: 'Tu mano y su tarjeta desaparecen al instante. No se puede deshacer.',
    deleteConfirm: 'Eliminar definitivamente',
    deleteCancel: 'Conservarla',
    deleteOnlyOwner: 'Solo puedes eliminar esta mano desde el dispositivo donde la subiste.',
    saveGoogle: 'Guardar con Google',
    saveGoogleSoon: 'Próximamente. Por ahora guarda el enlace en marcadores.',
    notFoundTitle: 'Esta mano ya no es pública',
    notFoundBody: 'Su dueño la eliminó o se ocultó tras varios reportes. Hay muchas otras esperando.',
    notFoundCta: 'Ver otras manos →',
    storySaved: 'Tarjeta guardada',
    storyHint: 'Si no empieza la descarga, mantén pulsada la imagen de abajo para guardarla.',
    close: 'Cerrar',
    demoTag: 'Demo',
    justAdded: 'Tu mano ya está publicada. Comparte tu enlace para recibir votos más rápido.',
    deleteAnytime: 'Eliminar cuando quieras',
    emptyStat: '—',
    collectingTop: 'Aún se están juntando votos ({n}/{need})',
    collectingPick: 'Juntando votos ({m}/{need})',
    bookmarkHint: 'Guarda esta página en marcadores para volver cuando quieras',
    resonantEmpty: 'Aún no hay votos de otros países',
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
  },
  battle: {
    headline: '哪一隻手更吸引你？',
    subBlind: '先選一隻看看。選完馬上揭曉。',
    subReveal: '再選 {n} 次，也可以上傳你的手了。',
    subUnlocked: '現在可以上傳你的手了',
    win: '勝率 {p}%',
    newHand: '新上架',
    picked: '你的選擇',
    next: '下一場 →',
    hint: '同性別一起比較',
    report: '檢舉照片',
    votingAs: '你的性別',
    woman: '女生',
    man: '男生',
    unlockTitle: '現在可以上傳你的手了',
    unlockBody: '你已經選了 {n} 次。上傳你的手背，領取一句第一印象吧。',
    unlockCta: '上傳我的手 →',
    coldTitle: '現在沒有可看的手',
    coldBody: '等一下再回來看看。每天都有新的手上架。',
    coldCta: '重新整理',
    demoTag: '示範',
    refBanner: '你是從分享連結來的。選 1 次就能上傳你的手。',
    globalLabel: '參與的國家',
  },
  report: {
    title: '檢舉這張照片',
    body: '告訴我們哪裡有問題。同一張照片被 3 位不同的人檢舉，就會自動隱藏。',
    pickPhoto: '檢舉哪一張？',
    photoA: '上方照片',
    photoB: '下方照片',
    reasons: ['不是手背照片', '內容不當', '盜用或翻拍', '其他問題'],
    cancel: '取消',
    submit: '送出檢舉',
    done: '謝謝，我們會確認。',
  },
  upload: {
    eyebrow: '只收現場拍的照',
    lockedTitle: '選 {n} 次就能上傳你的手',
    lockedBody: '每選一次，真實雙手的排名就更公平。選過的紀錄會存在這台裝置。',
    lockedCta: '現在去選 →',
    lockedProgress: '{v} / {n} 次',
    qrTitle: '用手機開啟相機',
    qrBody: '用手機相機掃描 QR 碼。不能從相簿挑，手背只能在這裡現場拍。',
    qrUseDevice: '用這台裝置的鏡頭',
    galleryBlocked: '不能用相簿',
    threeCheck: 'AI 確認',
    guide: '把手背對準虛線框',
    capture: '拍手背',
    retake: '重拍',
    camError: '無法使用相機。請允許相機權限後再試一次。',
    camDenied: '相機權限被封鎖了。請在瀏覽器允許後再試一次。',
    camRetry: '再試一次',
    gender: '性別（必填）',
    female: '女生',
    male: '男生',
    age: '年齡層',
    country: '國家（自動）',
    handWork: '你的手主要在做什麼（10）',
    autoSaved: '自動記錄：{ym} · 已確認是現場拍的手背',
    submit: '上傳並拿一句評語',
    verifying: '正在確認照片…',
    verifySteps: ['是不是手背', '內容乾不乾淨、安不安全', '是不是翻拍螢幕或照片'],
    rejNotHand: '手背沒有拍清楚。請把手背對準框內再拍一次。',
    rejUnsafe: '只要手背的乾淨照片就好，請重拍。',
    rejSpoof: '看起來像翻拍螢幕或照片。請現在直接拍下你的手背。',
    rejGeneric: '無法確認這張照片，請再拍一次。',
    noteHint: '第一印象的一句話，會依你的手部紀錄只產生一次。',
    fillHint: '請選好每個欄位',
    retakeAfterReject: '重拍',
    adultLabel: '我確認已滿 18 歲，且這是本人手背。',
    adultHint: '請勾選年齡確認以繼續',
    circuitOpen: '今天可以新上架的名額已滿，請明天再來。',
    ipLimit: '今天已確認 3 次，請明天再試。',
  },
  result: {
    archiveLabel: '手背卡片',
    liveCamera: '現場拍攝',
    quoteLabel: '第一印象的一句話',
    top: '前 {p}%',
    amongF: '女生之中',
    amongM: '男生之中',
    pickedByMen: '男生選擇',
    pickedByWomen: '女生選擇',
    matches: '對決',
    resonant: '最多人選的國家',
    boostTitle: '再選 5 次，你的手會多曝光 10 次',
    boostSub: '選滿 5 次，你的手會優先出現在下一場對決',
    boostPill: '{n} / 5 次',
    boostActive: '保證曝光還剩 +{r} 次',
    voteNow: '去挑選',
    saveStory: '儲存故事卡',
    copyLink: '複製連結',
    copied: '已複製連結',
    deleteLabel: '刪除',
    deleteTitle: '要刪除這隻手嗎？',
    deleteBody: '你的手和卡片會立刻消失，無法復原。',
    deleteConfirm: '永久刪除',
    deleteCancel: '先留著',
    deleteOnlyOwner: '只能在當初上傳的裝置刪除。',
    saveGoogle: '用 Google 儲存',
    saveGoogleSoon: '即將推出。現在先把連結加入書籤吧。',
    notFoundTitle: '這隻手已經不公開了',
    notFoundBody: '已被本人刪除，或因為檢舉而隱藏。還有其他手在等你。',
    notFoundCta: '看其他手 →',
    storySaved: '已儲存故事卡',
    storyHint: '如果沒有開始下載，請長按下方圖片儲存。',
    close: '關閉',
    demoTag: '示範',
    justAdded: '你的手上架了。分享連結，投票會累積得更快。',
    deleteAnytime: '隨時可刪除',
    emptyStat: '—',
    collectingTop: '投票還在累積中 ({n}/{need})',
    collectingPick: '投票累積中 ({m}/{need})',
    bookmarkHint: '把這頁加入書籤，隨時都能回來看',
    resonantEmpty: '還沒有其他國家的投票',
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
