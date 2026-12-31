/**
 * Result-card report helpers (v2 TDS report card).
 *
 * - `HandReport` = `{ title, note, keywords[3], moodBars[3] }`, generated in the same single
 *   Vision call as the 3 checks (see vision.ts) and stored in `hands.ai_report` (nullable jsonb).
 * - `resolveHandReport(hand, locale)` is the single read path for `/h/[code]`:
 *     · `aiReport` present  → `source: 'ai'`     (what the model actually wrote)
 *     · `aiReport` null     → `source: 'default'` (clean locale-specific default for demo /
 *                            legacy rows registered before the report existed)
 *   The two are structurally distinguished by `source` so the UI never presents a default as AI output.
 * - Content rules (same as the Vision prompt): only the photo's light, balance and mood —
 *   no palm reading, personality, age, gender, race, health, wealth or job claims.
 */
import { DEMO_KO_NOTES } from './seed';
import { HAND_TYPES, type Hand, type HandReport, type Locale, type MoodBar } from './types';

export type ReportProfile = {
  title: string;
  keywords: [string, string, string];
  moodBars: [MoodBar, MoodBar, MoodBar];
};

/** Clean locale-specific default report — used when `ai_report` is null (demo / legacy rows). */
export const DEFAULT_REPORT_NOTES: Record<Locale, string> = {
  ko: '빛과 균형이 차분하게 정돈된 손이에요. 오래 봐도 편안한 첫인상을 줘요.',
  en: 'The light and balance of the photo leave a calm, tidy first impression.',
  ja: '光とバランスが落ち着いた、整った第一印象の手です。',
  es: 'La luz y el equilibrio de la foto dejan una primera impresión serena y cuidada.',
  'zh-TW': '照片的光線和比例，給人沉穩、俐落的第一印象。',
};

/**
 * Three deterministic profiles per locale — the first is the default report, the rest give the
 * mock Vision provider some variety when exercising the rich card locally.
 */
export const REPORT_PROFILES: Record<Locale, [ReportProfile, ReportProfile, ReportProfile]> = {
  ko: [
    {
      title: '차분하고 꼼꼼한 손',
      keywords: ['차분함', '단정함', '집중력'],
      moodBars: [
        { label: '단정함', score: 88 },
        { label: '차분함', score: 82 },
        { label: '따뜻함', score: 71 },
      ],
    },
    {
      title: '단정하고 믿음 가는 손',
      keywords: ['단정함', '안정감', '정돈됨'],
      moodBars: [
        { label: '단정함', score: 86 },
        { label: '안정감', score: 80 },
        { label: '차분함', score: 76 },
      ],
    },
    {
      title: '따뜻하고 넉넉한 손',
      keywords: ['따뜻함', '여유로움', '포근함'],
      moodBars: [
        { label: '따뜻함', score: 89 },
        { label: '여유로움', score: 78 },
        { label: '안정감', score: 73 },
      ],
    },
  ],
  en: [
    {
      title: 'Calm and careful hands',
      keywords: ['calm', 'neat', 'focus'],
      moodBars: [
        { label: 'Neat', score: 88 },
        { label: 'Calm', score: 82 },
        { label: 'Warm', score: 71 },
      ],
    },
    {
      title: 'Steady and tidy hands',
      keywords: ['steady', 'tidy', 'reliable'],
      moodBars: [
        { label: 'Tidy', score: 86 },
        { label: 'Steady', score: 80 },
        { label: 'Calm', score: 76 },
      ],
    },
    {
      title: 'Warm and easy hands',
      keywords: ['warm', 'easy', 'gentle'],
      moodBars: [
        { label: 'Warm', score: 89 },
        { label: 'Easy', score: 78 },
        { label: 'Calm', score: 73 },
      ],
    },
  ],
  ja: [
    {
      title: '落ち着いて丁寧な手',
      keywords: ['落ち着き', 'きちんと', '集中力'],
      moodBars: [
        { label: 'きちんと', score: 88 },
        { label: '落ち着き', score: 82 },
        { label: '温かさ', score: 71 },
      ],
    },
    {
      title: 'すっきり整った手',
      keywords: ['清潔感', '安定感', '丁寧さ'],
      moodBars: [
        { label: '清潔感', score: 86 },
        { label: '安定感', score: 80 },
        { label: '落ち着き', score: 76 },
      ],
    },
    {
      title: 'あたたかい余裕のある手',
      keywords: ['温もり', '余裕', '安心感'],
      moodBars: [
        { label: '温もり', score: 89 },
        { label: '余裕', score: 78 },
        { label: '安心感', score: 73 },
      ],
    },
  ],
  es: [
    {
      title: 'Manos calmas y cuidadas',
      keywords: ['calma', 'orden', 'concentración'],
      moodBars: [
        { label: 'Orden', score: 88 },
        { label: 'Calma', score: 82 },
        { label: 'Calidez', score: 71 },
      ],
    },
    {
      title: 'Manos firmes y pulcras',
      keywords: ['firmeza', 'pulcritud', 'confianza'],
      moodBars: [
        { label: 'Pulcro', score: 86 },
        { label: 'Firmeza', score: 80 },
        { label: 'Calma', score: 76 },
      ],
    },
    {
      title: 'Manos cálidas y serenas',
      keywords: ['calidez', 'serenidad', 'cercanía'],
      moodBars: [
        { label: 'Calidez', score: 89 },
        { label: 'Sereno', score: 78 },
        { label: 'Calma', score: 73 },
      ],
    },
  ],
  'zh-TW': [
    {
      title: '沉穩又細心的手',
      keywords: ['沉穩', '俐落', '專注'],
      moodBars: [
        { label: '俐落', score: 88 },
        { label: '沉穩', score: 82 },
        { label: '溫暖', score: 71 },
      ],
    },
    {
      title: '端正又可靠的手',
      keywords: ['端正', '安定', '整齊'],
      moodBars: [
        { label: '端正', score: 86 },
        { label: '安定', score: 80 },
        { label: '沉穩', score: 76 },
      ],
    },
    {
      title: '溫暖又從容的手',
      keywords: ['溫暖', '從容', '安心'],
      moodBars: [
        { label: '溫暖', score: 89 },
        { label: '從容', score: 78 },
        { label: '安心', score: 73 },
      ],
    },
  ],
};

const LOCALES: Locale[] = ['ko', 'en', 'ja', 'es', 'zh-TW'];
const CJK_LOCALES: Locale[] = ['ko', 'ja', 'zh-TW'];

export function asLocale(v: unknown): Locale | null {
  return typeof v === 'string' && (LOCALES as string[]).includes(v) ? (v as Locale) : null;
}

export function defaultReport(locale: Locale): ReportProfile & { note: string } {
  const p = REPORT_PROFILES[locale][0];
  return {
    title: p.title,
    note: DEFAULT_REPORT_NOTES[locale],
    keywords: [...p.keywords] as [string, string, string],
    moodBars: p.moodBars.map((b) => ({ ...b })) as [MoodBar, MoodBar, MoodBar],
  };
}

/** Keep the model's title short: Korean/Japanese/Chinese ≤ 14 chars, English/Spanish ≤ 4 words. */
function clipTitle(raw: string, locale: Locale): string {
  const clean = raw.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').replace(/\s+/g, ' ');
  if (!clean) return '';
  if (CJK_LOCALES.includes(locale)) return Array.from(clean).slice(0, 14).join('').trim();
  return clean.split(' ').slice(0, 4).join(' ').slice(0, 34).trim();
}

/** Warm note: at most 22 words (all locales — Korean/Japanese tokens are space separated too). */
function clipNote(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  const words = clean.split(' ').slice(0, 22).join(' ');
  return Array.from(words).slice(0, 180).join('').trim();
}

function clampScore(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  if (!Number.isFinite(n)) return null;
  return Math.max(55, Math.min(96, Math.round(n)));
}

/**
 * Normalise any raw/LLM/stored report into a well-formed HandReport for `locale`.
 * Missing pieces are filled from the locale default profile; keyword `#` prefixes and
 * score ranges are cleaned so nothing malformed can reach the card. Returns null only when
 * `raw` carries no report shape at all (e.g. null or a non-object).
 */
export function normalizeReport(raw: unknown, locale: Locale): HandReport | null {
  if (raw == null) return null;
  let obj: unknown = raw;
  if (typeof obj === 'string') {
    try {
      obj = JSON.parse(obj);
    } catch {
      return null;
    }
  }
  if (typeof obj !== 'object' || Array.isArray(obj)) return null;
  const r = obj as Record<string, unknown>;
  const fallback = REPORT_PROFILES[locale][0];

  const title = clipTitle(typeof r.title === 'string' ? r.title : '', locale);
  const note = clipNote(typeof r.note === 'string' ? r.note : '');

  const kwRaw = Array.isArray(r.keywords) ? r.keywords : Array.isArray(r.keyword) ? r.keyword : [];
  const keywords: string[] = [];
  for (const k of kwRaw) {
    if (typeof k !== 'string') continue;
    // hashtags are rendered by the UI — strip any "#" the model adds
    const clean = k.replace(/[#＃]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 18);
    if (clean && !keywords.includes(clean)) keywords.push(clean);
    if (keywords.length === 3) break;
  }
  for (const k of fallback.keywords) {
    if (keywords.length >= 3) break;
    if (!keywords.includes(k)) keywords.push(k);
  }

  const barsRaw = Array.isArray(r.moodBars) ? r.moodBars : Array.isArray(r.mood_bars) ? r.mood_bars : [];
  const moodBars: MoodBar[] = [];
  for (const b of barsRaw) {
    if (!b || typeof b !== 'object') continue;
    const o = b as Record<string, unknown>;
    const label = typeof o.label === 'string' ? o.label.trim().replace(/\s+/g, ' ').slice(0, 12) : '';
    const score = clampScore(o.score);
    if (!label || score === null) continue;
    if (moodBars.some((x) => x.label === label)) continue;
    moodBars.push({ label, score });
    if (moodBars.length === 3) break;
  }
  for (const b of fallback.moodBars) {
    if (moodBars.length >= 3) break;
    if (!moodBars.some((x) => x.label === b.label)) moodBars.push({ ...b });
  }

  return {
    title: title || fallback.title,
    note,
    keywords,
    moodBars,
  };
}

/** A stored report value from jsonb (object or JSON string) → HandReport | null (sanitised later on read). */
export function coerceStoredReport(raw: unknown): HandReport | null {
  if (raw == null) return null;
  let obj: unknown = raw;
  if (typeof obj === 'string') {
    try {
      obj = JSON.parse(obj);
    } catch {
      return null;
    }
  }
  if (typeof obj !== 'object' || Array.isArray(obj)) return null;
  const r = obj as Record<string, unknown>;
  const locale = asLocale(r.locale) ?? 'en';
  const normalized = normalizeReport(r, locale);
  if (!normalized) return null;
  return {
    ...normalized,
    note: typeof r.note === 'string' ? r.note : undefined,
    locale,
    provider: typeof r.provider === 'string' ? r.provider : undefined,
  };
}

/** Build the HandReport returned by the Mock Vision provider (deterministic per handType + variant). */
export function buildMockReport(locale: Locale, handType: string, variant: number, note: string): HandReport {
  const idx = HAND_TYPES.indexOf(handType as (typeof HAND_TYPES)[number]);
  const profile = REPORT_PROFILES[locale][((idx < 0 ? 0 : idx) + Math.abs(variant)) % 3];
  return {
    title: profile.title,
    note,
    keywords: [...profile.keywords],
    moodBars: profile.moodBars.map((b) => ({ ...b })),
    locale,
    provider: 'mock',
  };
}

export type ResolvedReport = {
  title: string;
  note: string;
  keywords: string[];
  moodBars: MoodBar[];
  /** `ai` = generated and stored by a real/mock Vision call · `default` = locale default helper */
  source: 'ai' | 'default';
  /** language the report text is written in */
  locale: Locale;
};

/**
 * Read path for `/h/[code]`: AI report when present (stored in `hands.ai_report`), otherwise a
 * clean locale-specific default report for demo / legacy rows (`ai_report` null).
 */
export function resolveHandReport(
  hand: Pick<Hand, 'code' | 'note' | 'noteLocale' | 'isDemo' | 'aiReport'>,
  locale: Locale,
): ResolvedReport {
  const stored = hand.aiReport ?? null;
  if (stored) {
    const repLocale = asLocale(stored.locale) ?? locale;
    const normalized = normalizeReport(stored, repLocale);
    if (normalized) {
      const aiNote = typeof stored.note === 'string' && stored.note.trim() ? clipNote(stored.note) : '';
      const note = aiNote || (hand.note ?? '').trim() || DEFAULT_REPORT_NOTES[locale];
      return {
        title: normalized.title,
        note: clipNote(note),
        keywords: normalized.keywords,
        moodBars: normalized.moodBars,
        source: 'ai',
        locale: repLocale,
      };
    }
  }

  const fallback = defaultReport(locale);
  let note = fallback.note;
  // Keep an existing hand's own note only when it was written in the visitor's language;
  // otherwise use the locale default so every locale reads cleanly.
  if (hand.isDemo) {
    if (locale === 'ko' && DEMO_KO_NOTES[hand.code]) note = DEMO_KO_NOTES[hand.code];
    else if (hand.noteLocale === locale && (hand.note ?? '').trim()) note = hand.note.trim();
  } else if (hand.noteLocale === locale && (hand.note ?? '').trim()) {
    note = hand.note.trim();
  }
  return {
    title: fallback.title,
    note,
    keywords: [...fallback.keywords],
    moodBars: fallback.moodBars.map((b) => ({ ...b })),
    source: 'default',
    locale,
  };
}
