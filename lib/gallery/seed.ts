/**
 * Explicit demo placeholders for the warm-gallery MVP.
 * Loaded ONLY when DEMO_SEED=true (see config.ts).
 *
 * - Images are photo-style hand samples in /public/demo (hand-01..06.webp, 600px wide —
 *   six crops/mirrors of the two handrank samples so no same-gender duel shows the same frame).
 * - Every record carries `isDemo: true`, and the UI labels demo hands with a light "DEMO" capsule.
 * - `DEMO_KO_NOTES` gives each demo hand a short Korean one-liner for the `ko` locale.
 * - Swapping in real consented hand photos later = replace this file's data / insert real rows.
 */
import type { Hand, Locale, Vote } from './types';

const T = '2026-12-30T00:00:00.000Z';

const NO_TOKEN = 'demo-seed-no-delete-token';

type DemoHand = Omit<
  Hand,
  'aiReport' | 'isDemo' | 'status' | 'reportCount' | 'boostUntil' | 'guaranteedBoostRemaining' | 'verifyProvider' | 'deleteTokenHash' | 'createdAt'
>;

const DEMO_HANDS: DemoHand[] = [
  // ---- Female ----
  {
    code: 'demo-f1',
    imageUrl: '/demo/hand-01.webp',
    country: 'KR',
    gender: 'F',
    ageBand: '30s',
    handType: 'keyboard_office',
    registeredYm: '2026.12',
    note: '차분한 균형 위에 매일의 일을 차곡차곡 쌓아 온 손. 오래 곁에 두고 싶은 신뢰가 느껴져요.',
    noteLocale: 'ko',
  },
  {
    code: 'demo-f2',
    imageUrl: '/demo/hand-04.webp',
    country: 'JP',
    gender: 'F',
    ageBand: '20s',
    handType: 'craft_kitchen',
    registeredYm: '2026.11',
    note: '毎日の仕事を丁寧に重ねてきた、落ち着いたバランスの手。そばに置いておきたい安心感があります。',
    noteLocale: 'ja',
  },
  {
    code: 'demo-f3',
    imageUrl: '/demo/hand-02.webp',
    country: 'US',
    gender: 'F',
    ageBand: '30s',
    handType: 'draw_design',
    registeredYm: '2026.12',
    note: 'A calm, composed hand that turns quiet thought into steady craft — remembered for its gentle balance.',
    noteLocale: 'en',
  },
  {
    code: 'demo-f4',
    imageUrl: '/demo/hand-05.webp',
    country: 'ES',
    gender: 'F',
    ageBand: '40s',
    handType: 'care_health',
    registeredYm: '2026.10',
    note: 'Manos serenas y cuidadosas, acostumbradas a sostener a otros con paciencia y tacto.',
    noteLocale: 'es',
  },
  {
    code: 'demo-f5',
    imageUrl: '/demo/hand-03.webp',
    country: 'TW',
    gender: 'F',
    ageBand: '20s',
    handType: 'study_other',
    registeredYm: '2026.12',
    note: '與書本和課業為伍的一雙手，安靜、專注，帶著慢慢累積的從容。',
    noteLocale: 'zh-TW',
  },
  {
    code: 'demo-f6',
    imageUrl: '/demo/hand-06.webp',
    country: 'US',
    gender: 'F',
    ageBand: '50s+',
    handType: 'home_family',
    registeredYm: '2026.09',
    note: 'Warm hands made for detail, patience, and morning rituals — steady through every season.',
    noteLocale: 'en',
  },
  // ---- Male ----
  {
    code: 'demo-m1',
    imageUrl: '/demo/hand-02.webp',
    country: 'KR',
    gender: 'M',
    ageBand: '30s',
    handType: 'tools_field',
    registeredYm: '2026.12',
    note: '공구와 현장을 오가며 다져진 손. 말보다 먼저 믿음이 가는 단단함이 있어요.',
    noteLocale: 'ko',
  },
  {
    code: 'demo-m2',
    imageUrl: '/demo/hand-05.webp',
    country: 'JP',
    gender: 'M',
    ageBand: '40s',
    handType: 'service_drive',
    registeredYm: '2026.12',
    note: '毎日ハンドルを握る、力強くも穏やかな手。長く続けた誠実さが伝わります。',
    noteLocale: 'ja',
  },
  {
    code: 'demo-m3',
    imageUrl: '/demo/hand-01.webp',
    country: 'US',
    gender: 'M',
    ageBand: '20s',
    handType: 'sports_fitness',
    registeredYm: '2026.11',
    note: 'Hands shaped by early training and the gym floor — disciplined, light on their feet, quietly strong.',
    noteLocale: 'en',
  },
  {
    code: 'demo-m4',
    imageUrl: '/demo/hand-06.webp',
    country: 'ES',
    gender: 'M',
    ageBand: '30s',
    handType: 'music_art',
    registeredYm: '2026.10',
    note: 'Manos de músico: dedos largos y calma en el gesto, como si tocaran la paciencia.',
    noteLocale: 'es',
  },
  {
    code: 'demo-m5',
    imageUrl: '/demo/hand-03.webp',
    country: 'TW',
    gender: 'M',
    ageBand: '30s',
    handType: 'keyboard_office',
    registeredYm: '2026.12',
    note: '在鍵盤與書桌前理出條理的雙手，沉穩、細心，讓人覺得可靠。',
    noteLocale: 'zh-TW',
  },
  {
    code: 'demo-m6',
    imageUrl: '/demo/hand-04.webp',
    country: 'GB',
    gender: 'M',
    ageBand: '30s',
    handType: 'draw_design',
    registeredYm: '2026.09',
    note: 'A hand of steady lines — patient with detail, easy to trust at a glance.',
    noteLocale: 'en',
  },
];

/**
 * Short Korean one-line impressions for the demo seed (used when the visitor's locale is `ko`).
 * Plain, short sentences — every demo hand has one so the ② reveal summary never falls back
 * to a long foreign-language note in Korean.
 */
export const DEMO_KO_NOTES: Record<string, string> = {
  'demo-f1': '차분하고 단정한 느낌이라 오래 두고 보기 편한 손이에요.',
  'demo-f2': '손끝이 야무져서 매일 요리를 척척 해낼 것 같은 손이에요.',
  'demo-f3': '선이 곱고 정돈돼서 무언가를 꾸준히 그려 온 손이에요.',
  'demo-f4': '포근하고 다정해서 누군가를 돌보는 손이 떠오르는 손이에요.',
  'demo-f5': '차분히 무언가를 적어 내려가는, 성실한 느낌의 손이에요.',
  'demo-f6': '오랜 세월의 여유가 묻어나 마음이 편해지는 손이에요.',
  'demo-m1': '단단하고 거친 손이라 말보다 먼저 믿음이 가는 손이에요.',
  'demo-m2': '꾸준히 일해 온 듯 힘 있고 넉넉한 손이에요.',
  'demo-m3': '탄력 있고 힘 있는 손이라 함께 뛰고 싶어지는 손이에요.',
  'demo-m4': '손끝이 길고 섬세해서 무언가를 만들어 낼 것 같은 손이에요.',
  'demo-m5': '곱고 정돈된 느낌이라 일 처리가 꼼꼼할 것 같은 손이에요.',
  'demo-m6': '절제된 선이라 오래 봐도 부담 없는 손이에요.',
};

/** The one-line impression to display for a hand in the visitor's locale (demo hands get a Korean line in `ko`). */
export function displayNote(hand: Pick<Hand, 'code' | 'note' | 'isDemo'>, locale: Locale): string {
  if (hand.isDemo && locale === 'ko') return DEMO_KO_NOTES[hand.code] ?? hand.note;
  return hand.note;
}

/** tiny deterministic PRNG (mulberry32) so the demo votes are identical on every load */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildDemoHands(): Hand[] {
  return DEMO_HANDS.map((h) => ({
    ...h,
    aiReport: null,
    isDemo: true,
    status: 'active' as const,
    reportCount: 0,
    boostUntil: null,
    guaranteedBoostRemaining: 0,
    verifyProvider: 'demo-seed',
    deleteTokenHash: NO_TOKEN,
    createdAt: T,
  }));
}

export function buildDemoVotes(hands: Hand[]): Vote[] {
  const rnd = mulberry32(20261230);
  const votes: Vote[] = [];
  const countries = ['KR', 'JP', 'US', 'ES', 'TW', 'GB'];
  // hidden "skill" per hand so win rates differ a little (0.42 .. 0.68)
  const skill = new Map<string, number>();
  hands.forEach((h, i) => skill.set(h.code, 0.42 + ((i * 7) % 10) * 0.03));

  const groups: ('F' | 'M')[] = ['F', 'M'];
  let n = 0;
  for (const g of groups) {
    const group = hands.filter((h) => h.gender === g);
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        const a = group[i];
        const b = group[j];
        const count = 3 + Math.floor(rnd() * 4); // 3..6 votes for this pairing
        for (let k = 0; k < count; k += 1) {
          const sa = skill.get(a.code) ?? 0.5;
          const sb = skill.get(b.code) ?? 0.5;
          const pA = sa / (sa + sb);
          const chosen = rnd() < pA ? a.code : b.code;
          // opposite gender voters dominate for female hands; for male hands female voters dominate
          const r = rnd();
          let voterGender: 'F' | 'M' | null;
          if (r < 0.58) voterGender = g === 'F' ? 'M' : 'F';
          else if (r < 0.94) voterGender = g;
          else voterGender = null;
          n += 1;
          const dayOffset = Math.floor(rnd() * 20) + 1; // 1..20 days ago
          const createdAt = new Date(Date.UTC(2026, 11, 30) - dayOffset * 86400000 - Math.floor(rnd() * 3600000)).toISOString();
          votes.push({
            id: `seed-vote-${n}`,
            handA: a.code,
            handB: b.code,
            chosen,
            voterId: `seed-voter-${n % 17}`,
            voterGender,
            voterCountry: countries[Math.floor(rnd() * countries.length)],
            isDemo: true,
            createdAt,
          });
        }
      }
    }
  }
  return votes;
}
