/**
 * DearHand — 4-axis · 16 archetypes (2⁴) — deterministic mapping.
 *
 * The Vision model only scores four visual axes (0..100 integers). The 4-letter type code
 * (e.g. `SCKL`) and its fixed archetype name/one-line copy are NEVER invented by the model:
 * `scoresToArchetypeCode(axes)` maps each score at the 50 threshold to one letter —
 *   ① 윤곽 Structure : S Sharp (>= 50) ↔ F Soft  (< 50)   bones · knuckles · tendons
 *   ② 질감 Texture   : R Raw   (>= 50) ↔ C Clean (< 50)   grain · work marks
 *   ③ 온도감 Tone    : W Warm  (>= 50) ↔ K Cool  (< 50)   visual colour temperature
 *   ④ 비례 Line      : L Long  (>= 50) ↔ D Dense (< 50)   hand-to-finger ratio · thickness
 * giving 16 codes from SRWL to FCKD. `ARCHETYPES` holds the 16 fixed types in all 5 locales
 * (name · default vivid one-line observation · 3 default keyword chips).
 *
 * Copy rules: vivid, shareable archetype tone (no bland praise like "차분하고 꼼꼼한 손"), but
 * still a visual impression only — no palm reading / fortune-telling and no claims about
 * personality, age, gender, race, health, wealth or occupation.
 */
import type { HandAxes, Locale } from './types';

export type AxisKey = 'structure' | 'texture' | 'tone' | 'line';

export const AXIS_ORDER: readonly AxisKey[] = ['structure', 'texture', 'tone', 'line'];

/** Score threshold: >= 50 picks the high letter, < 50 the low letter. */
export const AXIS_THRESHOLD = 50;

export const AXIS_SIDES: readonly { key: AxisKey; high: string; low: string }[] = [
  { key: 'structure', high: 'S', low: 'F' },
  { key: 'texture', high: 'R', low: 'C' },
  { key: 'tone', high: 'W', low: 'K' },
  { key: 'line', high: 'L', low: 'D' },
];

/** Localised axis labels for the 4 quantitative bars (KO·EN·JA·ES·zh-TW). */
export const AXIS_LABELS: Record<Locale, Record<AxisKey, string>> = {
  ko: { structure: '윤곽', texture: '질감', tone: '온도감', line: '비례' },
  en: { structure: 'Structure', texture: 'Texture', tone: 'Tone', line: 'Line' },
  ja: { structure: '輪郭', texture: '質感', tone: '温度感', line: '比率' },
  es: { structure: 'Estructura', texture: 'Textura', tone: 'Tono', line: 'Proporción' },
  'zh-TW': { structure: '輪廓', texture: '質感', tone: '溫度感', line: '比例' },
};

export const ARCHETYPE_CODES = [
  'SRWL',
  'SRWD',
  'SRKL',
  'SRKD',
  'SCWL',
  'SCWD',
  'SCKL',
  'SCKD',
  'FRWL',
  'FRWD',
  'FRKL',
  'FRKD',
  'FCWL',
  'FCWD',
  'FCKL',
  'FCKD',
] as const;

export type ArchetypeCode = (typeof ARCHETYPE_CODES)[number];

/** Canonical representative scores for a code (used for the home preview and default reports). */
const HIGH_SCORE: Record<AxisKey, number> = { structure: 82, texture: 74, tone: 68, line: 80 };
const LOW_SCORE: Record<AxisKey, number> = { structure: 24, texture: 30, tone: 32, line: 26 };

/** The single deterministic mapping: 4 axis scores → 4-letter archetype code. */
export function scoresToArchetypeCode(axes: HandAxes): ArchetypeCode {
  let out = '';
  for (const side of AXIS_SIDES) {
    const score = Number(axes[side.key]);
    out += Number.isFinite(score) && score >= AXIS_THRESHOLD ? side.high : side.low;
  }
  return out as ArchetypeCode;
}

export function isArchetypeCode(v: unknown): v is ArchetypeCode {
  return typeof v === 'string' && (ARCHETYPE_CODES as readonly string[]).includes(v);
}

/** Representative 0..100 scores for a code — always maps back to the same code. */
export function representativeAxes(code: ArchetypeCode): HandAxes {
  return {
    structure: code[0] === 'S' ? HIGH_SCORE.structure : LOW_SCORE.structure,
    texture: code[1] === 'R' ? HIGH_SCORE.texture : LOW_SCORE.texture,
    tone: code[2] === 'W' ? HIGH_SCORE.tone : LOW_SCORE.tone,
    line: code[3] === 'L' ? HIGH_SCORE.line : LOW_SCORE.line,
  };
}

/** Clamp any raw axis object into 4 integer scores 0..100; null when any axis is missing. */
export function normalizeAxes(raw: unknown): HandAxes | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const out = { structure: 0, texture: 0, tone: 0, line: 0 };
  for (const key of AXIS_ORDER) {
    const v = o[key];
    const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
    if (!Number.isFinite(n)) return null;
    out[key] = Math.max(0, Math.min(100, Math.round(n)));
  }
  return out;
}

export type LocalizedArchetype = {
  /** fixed archetype name (the result-card title) */
  name: string;
  /** default vivid one-line observation (used when the model's note is absent) */
  line: string;
  /** 3 default keyword chips (rendered with #) */
  keywords: [string, string, string];
};

export type Archetype = Record<Locale, LocalizedArchetype> & { code: ArchetypeCode };

/**
 * 16 fixed archetypes. Order follows `ARCHETYPE_CODES`:
 *   S/F 윤곽 · R/C 질감 · W/K 온도감 · L/D 비례
 */
export const ARCHETYPES: Record<ArchetypeCode, Archetype> = {
  SRWL: {
    code: 'SRWL',
    ko: {
      name: '뙤약볕 장인의 손',
      line: '볕에 그을린 손등에 힘줄이 길게 솟아, 손끝까지 야무진 결이 살아 있어요.',
      keywords: ['햇볕결', '힘줄', '손끝'],
    },
    en: {
      name: 'Sun-baked artisan hands',
      line: 'Long tendons rise across a sun-warmed hand back, and every line looks put to good use.',
      keywords: ['sun-warmed', 'tendons', 'crafted'],
    },
    ja: {
      name: '陽に焼けた職人の手',
      line: '日差しを浴びた手の甲に腱がすっと伸び、指先まで力強い気配が宿っています。',
      keywords: ['陽焼け', '腱', '指先'],
    },
    es: {
      name: 'Manos de artesano al sol',
      line: 'Tendones largos bajo un sol tibio: una mano que se ve puesta a trabajar.',
      keywords: ['sol', 'tendones', 'oficio'],
    },
    'zh-TW': {
      name: '曬過太陽的匠人之手',
      line: '手背曬出暖色，筋骨線條又長又清楚，每個細節都像用得很實在。',
      keywords: ['陽光', '筋骨', '俐落'],
    },
  },
  SRWD: {
    code: 'SRWD',
    ko: {
      name: '화덕 앞 대장의 손',
      line: '굵고 또렷한 마디가 불 앞에서 단단하게 벼려진 듯한 인상을 줘요.',
      keywords: ['단단함', '불빛', '마디'],
    },
    en: {
      name: 'Forge-fire builder hands',
      line: 'Thick, crisp knuckles look forged in heat — the kind of hand back that feels solid at a glance.',
      keywords: ['solid', 'firelit', 'knuckles'],
    },
    ja: {
      name: '炎前の鍛冶師の手',
      line: '太くはっきりした関節が、炎の中で鍛えられたような芯の強さを感じさせます。',
      keywords: ['芯の強さ', '炎', '関節'],
    },
    es: {
      name: 'Manos de forjador',
      line: 'Nudillos gruesos y marcados que parecen templados al fuego; transmiten solidez.',
      keywords: ['sólido', 'fuego', 'nudillos'],
    },
    'zh-TW': {
      name: '爐火前打造者的手',
      line: '關節粗而分明，像在火裡鍛過一樣，一眼就給人厚實可靠的感覺。',
      keywords: ['厚實', '爐火', '關節'],
    },
  },
  SRKL: {
    code: 'SRKL',
    ko: {
      name: '새벽 조각가의 손',
      line: '차가운 공기 같은 손등에 긴 힘줄이 또렷하게 새겨져 있어요.',
      keywords: ['새벽결', '조각선', '긴 손가락'],
    },
    en: {
      name: 'Dawn sculptor hands',
      line: 'Long tendons stand out on a cool-toned hand back, as if light just hit fresh stone.',
      keywords: ['dawn', 'carved line', 'long'],
    },
    ja: {
      name: '夜明けの彫刻家の手',
      line: '冷たい空気のような手の甲に長い腱がくっきり浮かび、研ぎ澄まされた印象です。',
      keywords: ['夜明け', '彫刻線', '長い指'],
    },
    es: {
      name: 'Manos de escultor al alba',
      line: 'Tendones largos sobre un dorso fresco, como luz cayendo sobre piedra recién tallada.',
      keywords: ['alba', 'tallado', 'larga'],
    },
    'zh-TW': {
      name: '破曉雕刻家的手',
      line: '冷調的手背上浮著長長的筋骨，像剛落刀的石面一樣清醒銳利。',
      keywords: ['破曉', '刀刻線', '長指'],
    },
  },
  SRKD: {
    code: 'SRKD',
    ko: {
      name: '한겨울 등반가의 손',
      line: '각진 마디와 탄탄한 손등, 서늘한 기운이 단단한 산처럼 느껴져요.',
      keywords: ['서리결', '각진 마디', '묵직함'],
    },
    en: {
      name: 'Winter climber hands',
      line: 'Angular knuckles and a sturdy back give off a crisp, mountain-air steadiness.',
      keywords: ['frosted', 'angular', 'sturdy'],
    },
    ja: {
      name: '真冬の山登りの手',
      line: '角ばった関節としっかりした甲に、凍った山肌のようなたくましさがあります。',
      keywords: ['霜の気配', '角ばり', 'がっしり'],
    },
    es: {
      name: 'Manos de alpinista invernal',
      line: 'Nudillos angulosos y un dorso firme que transmiten la calma fría de la montaña.',
      keywords: ['escarcha', 'angular', 'firme'],
    },
    'zh-TW': {
      name: '寒冬登山者的手',
      line: '關節有稜有角、手背厚實，散發像霜雪山稜般沉穩的力量。',
      keywords: ['霜感', '有稜角', '穩重'],
    },
  },
  SCWL: {
    code: 'SCWL',
    ko: {
      name: '노을 서예가의 손',
      line: '매끈한 손등 위로 긴 손가락이 붓처럼 곱게 뻗어 따뜻한 빛을 머금었어요.',
      keywords: ['붓결', '노을빛', '곧은 선'],
    },
    en: {
      name: 'Sunset calligrapher hands',
      line: 'Long fingers sweep neatly from a smooth hand back, holding a warm, brushstroke-like glow.',
      keywords: ['brushstroke', 'sunset', 'clean line'],
    },
    ja: {
      name: '夕焼けの書道家の手',
      line: 'なめらかな甲から長い指が筆のように伸び、あたたかな光をまとっています。',
      keywords: ['筆の線', '夕焼け', 'まっすぐ'],
    },
    es: {
      name: 'Manos de calígrafo al atardecer',
      line: 'Dedos largos y un dorso liso con un brillo cálido, como una pincelada al sol.',
      keywords: ['pincel', 'atardecer', 'línea'],
    },
    'zh-TW': {
      name: '夕陽書法家的手',
      line: '光滑的手背伸出修長手指，像毛筆一揮，帶著暖陽般的光澤。',
      keywords: ['筆痕', '夕陽', '直線'],
    },
  },
  SCWD: {
    code: 'SCWD',
    ko: {
      name: '아침 식탁 셰프의 손',
      line: '정갈하게 다듬어진 손등이 도톰하고 또렷해, 따뜻한 주방의 온기가 느껴져요.',
      keywords: ['정갈함', '도톰함', '아침빛'],
    },
    en: {
      name: 'Morning chef hands',
      line: 'A neatly trimmed, full hand back with crisp edges — warm like a kitchen at daybreak.',
      keywords: ['neat', 'full', 'daybreak'],
    },
    ja: {
      name: '朝の食卓のシェフの手',
      line: '整った甲がふっくらと厚みがあり、夜明けのキッチンのような温もりを感じます。',
      keywords: ['端正', 'ふっくら', '朝の光'],
    },
    es: {
      name: 'Manos de chef matutino',
      line: 'Un dorso pulcro y relleno, con bordes nítidos y el calor de una cocina al amanecer.',
      keywords: ['pulcro', 'relleno', 'amanecer'],
    },
    'zh-TW': {
      name: '晨間主廚的手',
      line: '手背修整得乾淨、厚薄適中，線條俐落，像清晨廚房一樣溫暖。',
      keywords: ['乾淨', '厚實', '晨光'],
    },
  },
  SCKL: {
    code: 'SCKL',
    ko: {
      name: '한밤 건축가의 손',
      line: '매끈한 손등 위로 긴 손가락이 칼같이 곧게 뻗어, 차분한 도면 같은 인상이에요.',
      keywords: ['도면선', '매끈함', '새벽감'],
    },
    en: {
      name: 'Midnight architect hands',
      line: 'Long fingers stretch straight from a smooth hand back, crisp as midnight blueprint lines.',
      keywords: ['blueprint', 'sleek', 'midnight'],
    },
    ja: {
      name: '真夜中の建築家の手',
      line: 'なめらかな甲から長い指が定規のように伸び、静かな設計図のような印象です。',
      keywords: ['設計線', 'なめらか', '真夜中'],
    },
    es: {
      name: 'Manos de arquitecto nocturno',
      line: 'Dedos largos y rectos sobre un dorso liso, nítidos como líneas de plano a medianoche.',
      keywords: ['plano', 'liso', 'medianoche'],
    },
    'zh-TW': {
      name: '深夜建築師的手',
      line: '光滑手背上修長的手指筆直伸展，像午夜圖紙一樣冷靜俐落。',
      keywords: ['圖紙線', '光滑', '深夜'],
    },
  },
  SCKD: {
    code: 'SCKD',
    ko: {
      name: '정밀 시계공의 손',
      line: '작고 가지런한 손등이 또렷한 선으로 정돈돼, 정확한 톱니 같은 인상이에요.',
      keywords: ['톱니선', '정돈됨', '유리빛'],
    },
    en: {
      name: 'Precision watchmaker hands',
      line: 'Compact and even, with sharp clean edges — the hand back of a perfectly tuned gear.',
      keywords: ['gears', 'precise', 'glass'],
    },
    ja: {
      name: '精密時計職人の手',
      line: '小ぶりで均整のとれた甲が鋭く整い、歯車のように正確な印象を与えます。',
      keywords: ['歯車', '整然', 'ガラス'],
    },
    es: {
      name: 'Manos de relojero preciso',
      line: 'Compacto y parejo, con bordes limpios: un dorso afinado como un mecanismo.',
      keywords: ['engranaje', 'preciso', 'cristal'],
    },
    'zh-TW': {
      name: '精密鐘錶匠的手',
      line: '小巧勻稱的手背線條清楚，像校準過的齒輪一樣精準。',
      keywords: ['齒輪', '精準', '玻璃感'],
    },
  },
  FRWL: {
    code: 'FRWL',
    ko: {
      name: '풀내음 정원사의 손',
      line: '부드러운 손등 곳곳에 흙내음 같은 결이 남아, 길게 뻗은 손가락이 햇살을 닮았어요.',
      keywords: ['흙내음', '햇살결', '풀잎'],
    },
    en: {
      name: 'Garden-soil botanist hands',
      line: 'Soft contours carry traces of soil, and long fingers seem to reach toward the sun.',
      keywords: ['soil', 'sunlit', 'leaf'],
    },
    ja: {
      name: '草の匂いの庭師の手',
      line: 'やわらかな甲に土の気配が残り、長い指は陽だまりのように伸びています。',
      keywords: ['土の香り', '陽だまり', '葉'],
    },
    es: {
      name: 'Manos de jardinero con tierra',
      line: 'Contornos suaves con rastros de tierra y dedos largos que parecen buscar el sol.',
      keywords: ['tierra', 'sol', 'hoja'],
    },
    'zh-TW': {
      name: '草地園丁的手',
      line: '手背線條柔和、留著泥土的質感，修長手指像伸向陽光。',
      keywords: ['泥土', '陽光', '葉子'],
    },
  },
  FRWD: {
    code: 'FRWD',
    ko: {
      name: '아침 빵집 주인의 손',
      line: '말랑한 손등에 밀가루 같은 포근한 결이 배어, 넉넉하고 따뜻한 인상이에요.',
      keywords: ['밀가루결', '포근함', '넉넉함'],
    },
    en: {
      name: 'Morning bakery hands',
      line: 'A soft, full hand back dusted with warm texture — cosy as fresh bread at dawn.',
      keywords: ['floury', 'cosy', 'full'],
    },
    ja: {
      name: '朝のパン屋の手',
      line: 'やわらかい甲に粉のような温かな質感がにじみ、ふっくらと安心感があります。',
      keywords: ['粉の気配', 'ふんわり', 'たっぷり'],
    },
    es: {
      name: 'Manos de panadería',
      line: 'Un dorso suave y lleno con una textura cálida, hogareño como el pan recién hecho.',
      keywords: ['harina', 'cálido', 'lleno'],
    },
    'zh-TW': {
      name: '清晨麵包店的手',
      line: '柔軟飽滿的手背透著像麵粉般的暖意，令人安心。',
      keywords: ['麵粉', '柔軟', '飽滿'],
    },
  },
  FRKL: {
    code: 'FRKL',
    ko: {
      name: '안개 숲 사진가의 손',
      line: '보송한 손등에 긴 손가락이 성기게 뻗어, 안갯속처럼 잔잔한 분위기예요.',
      keywords: ['안갯결', '보송함', '긴 손끝'],
    },
    en: {
      name: 'Foggy-forest photographer hands',
      line: 'Soft-textured and cool-toned, with long fingers spaced out like mist through trees.',
      keywords: ['misty', 'soft grain', 'long tips'],
    },
    ja: {
      name: '霧の森の写真家の手',
      line: 'しっとりした甲に長い指が疎らに伸び、霧の中のような静かな雰囲気です。',
      keywords: ['霧の気配', 'しっとり', '長い指先'],
    },
    es: {
      name: 'Manos de fotógrafo en la niebla',
      line: 'Textura suave y tono frío, con dedos largos separados como niebla entre árboles.',
      keywords: ['niebla', 'suave', 'dedos largos'],
    },
    'zh-TW': {
      name: '霧林攝影師的手',
      line: '質感柔軟、色調偏冷，修長手指疏落得像霧中的樹影。',
      keywords: ['霧氣', '柔軟', '長指尖'],
    },
  },
  FRKD: {
    code: 'FRKD',
    ko: {
      name: '눈밭 산장지기의 손',
      line: '동글동글한 손등에 생활의 결이 남아, 겨울 숲처럼 차분하고 든든해 보여요.',
      keywords: ['겨울결', '든든함', '동글함'],
    },
    en: {
      name: 'Snow-cabin keeper hands',
      line: 'A rounded, lived-in hand back with a wintry calm — quiet and reassuring as a snowed-in lodge.',
      keywords: ['wintry', 'cosy', 'rounded'],
    },
    ja: {
      name: '雪の山小屋番の手',
      line: '丸みのある甲に暮らしの跡が残り、冬の森のように静かで頼もしい手です。',
      keywords: ['冬の気配', '頼もしさ', '丸み'],
    },
    es: {
      name: 'Manos de guardabosques',
      line: 'Un dorso redondeado y vivido con calma invernal; tranquilo y firme como una cabaña.',
      keywords: ['invernal', 'firme', 'redondo'],
    },
    'zh-TW': {
      name: '雪屋守林人的手',
      line: '手背圓潤、帶著生活痕跡，像冬林一樣安靜又可靠。',
      keywords: ['冬意', '可靠', '圓潤'],
    },
  },
  FCWL: {
    code: 'FCWL',
    ko: {
      name: '노을 피아니스트의 손',
      line: '결 고운 손등에 긴 손가락이 부드럽게 휘어, 노을처럼 따뜻한 선을 그려요.',
      keywords: ['건반선', '노을결', '맑은 결'],
    },
    en: {
      name: 'Sunset pianist hands',
      line: 'Smooth and warm, with long fingers curving gently as if over quiet keys.',
      keywords: ['keys', 'sunset', 'smooth'],
    },
    ja: {
      name: '夕焼けのピアニストの手',
      line: 'きめ細やかな甲から長い指がやわらかく曲がり、夕焼けのような線を描きます。',
      keywords: ['鍵盤線', '夕焼け', '澄んだ肌'],
    },
    es: {
      name: 'Manos de pianista al atardecer',
      line: 'Liso y cálido, con dedos largos que se curvan suave como sobre un teclado.',
      keywords: ['teclas', 'atardecer', 'liso'],
    },
    'zh-TW': {
      name: '夕陽鋼琴家的手',
      line: '手背細滑、色調溫暖，修長手指輕輕彎出像夕陽般的弧線。',
      keywords: ['琴鍵線', '夕陽', '細滑'],
    },
  },
  FCWD: {
    code: 'FCWD',
    ko: {
      name: '햇살 머핀의 손',
      line: '말랑하고 결 고운 손등이 도톰하게 부풀어, 갓 구운 머핀처럼 포근해요.',
      keywords: ['머핀결', '말랑함', '햇살빛'],
    },
    en: {
      name: 'Sunny muffin hands',
      line: 'Soft, smooth and plump — a hand back as warm and cosy as a fresh-baked muffin.',
      keywords: ['muffin', 'soft', 'sunny'],
    },
    ja: {
      name: '陽だまりマフィンの手',
      line: 'やわらかくきめ細やかな甲がふっくら盛り上がり、焼きたてのマフィンのよう。',
      keywords: ['マフィン', 'やわらか', '陽だまり'],
    },
    es: {
      name: 'Manos de muffin al sol',
      line: 'Suave, liso y relleno: un dorso tan cálido como un muffin recién horneado.',
      keywords: ['muffin', 'suave', 'soleado'],
    },
    'zh-TW': {
      name: '暖陽瑪芬的手',
      line: '柔軟細滑又圓潤，像剛出爐的瑪芬一樣暖呼呼的。',
      keywords: ['瑪芬', '柔軟', '暖陽'],
    },
  },
  FCKL: {
    code: 'FCKL',
    ko: {
      name: '달빛 발레리나의 손',
      line: '매끈한 손등 위로 긴 손가락이 우아하게 뻗어, 달빛처럼 서늘하고 곱게 빛나요.',
      keywords: ['달빛선', '우아함', '맑음'],
    },
    en: {
      name: 'Moonlit ballet hands',
      line: 'A sleek hand back with long, graceful fingers glowing cool and clear like moonlight.',
      keywords: ['moonlight', 'graceful', 'clear'],
    },
    ja: {
      name: '月光のバレリーナの手',
      line: 'なめらかな甲から長い指が優雅に伸び、月光のように涼やかに澄んでいます。',
      keywords: ['月光線', '優雅', '澄み'],
    },
    es: {
      name: 'Manos de bailarina a la luna',
      line: 'Un dorso estilizado con dedos largos y gráciles que brillan fríos como la luna.',
      keywords: ['luna', 'grácil', 'claro'],
    },
    'zh-TW': {
      name: '月光芭蕾舞者的手',
      line: '手背滑順、手指修長優雅，像月光一樣清涼透亮。',
      keywords: ['月光線', '優雅', '清透'],
    },
  },
  FCKD: {
    code: 'FCKD',
    ko: {
      name: '고요한 서재의 손',
      line: '결 고운 손등이 야무지게 모여, 서늘한 서재처럼 차분하고 정갈한 인상이에요.',
      keywords: ['서재결', '정갈함', '고요함'],
    },
    en: {
      name: 'Quiet library hands',
      line: 'A smooth, compact hand back that sits tidy and still — calm as a hush in a library.',
      keywords: ['hushed', 'tidy', 'calm'],
    },
    ja: {
      name: '静かな書斎の手',
      line: 'きめ細やかな甲がすっきりまとまり、涼しい書斎のように穏やかで整っています。',
      keywords: ['書斎', '端正', '静けさ'],
    },
    es: {
      name: 'Manos de biblioteca',
      line: 'Un dorso liso y compacto que se ve ordenado y quieto, sereno como un susurro de sala.',
      keywords: ['silencio', 'orden', 'calma'],
    },
    'zh-TW': {
      name: '靜謐書房的手',
      line: '手背細滑、收得小巧，像涼爽的書房一樣安靜整齊。',
      keywords: ['書房', '整齊', '安靜'],
    },
  },
};

/** Home preview example archetype (Sharp · Clean · Cool · Long). */
export const PREVIEW_ARCHETYPE: ArchetypeCode = 'SCKL';

export function getArchetype(code: ArchetypeCode): Archetype {
  return ARCHETYPES[code];
}

export function archetypeName(code: ArchetypeCode, locale: Locale): string {
  return ARCHETYPES[code][locale].name;
}

export function archetypeLine(code: ArchetypeCode, locale: Locale): string {
  return ARCHETYPES[code][locale].line;
}

export function archetypeKeywords(code: ArchetypeCode, locale: Locale): [string, string, string] {
  return [...ARCHETYPES[code][locale].keywords] as [string, string, string];
}

export function axisLabels(locale: Locale): Record<AxisKey, string> {
  return AXIS_LABELS[locale] ?? AXIS_LABELS.en;
}

/** Deterministic default archetype for a hand (legacy rows without an AI report). */
export function defaultArchetypeFor(seed: number): ArchetypeCode {
  const n = Math.abs(Math.trunc(seed)) % ARCHETYPE_CODES.length;
  return ARCHETYPE_CODES[n];
}
