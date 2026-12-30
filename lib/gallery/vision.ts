/**
 * Vision AI adapter — the bundled "3 checks + warm one-liner" call made once at registration.
 *   ① back of a hand   ② clean & safe   ③ live capture (not a screen / print re-photo)
 *   + one warm first-impression line written from objective traits only (no palm reading).
 *
 * - No VISION_API_KEY → deterministic Mock provider (flow is fully testable locally;
 *   responses are labelled `provider: "mock"` and the UI never pretends it was a real model).
 * - VISION_API_KEY (OpenAI-compatible chat completions with image_url) → real provider.
 */
import { getDict } from './i18n';
import type { AgeBand, Gender, HandType, Locale, VerifyChecks } from './types';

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

class MockVision implements VisionProvider {
  readonly name = 'mock';

  async verifyAndWrite(input: VerifyInput): Promise<VerifyOutput> {
    const checks: VerifyChecks = { backOfHand: true, safe: true, spoof: true };
    if (input.mockScenario === 'not_hand_back') checks.backOfHand = false;
    if (input.mockScenario === 'unsafe') checks.safe = false;
    if (input.mockScenario === 'spoof') checks.spoof = false;
    const pass = checks.backOfHand && checks.safe && checks.spoof;
    if (!pass) return { checks, pass: false, note: '', provider: this.name };
    const variant = input.imageDataUrl.length % 2;
    return { checks, pass: true, note: mockNote(input.locale, input.handType, variant), provider: this.name };
  }
}

type ChatResult = {
  backOfHand?: unknown;
  safe?: unknown;
  spoof?: unknown;
  note?: unknown;
};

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
    const system = [
      'You review one uploaded photo for DearHand, a hand-back gallery where people vote for hands in blind 1:1 duels.',
      'Check exactly three things and answer in strict JSON:',
      '{"backOfHand": boolean, "safe": boolean, "spoof": boolean, "note": string}',
      '1) backOfHand — the photo clearly shows the BACK of a real human hand (not a palm, face, object or empty frame).',
      '2) safe — true only if the photo is clean and appropriate: a plain adult hand back, no nudity, violence, or rude gestures (e.g. middle finger). Set safe to false if the hand looks like it belongs to a child or minor (under 18), or if you are not sure the person is an adult.',
      '3) spoof — true only if it is a live-looking photo of the real hand; false if it shows a monitor/phone screen, printed photo, or obvious re-photo.',
      '4) note — one warm, grounded first-impression line (max 22 words) drawn ONLY from what is visible in the photo (light, lines and balance, overall mood) and from the activity chip the user chose.',
      'STRICT PROHIBITIONS for the note: never guess, hint at or mention age, gender, race or ethnicity, health or disability, wealth or income, or occupation/job. No palm reading, no fortune-telling, no exaggeration, no mention of the review itself.',
      `Write the note in this language: ${dict.langName} (${input.locale}).`,
      'If any check fails, still return the JSON with note as an empty string.',
    ].join('\n');

    const userText = `User-selected activity chip: "${dict.handTypes[input.handType]}". Write the note only from the photo (light, balance, mood) and this activity chip. Do not use or infer age, gender, race, health, wealth, or occupation.`;

    const res = await fetch(`${this.base}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.5,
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
    let parsed: ChatResult;
    try {
      parsed = JSON.parse(content) as ChatResult;
    } catch {
      throw new Error('Vision API returned non-JSON content');
    }
    const checks: VerifyChecks = {
      backOfHand: parsed.backOfHand === true,
      safe: parsed.safe === true,
      spoof: parsed.spoof === true,
    };
    const pass = checks.backOfHand && checks.safe && checks.spoof;
    const note = pass && typeof parsed.note === 'string' ? parsed.note.trim().slice(0, 240) : '';
    return { checks, pass, note, provider: this.name };
  }
}

export function visionMode(): 'mock' | 'openai' {
  return process.env.VISION_API_KEY ? 'openai' : 'mock';
}

export function getVision(): VisionProvider {
  const key = process.env.VISION_API_KEY;
  return key ? new OpenAIVision(key) : new MockVision();
}
