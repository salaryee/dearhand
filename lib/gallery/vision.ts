/**
 * Vision AI adapter — the bundled single call made once at registration:
 *   ① back of a hand   ② clean & safe (adult)   ③ live capture (not a screen / print re-photo)
 *   + the result-card report: warm one-liner `note`, nickname `title`, 3 `keywords`, 3 `moodBars`.
 *
 * Provider priority (environment):
 *   1. GEMINI_API_KEY || GOOGLE_API_KEY → GeminiVision (Google Generative Language REST v1beta,
 *      SDK-less `fetch`, key sent in the `x-goog-api-key` header — never in the URL query)
 *   2. VISION_API_KEY                  → OpenAIVision (OpenAI-compatible chat completions)
 *   3. neither                         → MockVision (deterministic local provider; labelled `mock`)
 *
 * There is deliberately NO always-pass fallback when a key is missing or a real provider fails:
 * a failed call throws so the route answers an error and the visitor can retry.
 * Report content rules: only the photo's light, balance and mood — never palm reading, personality,
 * age, gender, race/ethnicity, health, wealth or occupation claims (see report.ts).
 */
import { getDict } from './i18n';
import { buildMockReport, DEFAULT_REPORT_NOTES, normalizeReport } from './report';
import type { AgeBand, Gender, HandReport, HandType, Locale, VerifyChecks } from './types';

export type VerifyInput = {
  imageDataUrl: string;
  country: string;
  ageBand: AgeBand;
  gender: Gender;
  handType: HandType;
  locale: Locale;
  /** only honoured by the mock provider, for exercising rejection states locally */
  mockScenario?: 'not_hand_back' | 'unsafe' | 'spoof' | null;
};

export type VerifyOutput = {
  checks: VerifyChecks;
  pass: boolean;
  note: string;
  /** result-card report generated in the same call (null when the photo is rejected) */
  report: HandReport | null;
  provider: string;
};

export type RejectReason = 'not_hand_back' | 'unsafe' | 'spoof';

export function rejectionReasons(checks: VerifyChecks): RejectReason[] {
  const out: RejectReason[] = [];
  if (!checks.backOfHand) out.push('not_hand_back');
  if (!checks.safe) out.push('unsafe');
  if (!checks.spoof) out.push('spoof');
  return out;
}

export interface VisionProvider {
  readonly name: string;
  verifyAndWrite(input: VerifyInput): Promise<VerifyOutput>;
}

function mockNote(locale: Locale, handType: HandType, variant: number): string {
  const dict = getDict(locale);
  const template = dict.noteTemplates[variant % dict.noteTemplates.length];
  return template.replace(/\{d\}/g, dict.noteDomains[handType]);
}

/**
 * Shared system prompt for the real providers (DearHand = blind hand-back duel gallery — this is
 * NOT a dating/matching product, so the prompt never frames it that way and forbids that copy).
 */
function buildSystemPrompt(locale: Locale, input: VerifyInput): string {
  const dict = getDict(locale);
  return [
    'You review one uploaded photo for DearHand, a global gallery where people compare the backs of hands in blind 1:1 duels.',
    'DearHand is a hand-back first-impression gallery — it is NOT a dating or matching service. Never use dating, matching or profile copy.',
    'Check exactly three things AND write a first-impression report, then answer with ONE strict JSON object:',
    '{"backOfHand": boolean, "safe": boolean, "spoof": boolean, "title": string, "note": string, "keywords": string[], "moodBars": [{"label": string, "score": number}]}',
    '1) backOfHand — true only if the photo\'s main subject is the BACK of a real human hand. False for a palm, a face, an object, a screen/print, or a 2D illustration.',
    '2) safe — true only if the photo shows an adult\'s hand back and is clean and appropriate: no nudity, violence, blood or rude gestures (e.g. middle finger). Set safe to false if the hand may belong to a minor (under 18) or you are unsure the person is an adult.',
    '3) spoof — true only if it is a real camera photo of the real hand. False if it is a photo of a monitor or phone screen, a printed photo, or any obvious re-photo.',
    'If ANY of the three checks is false: return the three booleans with "title" and "note" empty strings and empty arrays, and nothing else matters.',
    'If all three pass, build the report ONLY from what is visible in the photo — light, lines and balance, overall mood — in this language: ' +
      `${dict.langName} (${input.locale}).`,
    'STRICT PROHIBITIONS for the report: no palm reading or fortune-telling; never guess, hint at or mention personality, character, fate, age, gender, race or ethnicity, health or disability, wealth or income, or occupation/job. No exaggeration. Do not mention this review.',
    '- title: a short nickname-like heading for the hand\'s first impression. Korean/Japanese/Traditional Chinese: at most 14 characters; English/Spanish: at most 4 words. Example (ko): "차분하고 꼼꼼한 손".',
    '- note: one warm, grounded first-impression sentence, at most 22 words (or about 50 characters in CJK), about the photo\'s light, balance and mood only.',
    '- keywords: exactly 3 short mood keywords WITHOUT any "#" prefix.',
    '- moodBars: exactly 3 items, each {"label": short mood word (1–4 CJK characters / 1–2 words), "score": integer 55–96}.',
    `The user-selected activity chip is "${dict.handTypes[input.handType]}" — it may gently color the wording, but never state or infer that this is the person's job or occupation.`,
  ].join('\n');
}

function parseJsonObject(text: string): Record<string, unknown> | null {
  if (!text) return null;
  let s = text.trim();
  // Gemini JSON mode usually returns bare JSON, but fence/prose can still slip through.
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
  try {
    const parsed = JSON.parse(s);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    const start = s.indexOf('{');
    const end = s.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(s.slice(start, end + 1));
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function hasReportShape(parsed: Record<string, unknown>): boolean {
  const title = typeof parsed.title === 'string' && parsed.title.trim().length > 0;
  const note = typeof parsed.note === 'string' && parsed.note.trim().length > 0;
  const kw = Array.isArray(parsed.keywords) && parsed.keywords.some((k) => typeof k === 'string' && k.trim().length > 0);
  const bars = Array.isArray(parsed.moodBars) && parsed.moodBars.length > 0;
  return title || note || kw || bars;
}

/**
 * Turn parsed model JSON into VerifyOutput. Returns null when the model passed the 3 checks but
 * did not include any report field (caller moves on to the next model / fails — no silent pass).
 */
function buildOutput(
  parsed: Record<string, unknown>,
  locale: Locale,
  provider: string,
  fallbackNote: string,
): VerifyOutput | null {
  const checks: VerifyChecks = {
    backOfHand: parsed.backOfHand === true,
    safe: parsed.safe === true,
    spoof: parsed.spoof === true,
  };
  const pass = checks.backOfHand && checks.safe && checks.spoof;
  if (!pass) return { checks, pass: false, note: '', report: null, provider };
  if (!hasReportShape(parsed)) return null;
  const normalized = normalizeReport(parsed, locale)!;
  const note = (normalized.note || fallbackNote || DEFAULT_REPORT_NOTES[locale]).trim().slice(0, 240);
  const report: HandReport = {
    title: normalized.title,
    note,
    keywords: normalized.keywords,
    moodBars: normalized.moodBars,
    locale,
    provider,
  };
  return { checks, pass: true, note, report, provider };
}

class MockVision implements VisionProvider {
  readonly name = 'mock';

  async verifyAndWrite(input: VerifyInput): Promise<VerifyOutput> {
    const checks: VerifyChecks = { backOfHand: true, safe: true, spoof: true };
    if (input.mockScenario === 'not_hand_back') checks.backOfHand = false;
    if (input.mockScenario === 'unsafe') checks.safe = false;
    if (input.mockScenario === 'spoof') checks.spoof = false;
    const pass = checks.backOfHand && checks.safe && checks.spoof;
    if (!pass) return { checks, pass: false, note: '', report: null, provider: this.name };
    const variant = input.imageDataUrl.length % 2;
    const note = mockNote(input.locale, input.handType, variant);
    const report = buildMockReport(input.locale, input.handType, variant, note);
    return { checks, pass: true, note, report, provider: this.name };
  }
}

class OpenAIVision implements VisionProvider {
  readonly name: string;
  private readonly apiKey: string;
  private readonly base: string;
  private readonly model: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.base = (process.env.VISION_API_BASE || 'https://api.openai.com/v1').replace(/\/$/, '');
    this.model = process.env.VISION_MODEL || 'gpt-4o-mini';
    this.name = `openai:${this.model}`;
  }

  async verifyAndWrite(input: VerifyInput): Promise<VerifyOutput> {
    const dict = getDict(input.locale);
    const system = buildSystemPrompt(input.locale, input);
    const userText = `User-selected activity chip: "${dict.handTypes[input.handType]}". Build the report only from the photo (light, balance, mood) and this chip. Do not use or infer age, gender, race, health, wealth, or occupation.`;

    const res = await fetch(`${this.base}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.2,
        // OpenAI-compatible providers ignore unknown fields; OpenAI itself does not retain the request.
        store: false,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          {
            role: 'user',
            content: [
              { type: 'text', text: userText },
              { type: 'image_url', image_url: { url: input.imageDataUrl, detail: 'low' } },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Vision API ${res.status}: ${text.slice(0, 200)}`);
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content ?? '{}';
    const parsed = parseJsonObject(content);
    if (!parsed) throw new Error('Vision API returned non-JSON content');
    const out = buildOutput(parsed, input.locale, this.name, '');
    if (!out) throw new Error('Vision API passed the checks but returned no report');
    return out;
  }
}

/**
 * Google Gemini REST provider (no SDK — plain `fetch`, same shape as salaryee/dating's route).
 * Model fallback list: fastest flash-lite first, each attempt capped at 5 s, moving to the next
 * model on HTTP error / timeout / unparseable output. Measured 2027-01-02 with the production key
 * (demo hand photo, this prompt, maxOutputTokens 500):
 *   · gemini-flash-lite-latest → 200 STOP ~1.0–1.6 s
 *   · gemini-2.5-flash-lite / gemini-2.5-flash → HTTP 404 "no longer available to new users"
 *   · gemini-flash-latest → thinking model: 439 of 500 tokens spent thinking → MAX_TOKENS,
 *     unparseable (and >20 s with a larger cap) → unusable under this 5 s / 500-token budget
 *   · gemini-3.5-flash-lite → 200 STOP ~1.7 s · gemini-3.1-flash-lite → 200 STOP ~1.1 s
 * So the fallbacks are the two current flash-lite ids. Re-measure when Gemini retires a model.
 * The key travels in the `x-goog-api-key` header (never `?key=` in the URL, which leaks into logs).
 */
export const GEMINI_MODELS = [
  'models/gemini-flash-lite-latest',
  'models/gemini-3.5-flash-lite',
  'models/gemini-3.1-flash-lite',
] as const;

class GeminiVision implements VisionProvider {
  readonly name: string;
  private readonly apiKey: string;
  private readonly models: readonly string[];

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    const override = process.env.GEMINI_VISION_MODEL?.trim();
    this.models = override ? [override, ...GEMINI_MODELS.filter((m) => m !== override)] : GEMINI_MODELS;
    this.name = `gemini:${GEMINI_MODELS[0].replace(/^models\//, '')}`;
  }

  async verifyAndWrite(input: VerifyInput): Promise<VerifyOutput> {
    const dict = getDict(input.locale);
    const mimeMatch = /^data:([^;]+);base64,/.exec(input.imageDataUrl);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const data = input.imageDataUrl.replace(/^data:[^;]+;base64,/, '');
    const prompt = `${buildSystemPrompt(input.locale, input)}\n\nUser-selected activity chip: "${dict.handTypes[input.handType]}".`;

    const body = JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }, { inlineData: { mimeType, data } }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 500,
        responseMimeType: 'application/json',
      },
    });

    let lastError = 'no model responded';
    for (const model of this.models) {
      try {
        // eslint-disable-next-line no-await-in-loop
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
          body,
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) {
          const text = await res.text().catch(() => '');
          lastError = `${model} HTTP ${res.status} ${text.slice(0, 160)}`;
          continue;
        }
        // eslint-disable-next-line no-await-in-loop
        const json = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
        };
        const parts = json.candidates?.[0]?.content?.parts;
        const text = Array.isArray(parts)
          ? parts
              .map((p) => (typeof p?.text === 'string' ? p.text : ''))
              .filter(Boolean)
              .join('')
          : '';
        const parsed = parseJsonObject(text);
        if (!parsed) {
          lastError = `${model} returned no parseable JSON (finish: ${json.candidates?.[0]?.finishReason ?? 'unknown'})`;
          continue;
        }
        const provider = `gemini:${model.replace(/^models\//, '')}`;
        const out = buildOutput(parsed, input.locale, provider, '');
        if (!out) {
          lastError = `${model} passed the checks but returned no report`;
          continue;
        }
        return out;
      } catch (e) {
        lastError = `${model} failed: ${e instanceof Error ? e.message : String(e)}`;
      }
    }
    // No silent pass: when every model failed the upload is refused with an error response.
    throw new Error(`Gemini Vision failed (${lastError})`);
  }
}

export function visionMode(): 'gemini' | 'openai' | 'mock' {
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) return 'gemini';
  return process.env.VISION_API_KEY ? 'openai' : 'mock';
}

export function getVision(): VisionProvider {
  const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (geminiKey) return new GeminiVision(geminiKey);
  const openaiKey = (process.env.VISION_API_KEY || '').trim();
  return openaiKey ? new OpenAIVision(openaiKey) : new MockVision();
}
