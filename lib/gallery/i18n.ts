/**
 * 5-locale dictionary for the warm-gallery MVP.
 * Default + fallback = `en`. UI copy on the gallery screens (`/`, `/upload`, `/h/[code]`)
 * never uses the words "dating" / "소개팅" (see plan constraint).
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
    error: 'Something went wrong. Try again.',
    backHome: 'Back to the gallery',
    privacyLabel: 'Removal requests',
  },
  battle: {
    headline: 'Which hand speaks to you?',
    subBlind: 'Tap one — identity revealed after',
    subReveal: 'Revealed · {n} more to unlock upload',
    subUnlocked: 'Revealed · Upload unlocked',
    win: '{p}% win',
    newHand: 'New',
    picked: 'PICKED',
    next: 'Next Match →',
    hint: 'Same-gender fair matchup · Zero instructions',
    report: 'Report photo',
    votingAs: 'Voting as',
    woman: 'Woman',
    man: 'Man',
    unlockTitle: 'Upload unlocked',
    unlockBody: 'Votes done. Show the back of your hand and get your own archive card.',
    unlockCta: 'Add my hand →',
    coldTitle: 'Hands are on their way',
    coldBody: 'No pair is open right now. Check back soon — the gallery grows every day.',
    coldCta: 'Refresh',
    demoTag: 'DEMO',
    refBanner: 'You came from a shared link — one vote unlocks upload.',
    globalLabel: 'Registered hands',
  },
  report: {
    title: 'Report this photo',
    body: "Tell us what's off. A photo reported 3 times by different people is hidden automatically.",
    pickPhoto: 'Which photo?',
    photoA: 'Top photo',
    photoB: 'Bottom photo',
    reasons: ['Not a hand back', 'Inappropriate', 'Stolen or re-photographed', 'Something else'],
    cancel: 'Cancel',
    submit: 'Send report',
    done: "Thank you — we'll take a look.",
  },
  upload: {
    eyebrow: 'Live Only',
    lockedTitle: 'Upload unlocks after {n} votes',
    lockedBody: 'Every vote helps rank real hands fairly. Your progress is saved on this device.',
    lockedCta: 'Vote now →',
    lockedProgress: '{v} / {n} votes',
    qrTitle: 'Open the live camera on your phone',
    qrBody:
      'Scan the QR code with your phone camera. Gallery uploads are blocked — hands are captured live, right here.',
    qrUseDevice: "Use this device's camera instead",
    galleryBlocked: 'Gallery Blocked',
    threeCheck: '3-Check AI',
    guide: 'Place the back of your hand inside the frame',
    capture: 'Capture hand back',
    retake: 'Retake',
    camError: 'Camera unavailable. Allow camera access and try again.',
    camDenied: 'Camera access was blocked. Allow it in your browser, then try again.',
    camRetry: 'Try again',
    gender: 'Gender (required)',
    female: 'Female',
    male: 'Male',
    age: 'Age',
    country: 'Country (auto)',
    handWork: 'What your hands mostly do (10)',
    autoSaved: 'Auto-saved: {ym} · Verified real hand back',
    submit: 'Submit & Generate Note',
    verifying: 'Running the 3 checks…',
    verifySteps: ["Checking it's a hand back", "Checking it's clean and safe", 'Checking for screens or re-photos'],
    rejNotHand: "We couldn't see your hand back clearly. Fit it inside the frame and give it one more try.",
    rejUnsafe: 'Just a plain hand back photo, please — nothing else in the frame.',
    rejSpoof: 'It looks like a photo of a screen or a print. Take a fresh photo of your real hand now.',
    rejGeneric: "That didn't quite come through. Please take another photo.",
    noteHint: "A warm one-line note is written once from your hand's record.",
    fillHint: 'Add each field to continue',
    retakeAfterReject: 'Retake photo',
    adultLabel: 'I confirm I am 18 or older, and this is my own hand.',
    adultHint: 'Confirm your age to continue',
    circuitOpen: "Today's new slots are full. Please come back tomorrow.",
    ipLimit: 'Already checked 3 times today. Please try again tomorrow.',
  },
  result: {
    archiveLabel: 'Archive',
    liveCamera: 'Live Camera',
    quoteLabel: 'First Impression Note',
    top: 'Top {p}%',
    amongF: 'Among Female',
    amongM: 'Among Male',
    pickedByMen: 'Picked by Men',
    pickedByWomen: 'Picked by Women',
    matches: 'Matches',
    resonant: 'Most resonant in',
    boostTitle: 'Vote 5 today = +10 guaranteed matches',
    boostSub: 'Your hand gets priority in upcoming duels, one by one',
    boostPill: '{n} / 5 done',
    boostActive: '+{r} guaranteed matches left',
    voteNow: 'Vote Now',
    saveStory: 'Save Story Card',
    copyLink: 'Copy link',
    copied: 'Link copied',
    deleteLabel: 'Delete',
    deleteTitle: 'Delete this hand?',
    deleteBody: "Your hand and its card disappear right away. This can't be undone.",
    deleteConfirm: 'Delete forever',
    deleteCancel: 'Keep it',
    deleteOnlyOwner: 'You can delete this hand only on the device where you uploaded it.',
    saveGoogle: 'Save w/ Google',
    saveGoogleSoon: 'Coming soon — your link already works as a bookmark.',
    notFoundTitle: 'This hand is no longer public',
    notFoundBody: 'It was removed by its owner or hidden after reports. Plenty of other hands are waiting.',
    notFoundCta: 'See other hands →',
    storySaved: 'Story card saved',
    storyHint: "If the download didn't start, press and hold the image below to save it.",
    close: 'Close',
    demoTag: 'Demo',
    justAdded: 'Your hand is live. Share your link and let the votes come in.',
    deleteAnytime: 'Delete anytime',
    emptyStat: '—',
    collectingTop: 'Collecting samples ({n}/{need})',
    collectingPick: 'Collecting ({m}/{need})',
    bookmarkHint: 'Bookmark this page to come back anytime',
    resonantEmpty: 'No country data yet',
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
    draw_design: 'a drawing table and design tools',
    music_art: 'an instrument and a stage',
    care_health: 'care work and healing hands',
    tools_field: 'tools and the open field',
    sports_fitness: 'training and the gym floor',
    service_drive: 'a counter and the open road',
    home_family: 'home and family',
    study_other: 'books and study',
  },
  noteTemplates: [
    'Hands that spend their days with {d} — patient, steady, and quietly dependable.',
    'A hand shaped by {d}: calm in motion, remembered for its even grace.',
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
    privacyLabel: '긴급 삭제 문의',
  },
  battle: {
    headline: '어느 손이 눈에 들어오나요?',
    subBlind: '하나를 눌러 주세요 — 정체는 탭한 뒤 공개돼요',
    subReveal: '공개됨 · 업로드까지 {n}판 남았어요',
    subUnlocked: '공개됨 · 업로드가 열렸어요',
    win: '승률 {p}%',
    newHand: '신규',
    picked: '내 선택',
    next: '다음 대결 →',
    hint: '같은 성별끼리 공정하게 · 설명 없이 한 탭',
    report: '사진 신고',
    votingAs: '투표자',
    woman: '여성',
    man: '남성',
    unlockTitle: '업로드가 열렸어요',
    unlockBody: '{n}판 투표를 마쳤어요. 내 손등을 올리고 아카이브 카드를 받아 보세요.',
    unlockCta: '내 손등 등록 →',
    coldTitle: '곧 손들이 도착해요',
    coldBody: '지금 열려 있는 대결이 없어요. 잠시 뒤 다시 와 주세요 — 갤러리는 매일 커지고 있어요.',
    coldCta: '새로고침',
    demoTag: '데모',
    refBanner: '공유 링크로 오셨어요 — 1판만 투표하면 업로드가 열려요.',
    globalLabel: '지금 등록된 손등',
  },
  report: {
    title: '사진 신고하기',
    body: '무엇이 문제인지 알려 주세요. 서로 다른 사람 3명이 신고하면 사진이 자동으로 숨겨져요.',
    pickPhoto: '어떤 사진인가요?',
    photoA: '위 사진',
    photoB: '아래 사진',
    reasons: ['손등 사진이 아니에요', '부적절해요', '도용 · 재촬영 같아요', '다른 문제'],
    cancel: '취소',
    submit: '신고 보내기',
    done: '감사해요. 확인할게요.',
  },
  upload: {
    eyebrow: '실시간 촬영만',
    lockedTitle: '업로드는 {n}판 투표 후에 열려요',
    lockedBody: '한 판 한 판이 진짜 손의 순위를 공정하게 만들어요. 진행은 이 기기에 저장돼요.',
    lockedCta: '지금 투표하기 →',
    lockedProgress: '{v} / {n}판',
    qrTitle: '휴대폰으로 라이브 카메라를 열어 주세요',
    qrBody: '휴대폰 카메라로 QR을 찍어요. 앨범 업로드는 막혀 있어요 — 손등은 지금 이 자리에서 실시간으로만 촬영해요.',
    qrUseDevice: '이 기기의 카메라로 계속하기',
    galleryBlocked: '앨범 차단',
    threeCheck: '3중 AI 검증',
    guide: '점선 틀 안에 손등을 맞춰 주세요',
    capture: '손등 촬영',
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
    autoSaved: '자동 기록: {ym} · 진짜 손등 확인됨',
    submit: '제출하고 한 줄 받기',
    verifying: '3가지 확인 중…',
    verifySteps: ['손등이 맞는지', '불건전한 내용은 없는지', '화면 재촬영은 아닌지'],
    rejNotHand: '손등이 잘 안 담겼어요. 점선 안에 손등을 맞춰 한 번 더 찍어 주세요.',
    rejUnsafe: '손등만 담긴 담백한 사진이면 충분해요. 다시 찍어 주세요.',
    rejSpoof: '화면이나 사진을 찍은 것 같아요. 지금 손등을 바로 찍어 주세요.',
    rejGeneric: '사진이 잘 확인되지 않았어요. 한 번 더 찍어 주세요.',
    noteHint: '따뜻한 한 줄은 내 손의 기록으로 한 번만 만들어 저장돼요.',
    fillHint: '항목을 모두 골라 주세요',
    retakeAfterReject: '다시 찍기',
    adultLabel: '만 19세 이상이며, 본인 손등 사진이에요.',
    adultHint: '연령 확인에 체크해 주세요',
    circuitOpen: '오늘의 신규 전시 슬롯이 마감됐어요. 내일 다시 와 주세요.',
    ipLimit: '오늘 확인은 3번까지예요. 내일 다시 시도해 주세요.',
  },
  result: {
    archiveLabel: '아카이브',
    liveCamera: '실시간 촬영',
    quoteLabel: '첫인상 한 줄',
    top: '상위 {p}%',
    amongF: '여성 중',
    amongM: '남성 중',
    pickedByMen: '남성의 선택',
    pickedByWomen: '여성의 선택',
    matches: '대결',
    resonant: '가장 공감한 곳',
    boostTitle: '오늘 5판 투표 = 추가 매칭 +10회 보장',
    boostSub: '5판을 채우면 내 손이 다음 대결에 하나씩 우선 노출돼요',
    boostPill: '{n} / 5판',
    boostActive: '보장 +{r}회 남음',
    voteNow: '투표하러 가기',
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
    saveGoogleSoon: '준비 중 — 지금은 링크를 즐겨찾기로 저장해 두세요.',
    notFoundTitle: '이 손은 더 이상 공개되지 않아요',
    notFoundBody: '등록자가 삭제했거나 신고로 숨겨졌어요. 다른 손들이 기다리고 있어요.',
    notFoundCta: '다른 손 보러 가기 →',
    storySaved: '스토리 카드를 저장했어요',
    storyHint: '저장이 시작되지 않으면 아래 이미지를 길게 눌러 저장해 주세요.',
    close: '닫기',
    demoTag: '데모',
    justAdded: '내 손이 공개됐어요. 링크를 공유하면 투표가 더 빨리 쌓여요.',
    deleteAnytime: '언제든 삭제',
    emptyStat: '—',
    collectingTop: '표본 수집 중 ({n}/{need})',
    collectingPick: '수집 중 ({m}/{need})',
    bookmarkHint: '북마크해 두면 언제든 다시 볼 수 있어요',
    resonantEmpty: '아직 국가별 데이터가 없어요',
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
    draw_design: '그림과 디자인 도구',
    music_art: '악기와 무대',
    care_health: '돌봄과 치유의 손',
    tools_field: '공구와 현장',
    sports_fitness: '운동과 트레이닝',
    service_drive: '매장과 핸들',
    home_family: '집안일과 가족',
    study_other: '책과 공부',
  },
  noteTemplates: [
    '{d} 곁에서 하루를 보내는 손. 차분하고 단단한 신뢰가 느껴져요.',
    '{d} 위에 쌓인 매일의 리듬이 결이 고른 손으로 남았어요.',
  ],
};

const JA: Dict = {
  langName: '日本語',
  common: {
    wordmark: 'DearHand',
    langSwitch: '言語',
    loading: '読み込み中…',
    error: '問題が発生しました。もう一度お試しください。',
    backHome: 'ギャラリーに戻る',
    privacyLabel: '削除のご連絡',
  },
  battle: {
    headline: '心に響く手はどちら？',
    subBlind: 'タップすると、あとから正体がわかります',
    subReveal: '公開 · アップロードまであと {n} 回',
    subUnlocked: '公開 · アップロードが開きました',
    win: '勝率 {p}%',
    newHand: '新規',
    picked: '選択',
    next: '次の対戦 →',
    hint: '同性どうしの公平な対戦 · 説明なしのワンタップ',
    report: '写真を報告',
    votingAs: '投票者',
    woman: '女性',
    man: '男性',
    unlockTitle: 'アップロードが開きました',
    unlockBody: '{n}回投票しました。手の甲を載せてアーカイブカードを受け取りましょう。',
    unlockCta: '自分の手を載せる →',
    coldTitle: '手はまもなく届きます',
    coldBody: 'ただいま対戦できるペアがありません。少ししてからもう一度どうぞ — ギャラリーは毎日ふえています。',
    coldCta: '更新',
    demoTag: 'デモ',
    refBanner: '共有リンクから来ました — 1回投票するとアップロードが開きます。',
    globalLabel: '登録された手',
  },
  report: {
    title: 'この写真を報告',
    body: '気になる点を教えてください。別の3人が報告すると自動で非公開になります。',
    pickPhoto: 'どの写真？',
    photoA: '上の写真',
    photoB: '下の写真',
    reasons: ['手の甲ではない', '不適切', '盗用・撮り直しの疑い', 'その他'],
    cancel: 'キャンセル',
    submit: '報告を送る',
    done: 'ありがとうございます。確認します。',
  },
  upload: {
    eyebrow: 'ライブ撮影のみ',
    lockedTitle: 'アップロードは {n} 回投票すると開きます',
    lockedBody: '1票ごとに本物の手の順位が公平になります。進み具合はこの端末に保存されます。',
    lockedCta: '今すぐ投票 →',
    lockedProgress: '{v} / {n} 回',
    qrTitle: 'スマホでライブカメラを開く',
    qrBody: 'スマホのカメラでQRを読み取ってください。アルバムからのアップロードはできません — 手の甲はその場で撮影します。',
    qrUseDevice: 'この端末のカメラで続ける',
    galleryBlocked: 'アルバム禁止',
    threeCheck: '3重AIチェック',
    guide: '点線の枠に手の甲を合わせてください',
    capture: '手の甲を撮影',
    retake: '撮り直す',
    camError: 'カメラを使えません。カメラの許可を確認して再試行してください。',
    camDenied: 'カメラの利用がブロックされています。ブラウザで許可してから再試行してください。',
    camRetry: '再試行',
    gender: '性別（必須）',
    female: '女性',
    male: '男性',
    age: '年齢層',
    country: '国（自動）',
    handWork: '手が主にしていること（10）',
    autoSaved: '自動記録: {ym} · 本物の手の甲を確認',
    submit: '送信してひと言を受け取る',
    verifying: '3つのチェック中…',
    verifySteps: ['手の甲かどうか', '不適切な内容がないか', '画面の撮り直しでないか'],
    rejNotHand: '手の甲がはっきり写っていません。枠に合わせてもう一度撮ってください。',
    rejUnsafe: '手の甲だけの、シンプルな写真で大丈夫です。撮り直してください。',
    rejSpoof: '画面や写真を撮したようです。いま手の甲をそのまま撮影してください。',
    rejGeneric: '確認できませんでした。もう一度撮ってください。',
    noteHint: 'あたたかいひと言は、手の記録から一度だけ書いて保存されます。',
    fillHint: 'すべての項目を選んでください',
    retakeAfterReject: '撮り直す',
    adultLabel: '18歳以上で、自分の手の甲の写真です。',
    adultHint: '年齢の確認にチェックしてください',
    circuitOpen: '本日の新規展示枠は埋まりました。また明日来てください。',
    ipLimit: '本日の確認は3回までです。明日またお試しください。',
  },
  result: {
    archiveLabel: 'アーカイブ',
    liveCamera: 'ライブ撮影',
    quoteLabel: '第一印象のひと言',
    top: '上位 {p}%',
    amongF: '女性の中で',
    amongM: '男性の中で',
    pickedByMen: '男性の選択',
    pickedByWomen: '女性の選択',
    matches: '対戦',
    resonant: '最も共感された国',
    boostTitle: '今日5回投票 = 追加マッチング +10回保証',
    boostSub: '5回を満たすと、あなたの手が次の対戦で優先的に登場します',
    boostPill: '{n} / 5 回',
    boostActive: '保証 +{r}回 残り',
    voteNow: '投票する',
    saveStory: 'ストーリーカード保存',
    copyLink: 'リンクをコピー',
    copied: 'リンクをコピーしました',
    deleteLabel: '削除',
    deleteTitle: 'この手を削除しますか？',
    deleteBody: '手とカードはすぐに消えます。元に戻せません。',
    deleteConfirm: '完全に削除',
    deleteCancel: '残す',
    deleteOnlyOwner: '削除はアップロードした端末でのみ可能です。',
    saveGoogle: 'Googleで保存',
    saveGoogleSoon: '準備中 — 今はリンクをブックマークしてください。',
    notFoundTitle: 'この手はもう公開されていません',
    notFoundBody: '本人が削除したか、報告により非公開になりました。ほかの手が待っています。',
    notFoundCta: 'ほかの手を見る →',
    storySaved: 'ストーリーカードを保存しました',
    storyHint: 'ダウンロードが始まらない場合は、下の画像を長押しして保存してください。',
    close: '閉じる',
    demoTag: 'デモ',
    justAdded: 'あなたの手が公開されました。リンクを共有すると投票が集まりやすくなります。',
    deleteAnytime: 'いつでも削除',
    emptyStat: '—',
    collectingTop: 'サンプル収集中 ({n}/{need})',
    collectingPick: '収集中 ({m}/{need})',
    bookmarkHint: 'ブックマークしておくといつでも見られます',
    resonantEmpty: 'まだ国ごとのデータはありません',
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
    draw_design: '絵とデザイン道具',
    music_art: '楽器と舞台',
    care_health: 'ケアと癒しの手',
    tools_field: '工具と現場',
    sports_fitness: '運動とトレーニング',
    service_drive: '店先とハンドル',
    home_family: '家事と家族',
    study_other: '本と勉強',
  },
  noteTemplates: [
    '{d}と共に一日を過ごす手。穏やかで、どこか頼もしさを感じます。',
    '{d}に刻まれた毎日のリズムが、均整のとれた手に表れています。',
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
    headline: '¿Qué mano te habla?',
    subBlind: 'Toca una — la identidad se revela después',
    subReveal: 'Revelado · faltan {n} para desbloquear la subida',
    subUnlocked: 'Revelado · Subida desbloqueada',
    win: '{p}% de victorias',
    newHand: 'Nueva',
    picked: 'ELEGIDA',
    next: 'Siguiente match →',
    hint: 'Duelo justo entre el mismo género · Sin instrucciones',
    report: 'Reportar foto',
    votingAs: 'Votando como',
    woman: 'Mujer',
    man: 'Hombre',
    unlockTitle: 'Subida desbloqueada',
    unlockBody: 'Votos listos. Sube el dorso de tu mano y recibe tu tarjeta de archivo.',
    unlockCta: 'Subir mi mano →',
    coldTitle: 'Las manos están llegando',
    coldBody: 'Ahora mismo no hay parejas abiertas. Vuelve en un rato — la galería crece cada día.',
    coldCta: 'Actualizar',
    demoTag: 'DEMO',
    refBanner: 'Llegaste desde un enlace compartido: con un voto se desbloquea la subida.',
    globalLabel: 'Manos registradas',
  },
  report: {
    title: 'Reportar esta foto',
    body: 'Cuéntanos qué pasa. Si 3 personas distintas reportan una foto, se oculta automáticamente.',
    pickPhoto: '¿Qué foto?',
    photoA: 'Foto de arriba',
    photoB: 'Foto de abajo',
    reasons: ['No es el dorso de una mano', 'Inapropiada', 'Robada o re-fotografiada', 'Otro motivo'],
    cancel: 'Cancelar',
    submit: 'Enviar reporte',
    done: 'Gracias, lo revisaremos.',
  },
  upload: {
    eyebrow: 'Solo cámara en vivo',
    lockedTitle: 'La subida se abre tras {n} votos',
    lockedBody: 'Cada voto hace más justo el ranking de manos reales. Tu progreso se guarda en este dispositivo.',
    lockedCta: 'Votar ahora →',
    lockedProgress: '{v} / {n} votos',
    qrTitle: 'Abre la cámara en vivo en tu móvil',
    qrBody:
      'Escanea el código QR con la cámara de tu móvil. Subir desde la galería está bloqueado: las manos se capturan en vivo, aquí mismo.',
    qrUseDevice: 'Usar la cámara de este dispositivo',
    galleryBlocked: 'Galería bloqueada',
    threeCheck: 'IA · 3 controles',
    guide: 'Coloca el dorso de tu mano dentro del marco',
    capture: 'Capturar mano',
    retake: 'Repetir',
    camError: 'Cámara no disponible. Permite el acceso y vuelve a intentarlo.',
    camDenied: 'Se bloqueó el acceso a la cámara. Permítelo en el navegador y vuelve a intentarlo.',
    camRetry: 'Reintentar',
    gender: 'Género (obligatorio)',
    female: 'Mujer',
    male: 'Hombre',
    age: 'Edad',
    country: 'País (automático)',
    handWork: 'Qué hacen más tus manos (10)',
    autoSaved: 'Guardado: {ym} · Dorso real verificado',
    submit: 'Enviar y generar nota',
    verifying: 'Haciendo los 3 controles…',
    verifySteps: ['Que sea el dorso de una mano', 'Que sea limpia y segura', 'Que no sea pantalla o re-foto'],
    rejNotHand: 'No se ve bien el dorso de tu mano. Colócala dentro del marco y prueba otra vez.',
    rejUnsafe: 'Solo el dorso de tu mano, nada más en la foto. Vuelve a capturar.',
    rejSpoof: 'Parece una foto de una pantalla o de un papel. Captura ahora tu mano real.',
    rejGeneric: 'No se pudo confirmar. Haz otra foto, por favor.',
    noteHint: 'La nota cálida se escribe una sola vez a partir del registro de tu mano.',
    fillHint: 'Completa todos los campos para continuar',
    retakeAfterReject: 'Repetir foto',
    adultLabel: 'Confirmo que tengo 18 años o más y que esta es mi propia mano.',
    adultHint: 'Confirma tu edad para continuar',
    circuitOpen: 'Hoy ya se llenaron los espacios nuevos. Vuelve mañana.',
    ipLimit: 'Hoy ya se comprobó 3 veces. Inténtalo de nuevo mañana.',
  },
  result: {
    archiveLabel: 'Archivo',
    liveCamera: 'Cámara en vivo',
    quoteLabel: 'Nota de primera impresión',
    top: 'Top {p}%',
    amongF: 'Entre mujeres',
    amongM: 'Entre hombres',
    pickedByMen: 'Elegida por hombres',
    pickedByWomen: 'Elegida por mujeres',
    matches: 'Duelos',
    resonant: 'Donde más resuena',
    boostTitle: '5 votos hoy = +10 duelos garantizados',
    boostSub: 'Tu mano aparece con prioridad en los próximos duelos, uno por uno',
    boostPill: '{n} / 5 hechos',
    boostActive: 'Quedan +{r} duelos garantizados',
    voteNow: 'Votar ahora',
    saveStory: 'Guardar tarjeta',
    copyLink: 'Copiar enlace',
    copied: 'Enlace copiado',
    deleteLabel: 'Eliminar',
    deleteTitle: '¿Eliminar esta mano?',
    deleteBody: 'Tu mano y su tarjeta desaparecen al instante. No se puede deshacer.',
    deleteConfirm: 'Eliminar para siempre',
    deleteCancel: 'Conservarla',
    deleteOnlyOwner: 'Solo puedes eliminar esta mano desde el dispositivo donde la subiste.',
    saveGoogle: 'Guardar con Google',
    saveGoogleSoon: 'Próximamente — guarda el enlace en marcadores por ahora.',
    notFoundTitle: 'Esta mano ya no es pública',
    notFoundBody: 'Su dueño la eliminó o se ocultó tras reportes. Hay muchas otras esperando.',
    notFoundCta: 'Ver otras manos →',
    storySaved: 'Tarjeta guardada',
    storyHint: 'Si la descarga no empezó, mantén pulsada la imagen de abajo para guardarla.',
    close: 'Cerrar',
    demoTag: 'Demo',
    justAdded: 'Tu mano ya está publicada. Comparte tu enlace para recibir votos más rápido.',
    deleteAnytime: 'Eliminar cuando quieras',
    emptyStat: '—',
    collectingTop: 'Recopilando muestras ({n}/{need})',
    collectingPick: 'Recopilando ({m}/{need})',
    bookmarkHint: 'Guarda esta página en marcadores para volver',
    resonantEmpty: 'Aún no hay datos por país',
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
    draw_design: 'una mesa de dibujo y herramientas de diseño',
    music_art: 'un instrumento y un escenario',
    care_health: 'el cuidado y la sanación',
    tools_field: 'herramientas y el campo',
    sports_fitness: 'el entrenamiento y el gimnasio',
    service_drive: 'un mostrador y el volante',
    home_family: 'la casa y la familia',
    study_other: 'los libros y el estudio',
  },
  noteTemplates: [
    'Manos que pasan el día con {d}: serenas, pacientes y dignas de confianza.',
    'El ritmo diario de {d} se nota en una mano de trazo parejo y tranquilo.',
  ],
};

const ZH_TW: Dict = {
  langName: '繁體中文',
  common: {
    wordmark: 'DearHand',
    langSwitch: '語言',
    loading: '載入中…',
    error: '出了點問題，請再試一次。',
    backHome: '回到集錦',
    privacyLabel: '緊急刪除查詢',
  },
  battle: {
    headline: '哪一隻手在對你說話？',
    subBlind: '點選一隻 — 點下後揭曉身分',
    subReveal: '已揭曉 · 再多 {n} 場即可解鎖上傳',
    subUnlocked: '已揭曉 · 已解鎖上傳',
    win: '勝率 {p}%',
    newHand: '新手上路',
    picked: '我的選擇',
    next: '下一場 →',
    hint: '同性別公平對決 · 不用說明，點一下就好',
    report: '檢舉照片',
    votingAs: '投票者',
    woman: '女生',
    man: '男生',
    unlockTitle: '已解鎖上傳',
    unlockBody: '你已投票 {n} 場。上傳你的手背，領取專屬典藏卡。',
    unlockCta: '上傳我的手 →',
    coldTitle: '雙手正在趕來',
    coldBody: '目前沒有可對決的配對。稍後再回來 — 集錦每天都會增加。',
    coldCta: '重新整理',
    demoTag: '示範',
    refBanner: '你是從分享連結來的 — 投 1 場就能解鎖上傳。',
    globalLabel: '目前登錄的手背',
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
    done: '謝謝，我們會處理。',
  },
  upload: {
    eyebrow: '僅限即時拍攝',
    lockedTitle: '投票 {n} 場後即可上傳',
    lockedBody: '每一票都讓真實雙手的排名更公平。進度會保存在這台裝置。',
    lockedCta: '現在去投票 →',
    lockedProgress: '{v} / {n} 場',
    qrTitle: '用手機開啟即時鏡頭',
    qrBody: '用手機相機掃描 QR 碼。相簿上傳已停用 — 手背只能當場即時拍攝。',
    qrUseDevice: '改用這台裝置的鏡頭',
    galleryBlocked: '相簿已封鎖',
    threeCheck: 'AI 三重檢核',
    guide: '把手背對準虛線框',
    capture: '拍攝手背',
    retake: '重拍',
    camError: '無法使用鏡頭。請允許相機權限後再試一次。',
    camDenied: '鏡頭存取被封鎖了。請在瀏覽器允許後再試一次。',
    camRetry: '再試一次',
    gender: '性別（必填）',
    female: '女生',
    male: '男生',
    age: '年齡層',
    country: '國家（自動）',
    handWork: '你的手主要在做什麼（10）',
    autoSaved: '自動記錄：{ym} · 已確認真實手背',
    submit: '送出並取得一句話',
    verifying: '正在進行三重檢核…',
    verifySteps: ['確認是手背', '確認內容乾淨安全', '確認不是翻拍螢幕'],
    rejNotHand: '手背沒有拍清楚。請把手背對準框內再拍一次。',
    rejUnsafe: '只要手背的乾淨照片就好，請重拍。',
    rejSpoof: '看起來像翻拍螢幕或照片。請當場拍下真實的手背。',
    rejGeneric: '照片沒能確認，請再拍一次。',
    noteHint: '溫暖的一句話會依你的手部紀錄只生成一次並保存。',
    fillHint: '請選好每個欄位',
    retakeAfterReject: '重拍',
    adultLabel: '我確認已滿 18 歲，且這是本人手背。',
    adultHint: '請勾選年齡確認以繼續',
    circuitOpen: '今天的新展示名額已滿，請明天再來。',
    ipLimit: '今天已確認 3 次，請明天再試。',
  },
  result: {
    archiveLabel: '典藏',
    liveCamera: '即時拍攝',
    quoteLabel: '第一印象的一句話',
    top: '前 {p}%',
    amongF: '女生之中',
    amongM: '男生之中',
    pickedByMen: '男生選擇',
    pickedByWomen: '女生選擇',
    matches: '對決',
    resonant: '最有共鳴的國家',
    boostTitle: '今天投 5 場 = 保證額外配對 +10 次',
    boostSub: '滿 5 場，你的手會在接下來的大對決中逐一優先登場',
    boostPill: '{n} / 5 場',
    boostActive: '保證 +{r} 次剩餘',
    voteNow: '去投票',
    saveStory: '儲存故事卡',
    copyLink: '複製連結',
    copied: '已複製連結',
    deleteLabel: '刪除',
    deleteTitle: '要刪除這隻手嗎？',
    deleteBody: '你的手和卡片會立刻消失，無法復原。',
    deleteConfirm: '永久刪除',
    deleteCancel: '先保留',
    deleteOnlyOwner: '只能在當初上傳的裝置上刪除。',
    saveGoogle: '用 Google 儲存',
    saveGoogleSoon: '即將推出 — 現在先把連結加進書籤吧。',
    notFoundTitle: '這個手部已不再公開',
    notFoundBody: '已被本人刪除，或因檢舉而隱藏。還有許多手正在等你。',
    notFoundCta: '看其他手 →',
    storySaved: '已儲存故事卡',
    storyHint: '若沒有開始下載，請長按下方圖片儲存。',
    close: '關閉',
    demoTag: '示範',
    justAdded: '你的手已公開。分享連結，投票會累積得更快。',
    deleteAnytime: '隨時可刪除',
    emptyStat: '—',
    collectingTop: '樣本收集進行中 ({n}/{need})',
    collectingPick: '收集中 ({m}/{need})',
    bookmarkHint: '把這頁加入書籤，隨時都能回來看',
    resonantEmpty: '還沒有各國資料',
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
    keyboard_office: '鍵盤與書桌',
    craft_kitchen: '廚房與工作台',
    draw_design: '畫桌與設計工具',
    music_art: '樂器與舞台',
    care_health: '照護與療癒',
    tools_field: '工具與現場',
    sports_fitness: '訓練與健身房',
    service_drive: '櫃檯與方向盤',
    home_family: '家務與家人',
    study_other: '書本與課業',
  },
  noteTemplates: [
    '與{d}為伍的一雙手，沉穩、耐心，讓人安心。',
    '{d}累積出的日常節奏，留在勻稱而從容的手上。',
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
