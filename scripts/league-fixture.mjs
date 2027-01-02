#!/usr/bin/env node
/**
 * DearHand — multi-league ranking fixture (LOCAL / DEV ONLY).
 *
 * Writes a mock-store `mock-db.json` with a deterministic, realistic multi-league dataset
 * (hands across 3 countries × 2 genders × 3 age groups, thousands of votes with voter gender
 * and voter country, yesterday-vs-today movement) so the B안 screens can be run and captured
 * locally with zero database:
 *
 *   node scripts/league-fixture.mjs /tmp/dh-league-data
 *   GALLERY_DATA_DIR=/tmp/dh-league-data npm start
 *
 * Production safety: this file is never imported by the app. Production runs against Supabase
 * (`SUPABASE_URL` set) and the league engine only reads active real hands + their real votes
 * (`isDemo === false`), so demo/fixture rows can never produce a production rank.
 *
 * Usage: node scripts/league-fixture.mjs <dataDir> [voterId] [--now=ISO]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HAND_TYPES = [
  'keyboard_office', 'craft_kitchen', 'draw_design', 'music_art', 'care_health',
  'tools_field', 'sports_fitness', 'service_drive', 'home_family', 'study_other',
];

const NOTES = [
  '부드러운 나뭇결 빛과 어우러진 매끄러운 곡선이 돋보입니다.',
  '손끝까지 곧게 뻗은 선이 단정하고 믿음이 가요.',
  '잔잔한 온기와 생활의 흔적이 함께 배어 있어요.',
  '주방과 작업대를 오가며 다져진 손이에요. 차분하고 야무져요.',
  '키보드 위를 오랜 시간 달려온 손, 깔끔한 인상이에요.',
  '햇살 아래에서 일한 손의 결이 선명하게 남아 있어요.',
  '부드러우면서도 또렷한 관절선이 조화를 이뤄요.',
  '하루 대부분을 도구와 함께한 손, 묵직한 신뢰가 느껴져요.',
];

// age group × gender × country counts (total 184 hands)
//   US 20s = 3 + 3 = 6 → locked league demo (`미국 20대 · 4장 더 모이면 오픈`)
const MATRIX = [
  ['20s', 'F', 10, 8, 3],
  ['20s', 'M', 12, 10, 3],
  ['30s', 'F', 14, 8, 6], // 28 hands — the crown cohort
  ['30s', 'M', 19, 12, 8],
  ['40s', 'F', 12, 9, 10],
  ['40s', 'M', 12, 10, 18],
];

// ---- tunable simulation constants -----------------------------------------
const KNOBS = {
  votes: 3300,
  targetWeight: 0.6515,
  rivalWeight: 1.42,
  cohortWeakLo: 0.36,
  cohortWeakHi: 0.6,
  krLo: 0.5,
  krHi: 0.86,
  jpLo: 0.74,
  jpHi: 1.18,
  usLo: 0.8,
  usHi: 1.22,
  todayShare: 0.16,
  // JP-audience batch for the 26 non-crown 30s-F peers (10 votes each: 7 before today, 3 today)
  jpPeerWins: [5, 6, 4, 5, 6, 4, 5, 3, 4, 3, 3, 4, 3, 3, 4, 3, 3, 4, 3, 3, 4, 3, 3, 4, 3, 3],
  jpPeerHistoryWins: [4, 4, 4, 4, 4, 4, 4, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  // crown hand: 5 JP votes before today (2 wins → prev rank 8) + 7 JP wins today → 9/12 = 75%
  jpTargetHistoryWins: 2,
  jpTargetHistoryVotes: 5,
  jpTargetTodayVotes: 7,
};

function mulberry32(a) {
  return function next() {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KST_MS = 9 * 60 * 60 * 1000;

function startOfTodayKst(now) {
  const kst = new Date(now.getTime() + KST_MS);
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - KST_MS);
}

function pad3(n) {
  return String(n).padStart(3, '0');
}

export function buildFixture(opts = {}) {
  const voterId = opts.voterId ?? 'fixture-voter-0001';
  const now = opts.now ? new Date(opts.now) : new Date();
  const K = { ...KNOBS, ...(opts.knobs ?? {}) };
  const rnd = mulberry32(opts.seed ?? 20270102);
  const dayStart = startOfTodayKst(now);
  const dayMs = 24 * 60 * 60 * 1000;

  // ---- hands ----
  // 4 distinct photos per gender so blind-duel pairs rarely look alike:
  //   F: wood + linen (01-03) / coat + watch (hand-hero) · M: coffee (04-06) / desk (hand-user)
  const FEMALE_IMAGES = ['/demo/hand-01.webp', '/demo/hand-02.webp', '/demo/hand-03.webp', '/images/hand-hero.webp'];
  const MALE_IMAGES = ['/demo/hand-04.webp', '/demo/hand-05.webp', '/demo/hand-06.webp', '/images/hand-user.webp'];
  const hands = [];
  const countryCodes = ['KR', 'JP', 'US'];
  let idx = 0;
  let femaleImg = 0;
  let maleImg = 0;
  for (const [ageBand, gender, kr, jp, us] of MATRIX) {
    const counts = { KR: kr, JP: jp, US: us };
    for (const country of countryCodes) {
      for (let k = 0; k < counts[country]; k += 1) {
        let imageUrl;
        if (gender === 'F') {
          imageUrl = FEMALE_IMAGES[femaleImg % FEMALE_IMAGES.length];
          femaleImg += 1;
        } else {
          imageUrl = MALE_IMAGES[maleImg % MALE_IMAGES.length];
          maleImg += 1;
        }
        hands.push({
          code: `fx${pad3(idx + 1)}`,
          imageUrl,
          country,
          gender,
          ageBand,
          handType: HAND_TYPES[idx % HAND_TYPES.length],
          registeredYm: '2027.01',
          note: NOTES[idx % NOTES.length],
          noteLocale: 'ko',
          aiReport: null,
          isDemo: false,
          status: 'active',
          reportCount: 0,
          boostUntil: null,
          guaranteedBoostRemaining: 0,
          verifyProvider: 'mock',
          deleteTokenHash: 'fixture',
          createdAt: new Date(now.getTime() - (idx % 20) * dayMs).toISOString(),
        });
        idx += 1;
      }
    }
  }

  const cohort30F = hands.filter((h) => h.gender === 'F' && h.ageBand === '30s');
  const target = cohort30F.find((h) => h.country === 'KR');
  const rival = cohort30F.filter((h) => h.code !== target.code && h.country === 'KR')[0];

  // ---- latent strength (Bradley–Terry weight) ----
  const weight = new Map();
  const peers30F = cohort30F.filter((h) => h.code !== target.code && h.code !== rival.code);
  for (const h of hands) {
    if (h.code === target.code) weight.set(h.code, K.targetWeight);
    else if (h.code === rival.code) weight.set(h.code, K.rivalWeight);
    else if (h.gender === 'F' && h.ageBand === '30s') {
      weight.set(h.code, K.cohortWeakLo + rnd() * (K.cohortWeakHi - K.cohortWeakLo));
    } else {
      const [lo, hi] = h.country === 'KR' ? [K.krLo, K.krHi] : h.country === 'JP' ? [K.jpLo, K.jpHi] : [K.usLo, K.usHi];
      weight.set(h.code, lo + rnd() * (hi - lo));
    }
  }

  const votes = [];
  let voteSeq = 0;
  const pushVote = (a, b, chosen, voter) => {
    voteSeq += 1;
    votes.push({
      id: `fxv${String(voteSeq).padStart(5, '0')}`,
      handA: a.code,
      handB: b.code,
      chosen: chosen.code,
      voterId: voter.voterId,
      voterGender: voter.voterGender,
      voterCountry: voter.voterCountry,
      isDemo: false,
      createdAt: voter.createdAt,
    });
  };

  const randTime = (today) => {
    if (today) {
      const span = Math.max(60 * 1000, now.getTime() - dayStart.getTime() - 10 * 60 * 1000);
      return new Date(dayStart.getTime() + 60 * 1000 + rnd() * span).toISOString();
    }
    return new Date(dayStart.getTime() - 30 * 60 * 1000 - rnd() * 7 * dayMs).toISOString();
  };

  const voterPool = () => {
    const r = rnd();
    if (r < 0.3) return 'KR';
    if (r < 0.62) return 'JP';
    if (r < 0.9) return 'US';
    const other = ['ES', 'TW', 'GB', 'CA'];
    return other[Math.floor(rnd() * other.length)];
  };

  // ---- random duels across every gender pool ----
  const byGender = { F: hands.filter((h) => h.gender === 'F'), M: hands.filter((h) => h.gender === 'M') };
  const is30F = (h) => h.gender === 'F' && h.ageBand === '30s';
  for (let i = 0; i < K.votes; i += 1) {
    const gender = rnd() < 0.5 ? 'F' : 'M';
    const pool = byGender[gender];
    const ai = Math.floor(rnd() * pool.length);
    let bi = Math.floor(rnd() * pool.length);
    if (bi === ai) bi = (bi + 1) % pool.length;
    const a = pool[ai];
    const b = pool[bi];
    const wa = weight.get(a.code);
    const wb = weight.get(b.code);
    const chosen = rnd() < wa / (wa + wb) ? a : b;
    const involvesTarget = a.code === target.code || b.code === target.code;
    const involves30F = is30F(a) || is30F(b);
    const voterGender = involvesTarget ? 'F' : rnd() < 0.5 ? 'F' : 'M';
    let voterCountry;
    if (involvesTarget) voterCountry = 'US'; // keeps KR pick collecting & US pick mid-table for the crown hand
    else if (involves30F) voterCountry = ['KR', 'US', 'ES', 'TW', 'GB'][Math.floor(rnd() * 5)]; // JP votes are issued separately below
    else voterCountry = voterPool();
    pushVote(a, b, chosen, {
      voterId: `v${Math.floor(rnd() * 900 + 100)}-${Math.floor(rnd() * 9000 + 1000)}`,
      voterGender,
      voterCountry,
      createdAt: randTime(rnd() < K.todayShare),
    });
  }

  // ---- controlled JP-audience duels for the 30s-F cohort (JP pick league) ----
  // Each 30s-F hand meets a female hand from another age cohort, so these votes only shape the
  // 30s-F JP-pick tally of the owner (and never cross-contaminate another 30s-F tally).
  const otherF = hands.filter((h) => h.gender === 'F' && h.ageBand !== '30s');
  const jpVote = (owner, opp, ownerWins, today) =>
    pushVote(owner, opp, ownerWins ? owner : opp, {
      voterId: `jp${Math.floor(rnd() * 900 + 100)}-${Math.floor(rnd() * 9000 + 1000)}`,
      voterGender: 'F',
      voterCountry: 'JP',
      createdAt: randTime(today),
    });

  peers30F.forEach((h, i) => {
    const total = 10;
    const wins = K.jpPeerWins[i % K.jpPeerWins.length];
    const histWins = Math.min(wins, K.jpPeerHistoryWins[i % K.jpPeerHistoryWins.length]);
    const histCount = 7;
    const todayCount = total - histCount;
    const todayWins = Math.min(todayCount, wins - histWins);

    // history votes (7): histWins wins first, then losses, shuffled deterministically
    const hist = [];
    for (let k = 0; k < histCount; k += 1) hist.push(k < histWins);
    for (let k = hist.length - 1; k > 0; k -= 1) {
      const j = Math.floor(rnd() * (k + 1));
      [hist[k], hist[j]] = [hist[j], hist[k]];
    }
    const today = [];
    for (let k = 0; k < todayCount; k += 1) today.push(k < todayWins);
    for (const s of [...hist.map((w) => ({ w, today: false })), ...today.map((w) => ({ w, today: true }))]) {
      const opp = otherF[Math.floor(rnd() * otherF.length)];
      jpVote(h, opp, s.w, s.today);
    }
  });

  // ---- the crown hand's JP votes: 5 before today (2 wins) + 7 wins today ----
  {
    const targetVotes = [
      ...Array.from({ length: K.jpTargetHistoryVotes }, (_, k) => ({ w: k < K.jpTargetHistoryWins, today: false })),
      ...Array.from({ length: K.jpTargetTodayVotes }, () => ({ w: true, today: true })),
    ];
    for (const s of targetVotes) {
      const opp = otherF[Math.floor(rnd() * otherF.length)];
      jpVote(target, opp, s.w, s.today);
    }
  }

  // ---- verify visitor's session: own hand = crown hand, 1 vote already cast today (오늘 1/3) ----
  const sessionVotePair = [peers30F[0], peers30F[1]];
  pushVote(sessionVotePair[0], sessionVotePair[1], sessionVotePair[0], {
    voterId,
    voterGender: 'F',
    voterCountry: 'KR',
    createdAt: randTime(true),
  });

  const sessions = [
    { voterId, ownHandCode: target.code, ref: null, createdAt: new Date(now.getTime() - dayMs).toISOString() },
  ];

  const db = { version: 1, hands, votes, reports: [], sessions, pending: [] };
  return { db, targetCode: target.code, rivalCode: rival.code };
}

// ---- CLI ----
const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const dataDir = path.resolve(args[0] ?? '.data-league');
  const voterId = args[1] ?? 'fixture-voter-0001';
  const nowArg = process.argv.find((a) => a.startsWith('--now='));
  const now = nowArg ? nowArg.slice('--now='.length) : undefined;
  const { db, targetCode } = buildFixture({ voterId, now });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'mock-db.json'), JSON.stringify(db));
  console.log(
    `[league-fixture] ${path.join(dataDir, 'mock-db.json')} — ${db.hands.length} hands · ${db.votes.length} votes · target=${targetCode} · voter=${voterId}`,
  );
}
