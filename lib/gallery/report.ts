/**
 * Result-card report helpers — v3 (4-axis · 16 archetypes) with v2 backward compatibility.
 *
 * - v3 `HandReport` = `{ axes: {structure,texture,tone,line}, archetypeCode, note, keywords[3],
 *   locale, provider }`, generated in the same single Vision call as the 3 checks (vision.ts)
 *   and stored in `hands.ai_report` (nullable jsonb). `archetypeCode` is ALWAYS derived from
 *   `axes` by `scoresToArchetypeCode` (lib/gallery/archetypes.ts) — never by the model.
 * - v2 rows stored before the 4-axis update keep `{ title, note, keywords[3], moodBars[3] }`
 *   and still render through the legacy branch (`mode: 'legacy'`).
 * - Rows with no report at all (`ai_report` null — pre-report legacy rows) get a deterministic
 *   locale archetype default (`source: 'default'`).
 * - `resolveHandReport(hand, locale)` is the single read path for `/h/[code]`.
 *
 * Content rules (same as the Vision prompt): only the photo's light, contour, texture,
 * temperature and proportion — no palm reading, personality, age, gender, race, health,
 * wealth or occupation claims.
 */
import {
  archetypeKeywords,
  archetypeLine,
  archetypeName,
  defaultArchetypeFor,
  normalizeAxes,
  PREVIEW_ARCHETYPE,
  representativeAxes,
  scoresToArchetypeCode,
  type ArchetypeCode,
} from './archetypes';
import type { Hand, HandAxes, HandReport, Locale, MoodBar } from './types';

const LOCALES: Locale[] = ['ko', 'en', 'ja', 'es', 'zh-TW'];
const CJK_LOCALES: Locale[] = ['ko', 'ja', 'zh-TW'];

/* -------------------------------------------------------------------------- */
/* Legacy (v2) profiles — still used to render rows stored before v3          */
/* -------------------------------------------------------------------------- */

export type LegacyReportProfile = {
  title: string;
  keywords: [string, string, string];
  moodBars: [MoodBar, MoodBar, MoodBar];
};

/** Legacy v2 default one-line notes (used only when a legacy row has no note). */
export const DEFAULT_REPORT_NOTES: Record<Locale, string> = {
  ko: '빛과 균형이 차분하게 정돈된 손이에요. 오래 봐도 편안한 첫인상을 줘요.',
  en: 'The light and balance of the photo leave a calm, tidy first impression.',
  ja: '光とバランスが落ち着いた、整った第一印象の手です。',
  es: 'La luz y el equilibrio de la foto dejan una primera impresión serena y cuidada.',
  'zh-TW': '照片的光線和比例，給人沉穩、俐落的第一印象。',
};

/** Legacy v2 deterministic profiles per locale. */
export const REPORT_PROFILES: Record<Locale, [LegacyReportProfile, LegacyReportProfile, LegacyReportProfile]> = {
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

export function asLocale(v: unknown): Locale | null {
  return typeof v === 'string' && (LOCALES as string[]).includes(v) ? (v as Locale) : null;
}

/* -------------------------------------------------------------------------- */
/* Text sanitising                                                            */
/* -------------------------------------------------------------------------- */

/** Keep the model's title short: Korean/Japanese/Chinese ≤ 14 chars, English/Spanish ≤ 4 words. */
function clipTitle(raw: string, locale: Locale): string {
  const clean = raw.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').replace(/\s+/g, ' ');
  if (!clean) return '';
  if (CJK_LOCALES.includes(locale)) return Array.from(clean).slice(0, 14).join('').trim();
  return clean.split(' ').slice(0, 4).join(' ').slice(0, 34).trim();
}

/** One-line observation: at most 22 words (all locales) and 180 chars. */
export function clipNote(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  const words = clean.split(' ').slice(0, 22).join(' ');
  return Array.from(words).slice(0, 180).join('').trim();
}

/** Exactly 3 clean keyword chips (no `#`), filled from `fallback` when the model gives fewer. */
export function clipKeywords(raw: unknown, fallback: readonly string[]): [string, string, string] {
  const list: string[] = [];
  const arr = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[,，]/) : [];
  for (const k of arr) {
    if (typeof k !== 'string') continue;
    const clean = k.replace(/[#＃]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 18);
    if (clean && !list.includes(clean)) list.push(clean);
    if (list.length === 3) break;
  }
  for (const k of fallback) {
    if (list.length >= 3) break;
    if (!list.includes(k)) list.push(k);
  }
  return [list[0], list[1], list[2]];
}

/* -------------------------------------------------------------------------- */
/* v3 normalisation (Vision output & stored jsonb)                            */
/* -------------------------------------------------------------------------- */

export type NormalizedV3 = {
  axes: HandAxes;
  archetype: ArchetypeCode;
  note: string;
  keywords: [string, string, string];
};

/**
 * Normalise a model JSON object (top-level `structure` / `texture` / `tone` / `line` scores
 * + `note` + `keywords`) into a v3 report. Returns null when the four axis scores are missing
 * or `note` is empty — the caller then moves to the next model (no silent fake scores).
 */
export function normalizeV3Output(raw: Record<string, unknown>, locale: Locale): NormalizedV3 | null {
  const axes = normalizeAxes(raw);
  if (!axes) return null;
  const archetype = scoresToArchetypeCode(axes);
  const note = clipNote(typeof raw.note === 'string' ? raw.note : '');
  if (!note) return null;
  const keywords = clipKeywords(raw.keywords, archetypeKeywords(archetype, locale));
  return { axes, archetype, note, keywords };
}

/** Build the stored HandReport for a v3 model result (archetypeCode computed by code). */
export function buildV3Report(
  raw: Record<string, unknown>,
  locale: Locale,
  provider: string,
): HandReport | null {
  const v3 = normalizeV3Output(raw, locale);
  if (!v3) return null;
  return {
    axes: v3.axes,
    archetypeCode: v3.archetype,
    note: v3.note,
    keywords: v3.keywords,
    locale,
    provider,
  };
}

/* -------------------------------------------------------------------------- */
/* Legacy (v2) normalisation — only for rows stored before the 4-axis update   */
/* -------------------------------------------------------------------------- */

function clampLegacyScore(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  if (!Number.isFinite(n)) return null;
  return Math.max(55, Math.min(96, Math.round(n)));
}

/** Normalise a legacy v2 report (`title` / `note` / `keywords` / `moodBars`). */
export function normalizeLegacyReport(raw: unknown, locale: Locale): HandReport | null {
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
  const keywords = clipKeywords(r.keywords ?? r.keyword, fallback.keywords);

  const barsRaw = Array.isArray(r.moodBars) ? r.moodBars : Array.isArray(r.mood_bars) ? r.mood_bars : [];
  const moodBars: MoodBar[] = [];
  for (const b of barsRaw) {
    if (!b || typeof b !== 'object') continue;
    const o = b as Record<string, unknown>;
    const label = typeof o.label === 'string' ? o.label.trim().replace(/\s+/g, ' ').slice(0, 12) : '';
    const score = clampLegacyScore(o.score);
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

/** A stored `ai_report` jsonb value (object or JSON string) → sanitised HandReport | null. */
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
  const provider = typeof r.provider === 'string' ? r.provider : undefined;
  const note = typeof r.note === 'string' ? clipNote(r.note) : '';

  // v3: 4 axis scores present → code is recomputed here (stored code is never trusted)
  const axes = normalizeAxes(r.axes);
  if (axes) {
    const archetype = scoresToArchetypeCode(axes);
    const keywords = clipKeywords(r.keywords, archetypeKeywords(archetype, locale));
    return {
      axes,
      archetypeCode: archetype,
      note,
      keywords,
      locale,
      provider,
    };
  }

  // v2 legacy shape
  const legacy = normalizeLegacyReport(r, locale);
  if (!legacy) return null;
  return {
    ...legacy,
    note: note || legacy.note,
    locale,
    provider,
  };
}

/** Home preview report (fixed example archetype, no real participant data). */
export function previewReport(locale: Locale): {
  archetype: ArchetypeCode;
  axes: HandAxes;
  title: string;
  note: string;
  keywords: [string, string, string];
} {
  const code = PREVIEW_ARCHETYPE;
  return {
    archetype: code,
    axes: representativeAxes(code),
    title: archetypeName(code, locale),
    note: archetypeLine(code, locale),
    keywords: archetypeKeywords(code, locale),
  };
}

/** Build the v3 HandReport returned by the Mock Vision provider (deterministic per handType). */
export function buildMockReport(locale: Locale, handType: string, variant: number): HandReport {
  const index = HAND_TYPE_ORDER.indexOf(handType);
  const code = defaultArchetypeFor((index < 0 ? 0 : index) * 2 + Math.abs(variant));
  return {
    axes: representativeAxes(code),
    archetypeCode: code,
    note: archetypeLine(code, locale),
    keywords: archetypeKeywords(code, locale),
    locale,
    provider: 'mock',
  };
}

const HAND_TYPE_ORDER = [
  'keyboard_office',
  'craft_kitchen',
  'draw_design',
  'music_art',
  'care_health',
  'tools_field',
  'sports_fitness',
  'service_drive',
  'home_family',
  'study_other',
];

/* -------------------------------------------------------------------------- */
/* Read path — resolveHandReport (single source for /h/[code])                 */
/* -------------------------------------------------------------------------- */

export type ArchetypeReportView = {
  mode: 'archetype';
  source: 'ai' | 'default';
  /** fixed 4-letter archetype code derived from axes */
  archetype: ArchetypeCode;
  /** 4 quantitative scores 0..100 */
  axes: HandAxes;
  /** localised fixed archetype name (viewer locale) */
  title: string;
  /** vivid one-line observation (AI note when present, else archetype default) */
  note: string;
  /** 3 keyword chips (AI keywords when present, else archetype defaults) */
  keywords: string[];
  moodBars: null;
  /** language of `note` / `keywords` */
  locale: Locale;
};

export type LegacyReportView = {
  mode: 'legacy';
  source: 'ai' | 'default';
  archetype: null;
  axes: null;
  title: string;
  note: string;
  keywords: string[];
  moodBars: MoodBar[];
  locale: Locale;
};

export type ResolvedReport = ArchetypeReportView | LegacyReportView;

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Read path for `/h/[code]`:
 *   · stored v3 report (axes)        → archetype mode, `source: 'ai'` (code recomputed from axes)
 *   · stored v2 report (title/bars)  → legacy mode,    `source: 'ai'` (row stored before v3)
 *   · no stored report (`ai_report` null) → deterministic locale archetype default, `source: 'default'`
 */
export function resolveHandReport(
  hand: Pick<Hand, 'code' | 'note' | 'noteLocale' | 'aiReport'>,
  locale: Locale,
): ResolvedReport {
  const stored = hand.aiReport ?? null;
  if (stored) {
    const storedLocale = asLocale(stored.locale) ?? locale;
    const axes = normalizeAxes(stored.axes);
    if (axes) {
      const archetype = scoresToArchetypeCode(axes);
      const aiNote = typeof stored.note === 'string' ? clipNote(stored.note) : '';
      const handNote = hand.noteLocale === storedLocale && (hand.note ?? '').trim() ? clipNote(hand.note) : '';
      const note = aiNote || handNote || clipNote(archetypeLine(archetype, locale));
      return {
        mode: 'archetype',
        source: 'ai',
        archetype,
        axes,
        title: archetypeName(archetype, locale),
        note,
        keywords: clipKeywords(stored.keywords, archetypeKeywords(archetype, storedLocale)),
        moodBars: null,
        locale: storedLocale,
      };
    }
    const legacy = normalizeLegacyReport(stored, storedLocale);
    if (legacy) {
      const aiNote = clipNote(legacy.note ?? '');
      const note = aiNote || clipNote(hand.note ?? '') || DEFAULT_REPORT_NOTES[storedLocale];
      return {
        mode: 'legacy',
        source: 'ai',
        archetype: null,
        axes: null,
        title: legacy.title ?? REPORT_PROFILES[storedLocale][0].title,
        note,
        keywords: legacy.keywords ?? [...REPORT_PROFILES[storedLocale][0].keywords],
        moodBars: legacy.moodBars ?? REPORT_PROFILES[storedLocale][0].moodBars.map((b) => ({ ...b })),
        locale: storedLocale,
      };
    }
  }

  // No stored report → deterministic v3 default archetype for this hand code.
  const archetype = defaultArchetypeFor(hashCode(hand.code));
  const handNote = hand.noteLocale === locale && (hand.note ?? '').trim() ? clipNote(hand.note) : '';
  return {
    mode: 'archetype',
    source: 'default',
    archetype,
    axes: representativeAxes(archetype),
    title: archetypeName(archetype, locale),
    note: handNote || clipNote(archetypeLine(archetype, locale)),
    keywords: archetypeKeywords(archetype, locale),
    moodBars: null,
    locale,
  };
}
