/**
 * Warm-gallery business logic: voting → unlock → live-camera verification → archive card → reports/delete.
 * All state lives behind the GalleryStore / ImageStorage / VisionProvider adapters.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { GALLERY, MIN_REAL_HANDS_PER_GENDER } from './config';
import { getStore, storeMode } from './db';
import { getStorage, ImageTooLargeError, parseImageDataUrl } from './storage';
import { getVision, rejectionReasons, visionMode, type RejectReason, type VerifyInput } from './vision';
import { computeArchiveStats, revealFromHand } from './stats';
import { handLeagueLines, handTrend, seasonOf, selectBestTitle, selectChips, type HandLeagueLine, type HandTrend, type Season } from './leagues';
import { buildParticipationCapsule, type ParticipationCapsule } from './participation';
import { isAgeBand, isGender, isHandType, type AgeBand, type Archive, type Gender, type Hand, type HandType, type Locale, type Pair, type PendingVerification, type Progress, type PublicHand, type Session, type Vote, type VoteResult } from './types';
import { addMinutesIso, makeCode, nowIso, randomId, randomToken, startOfTodayKstIso, todayYm } from './util';

export class ServiceError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(code: string, status = 400) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function toPublic(h: Hand): PublicHand {
  return { code: h.code, imageUrl: h.imageUrl, isDemo: h.isDemo };
}

function weightedPick(pool: Hand[], _nowMs: number): Hand {
  // plain uniform pick; boosted hands are guaranteed exposure in getPair below
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * The opponent candidates for `first`: every other real hand in the same gender pool.
 * (Demo/seed hands are never placed in a pool — see `pickPair`.)
 */
function opponentPool(pool: Hand[], first: Hand): Hand[] {
  return pool.filter((h) => h.code !== first.code);
}

export async function ensureSession(voterId: string): Promise<Session> {
  const store = getStore();
  const existing = await store.getSession(voterId);
  if (existing) return { ...existing, ref: existing.ref ?? null };
  const created: Session = { voterId, ownHandCode: null, ref: null, createdAt: nowIso() };
  await store.upsertSession(created);
  return created;
}

/** Remember that this session arrived through a shared link (`?ref=<code>`). Keeps the first source. */
export async function markSessionRef(voterId: string, ref: string | null | undefined): Promise<boolean> {
  if (!ref) return false;
  const clean = ref.trim().toLowerCase().slice(0, 40);
  if (!/^[a-z0-9_-]{2,40}$/.test(clean)) return false;
  const store = getStore();
  const session = await ensureSession(voterId);
  if (session.ref) return true;
  await store.upsertSession({ ...session, ref: clean });
  return true;
}

export async function getProgress(voterId: string | null): Promise<Progress> {
  if (!voterId) return buildProgress([], null, null);
  const store = getStore();
  // independent reads run together — one round trip to the DB instead of two
  const [votes, session] = await Promise.all([store.listVotes({ voterId }), store.getSession(voterId)]);
  const own = session?.ownHandCode ? await store.getHand(session.ownHandCode) : null;
  return buildProgress(votes, session, own);
}

/** Pure progress derivation from already-loaded rows (shared by getProgress and castVote). */
function buildProgress(votes: Vote[], session: Session | null, own: Hand | null): Progress {
  const defaultThreshold = GALLERY.unlockThreshold;
  const since = startOfTodayKstIso();
  const dailyVotes = votes.filter((v) => v.createdAt >= since).length;
  const referred = Boolean(session?.ref);
  // Share-link visitors only need 1 vote to unlock upload.
  const threshold = referred ? GALLERY.referralUnlockThreshold : defaultThreshold;
  let ownHandCode: string | null = null;
  let boostUntil: string | null = null;
  let guaranteedBoostRemaining = 0;
  if (own && own.status === 'active') {
    ownHandCode = own.code;
    boostUntil = own.boostUntil;
    guaranteedBoostRemaining = own.guaranteedBoostRemaining ?? 0;
  }
  return {
    votedCount: votes.length,
    dailyVotes,
    unlockThreshold: threshold,
    unlocked: threshold <= 0 || votes.length >= threshold,
    referred,
    ownHandCode,
    boostUntil,
    boostDailyVotes: GALLERY.boostDailyVotes,
    guaranteedBoostRemaining,
  };
}

export type PlayGate = {
  /** true once at least one gender has MIN_REAL_HANDS_PER_GENDER active real hands */
  open: boolean;
  /** required real hands per gender */
  min: number;
  /** highest per-gender count toward the gate (0..min) — drives `현재 {n}/10` */
  count: number;
  counts: { F: number; M: number };
};

/**
 * Real-hand gate for `/play`: per-gender counts of active REAL hands (`isDemo === false`).
 * Demo/seed rows are never counted, so a `DEMO_SEED=true` database still has a 0/10 gate.
 */
export function computePlayGate(hands: Hand[]): PlayGate {
  const counts = { F: 0, M: 0 };
  for (const h of hands) {
    if (h.isDemo || h.status !== 'active') continue;
    if (h.gender === 'F' || h.gender === 'M') counts[h.gender] += 1;
  }
  const open = counts.F >= MIN_REAL_HANDS_PER_GENDER || counts.M >= MIN_REAL_HANDS_PER_GENDER;
  const count = Math.min(MIN_REAL_HANDS_PER_GENDER, Math.max(counts.F, counts.M));
  return { open, min: MIN_REAL_HANDS_PER_GENDER, count, counts };
}

/**
 * Pick a pair from already-loaded active hands. Real hands only, and only genders that passed
 * the gate (`>= MIN_REAL_HANDS_PER_GENDER`) are eligible — so each eligible pool has >= 10 hands.
 * Hands holding a guaranteed boost (`guaranteedBoostRemaining > 0`) are placed first, and one
 * exposure is consumed from their balance the moment the duel is shown.
 */
async function pickPair(
  store: ReturnType<typeof getStore>,
  session: Session | null,
  activeHands: Hand[],
  exclude: string[],
): Promise<Pair | null> {
  const gate = computePlayGate(activeHands);
  if (!gate.open) return null;
  const own = session?.ownHandCode ?? null;
  const active = activeHands.filter((h) => h.status === 'active' && !h.isDemo && h.code !== own);
  const now = Date.now();

  const tryPick = (ex: Set<string>): { pair: Pair; hands: [Hand, Hand] } | null => {
    const pools = (['F', 'M'] as const)
      .filter((g) => gate.counts[g] >= MIN_REAL_HANDS_PER_GENDER)
      .map((g) => active.filter((h) => h.gender === g && !ex.has(h.code)))
      .filter((p) => p.length >= 2);
    if (pools.length === 0) return null;
    // A gender pool holding a guaranteed-boost hand wins the duel slot so that hand is
    // actually shown (priority placement) before any ordinary pool is chosen.
    const guaranteedPools = pools.filter((p) => p.some((h) => (h.guaranteedBoostRemaining ?? 0) > 0));
    const candidates = guaranteedPools.length > 0 ? guaranteedPools : pools;
    const pool = candidates[Math.floor(Math.random() * candidates.length)];
    const guaranteed = pool
      .filter((h) => (h.guaranteedBoostRemaining ?? 0) > 0)
      .sort((a, b) => (b.guaranteedBoostRemaining ?? 0) - (a.guaranteedBoostRemaining ?? 0) || a.code.localeCompare(b.code));
    let first: Hand;
    let second: Hand;
    if (guaranteed.length >= 2) {
      first = guaranteed[0];
      second = guaranteed[1];
    } else if (guaranteed.length === 1) {
      first = guaranteed[0];
      second = weightedPick(opponentPool(pool, first), now);
    } else {
      first = weightedPick(pool, now);
      second = weightedPick(opponentPool(pool, first), now);
    }
    return { pair: { a: toPublic(first), b: toPublic(second) }, hands: [first, second] };
  };

  let picked = tryPick(new Set(exclude));
  if (!picked) picked = tryPick(new Set()); // exclusions drained the pool → start a fresh cycle
  if (!picked) return null;

  for (const h of picked.hands) {
    const remaining = h.guaranteedBoostRemaining ?? 0;
    if (remaining > 0) {
      // eslint-disable-next-line no-await-in-loop
      await store.updateHand(h.code, { guaranteedBoostRemaining: remaining - 1 });
    }
  }
  return picked.pair;
}

/**
 * `/play` data in one read: the next same-gender blind pair (never the voter's own hand, never a
 * demo hand) plus the real-hand gate state. When the gate is closed `pair` is null.
 */
export async function getPlayState(
  voterId: string | null,
  exclude: string[] = [],
): Promise<{ pair: Pair | null; gate: PlayGate }> {
  const store = getStore();
  // the session lookup and the active-hand list are independent → fetch together
  const [session, activeHands] = await Promise.all([
    voterId ? store.getSession(voterId) : Promise.resolve(null),
    store.listHands({ status: 'active' }),
  ]);
  const gate = computePlayGate(activeHands);
  const pair = await pickPair(store, session, activeHands, exclude);
  return { pair, gate };
}

/** Next blind pair only (GET /api/pair). `null` when no gender has passed the real-hand gate. */
export async function getPair(voterId: string | null, exclude: string[] = []): Promise<Pair | null> {
  return (await getPlayState(voterId, exclude)).pair;
}

export async function castVote(input: {
  voterId: string | null;
  handA: string;
  handB: string;
  chosen: 'A' | 'B';
  voterGender: Gender | null;
  voterCountry?: string | null;
  /** visitor locale — localises demo seed notes (Korean one-liners for `ko`) */
  locale?: Locale;
}): Promise<VoteResult> {
  const store = getStore();
  if (input.handA === input.handB) throw new ServiceError('pair_invalid', 400);
  // the two hand lookups are independent — one round trip
  const [a, b] = await Promise.all([store.getHand(input.handA), store.getHand(input.handB)]);
  if (!a || !b || a.status !== 'active' || b.status !== 'active') throw new ServiceError('pair_unavailable', 409);
  // Demo/seed hands are disconnected from every public surface — never accept a vote on them.
  if (a.isDemo || b.isDemo) throw new ServiceError('pair_unavailable', 409);
  if (a.gender !== b.gender) throw new ServiceError('pair_invalid', 400);

  const chosenCode = input.chosen === 'A' ? a.code : b.code;
  const vote: Vote = {
    id: randomId(),
    handA: a.code,
    handB: b.code,
    chosen: chosenCode,
    voterId: input.voterId,
    voterGender: input.voterGender,
    voterCountry: input.voterCountry ?? null,
    isDemo: false,
    createdAt: nowIso(),
  };

  // One parallel round trip: persist the vote while reading everything the reveal + progress need.
  // Those reads may or may not observe the new row yet, so it is merged in locally (deduped by id).
  const [inserted, handVotesRaw, voterVotesRaw, session] = await Promise.all([
    store.insertVote(vote),
    store.listVotesForHands([a.code, b.code]),
    input.voterId ? store.listVotes({ voterId: input.voterId }) : Promise.resolve([] as Vote[]),
    input.voterId ? store.getSession(input.voterId) : Promise.resolve(null),
  ]);
  const saved: Vote = inserted ?? vote;
  const handVotes = handVotesRaw.some((v) => v.id === saved.id) ? handVotesRaw : [...handVotesRaw, saved];
  const voterVotes = voterVotesRaw.some((v) => v.id === saved.id) ? voterVotesRaw : [...voterVotesRaw, saved];

  // The visitor's first write also opens their anonymous session (unchanged behaviour).
  let activeSession: Session | null = session;
  if (input.voterId && !activeSession) {
    activeSession = { voterId: input.voterId, ownHandCode: null, ref: null, createdAt: nowIso() };
    await store.upsertSession(activeSession);
  }

  let own: Hand | null = activeSession?.ownHandCode ? await store.getHand(activeSession.ownHandCode) : null;

  // Daily guaranteed-match reward: the vote that reaches BOOST_DAILY_VOTES today adds
  // +BOOST_GUARANTEE_MATCHES (10) priority exposures to the voter's own hand (once per day).
  let boostActivated = false;
  if (input.voterId && GALLERY.boostGuaranteeMatches > 0 && activeSession?.ownHandCode && own && own.status === 'active') {
    const since = startOfTodayKstIso();
    const todayCount = voterVotes.filter((v) => v.createdAt >= since).length;
    if (GALLERY.boostDailyVotes > 0 && todayCount === GALLERY.boostDailyVotes) {
      const next = (own.guaranteedBoostRemaining ?? 0) + GALLERY.boostGuaranteeMatches;
      const updated = await store.updateHand(own.code, { guaranteedBoostRemaining: next });
      own = updated ?? { ...own, guaranteedBoostRemaining: next };
      boostActivated = true;
    }
  }

  const progress = buildProgress(voterVotes, activeSession, own);
  return { a: revealFromHand(a, handVotes, input.locale), b: revealFromHand(b, handVotes, input.locale), progress, boostActivated };
}

export async function reportHand(input: {
  reporterId: string;
  handCode: string;
  reason?: string | null;
  reporterIpHash?: string | null;
}): Promise<{ reportCount: number; hidden: boolean; deduped: boolean }> {
  const store = getStore();
  const hand = await store.getHand(input.handCode);
  if (!hand) throw new ServiceError('not_found', 404);

  const before = await store.listReports(hand.code);
  const ipHash = input.reporterIpHash ?? null;
  // Same visitor OR same IP hash → one report per hand.
  const dup = before.some((r) => r.reporterId === input.reporterId || (ipHash !== null && r.reporterIpHash === ipHash));
  if (!dup) {
    await store.insertReport({
      id: randomId(),
      handCode: hand.code,
      reporterId: input.reporterId,
      reporterIpHash: ipHash,
      reason: (input.reason ?? '').slice(0, 200) || null,
      createdAt: nowIso(),
    });
  }
  const reports = await store.listReports(hand.code);
  const distinct = new Set(reports.map((r) => r.reporterId)).size;
  const hidden = distinct >= GALLERY.reportsToHide;
  await store.updateHand(hand.code, {
    reportCount: distinct,
    ...(hidden ? { status: 'hidden' as const } : {}),
  });
  return { reportCount: distinct, hidden, deduped: dup };
}

export type VerifyResponse =
  | { pass: true; verifyId: string; checks: PendingVerification['checks']; note: string; provider: string }
  | { pass: false; checks: PendingVerification['checks']; reasons: RejectReason[]; provider: string };

/** /api/hands/verify — bundled Vision AI call: 3 checks + warm one-liner (kept pending until POST /api/hands). */
export async function verifyHand(input: {
  imageDataUrl: string;
  country: string;
  ageBand: string;
  gender: string;
  handType: string;
  locale: string;
  adultConfirmed?: boolean;
  mockScenario?: string | null;
}): Promise<VerifyResponse> {
  if (input.adultConfirmed !== true) throw new ServiceError('adult_required', 400);
  if (typeof input.imageDataUrl !== 'string' || !input.imageDataUrl.startsWith('data:image/')) {
    throw new ServiceError('image_required', 400);
  }
  if (input.imageDataUrl.length > GALLERY.maxImageDataUrlChars) throw new ServiceError('image_too_large', 413);
  let imageBytes: number;
  try {
    imageBytes = parseImageDataUrl(input.imageDataUrl).buffer.length;
  } catch (e) {
    if (e instanceof ImageTooLargeError) throw new ServiceError('image_too_large', 413);
    throw new ServiceError('image_invalid', 400);
  }
  if (imageBytes > GALLERY.maxImageBytes) throw new ServiceError('image_too_large', 413);
  if (!isAgeBand(input.ageBand) || !isGender(input.gender) || !isHandType(input.handType)) {
    throw new ServiceError('invalid_fields', 400);
  }
  if (typeof input.country !== 'string' || !/^[A-Za-z]{2}$/.test(input.country)) {
    throw new ServiceError('invalid_country', 400);
  }
  const locale = (['en', 'ko', 'ja', 'es', 'zh-TW'] as Locale[]).includes(input.locale as Locale)
    ? (input.locale as Locale)
    : 'en';

  const vision = getVision();
  const scenario =
    vision.name === 'mock' && (input.mockScenario === 'not_hand_back' || input.mockScenario === 'unsafe' || input.mockScenario === 'spoof')
      ? input.mockScenario
      : null;

  const out = await vision.verifyAndWrite({
    imageDataUrl: input.imageDataUrl,
    country: input.country.toUpperCase(),
    ageBand: input.ageBand as AgeBand,
    gender: input.gender as Gender,
    handType: input.handType as HandType,
    locale,
    mockScenario: scenario,
  } satisfies VerifyInput);

  if (!out.pass) {
    return { pass: false, checks: out.checks, reasons: rejectionReasons(out.checks), provider: out.provider };
  }

  const saved = await getStorage().saveImage(input.imageDataUrl);
  const id = randomId();
  const pending: PendingVerification = {
    id,
    imageKey: saved.key,
    imageUrl: saved.url,
    country: input.country.toUpperCase(),
    ageBand: input.ageBand as AgeBand,
    gender: input.gender as Gender,
    handType: input.handType as HandType,
    note: out.note,
    noteLocale: locale,
    provider: out.provider,
    aiReport: out.report,
    checks: out.checks,
    imageBytes,
    expiresAt: addMinutesIso(nowIso(), GALLERY.pendingTtlMinutes),
  };
  await getStore().savePending(pending);
  return { pass: true, verifyId: id, checks: out.checks, note: out.note, provider: out.provider };
}

/** POST /api/hands — commit a pending verified upload as a public hand. Returns the delete token ONCE. */
export async function commitVerifiedHand(
  voterId: string,
  verifyId: string,
): Promise<{ code: string; deleteToken: string; hand: Hand }> {
  if (!verifyId) throw new ServiceError('verify_required', 400);
  const store = getStore();
  const pending = await store.takePending(verifyId);
  if (!pending) throw new ServiceError('verify_expired', 410);
  // The 500 KB ceiling is enforced again at commit so an oversized pending row can never become public.
  if ((pending.imageBytes ?? 0) > GALLERY.maxImageBytes) throw new ServiceError('image_too_large', 413);

  let code = makeCode(5);
  for (let i = 0; i < 8; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    if (!(await store.getHand(code))) break;
    code = makeCode(5);
  }
  // never collide with the reserved demo prefix
  if (code.startsWith('demo')) code = `h${code}`;

  const deleteToken = randomToken();
  const hand: Hand = {
    code,
    imageUrl: pending.imageUrl,
    country: pending.country,
    gender: pending.gender,
    ageBand: pending.ageBand,
    handType: pending.handType,
    registeredYm: todayYm(),
    note: pending.note,
    noteLocale: pending.noteLocale,
    aiReport: pending.aiReport ?? null,
    isDemo: false,
    status: 'active',
    reportCount: 0,
    boostUntil: null,
    guaranteedBoostRemaining: 0,
    verifyProvider: pending.provider,
    deleteTokenHash: sha256Hex(deleteToken),
    createdAt: nowIso(),
  };
  await store.insertHand(hand);

  const session = await ensureSession(voterId);
  await store.upsertSession({ ...session, ownHandCode: hand.code });
  return { code: hand.code, deleteToken, hand };
}

export async function getArchive(code: string): Promise<Archive | null> {
  const store = getStore();
  const hand = await store.getHand(code);
  // Demo/seed rows are never served (a demo code behaves like an unknown code → 404).
  if (!hand || hand.status !== 'active' || hand.isDemo) return null;
  // League + votes are real hands only: a legacy vote against a demo hand must not count.
  const same = (await store.listHands({ status: 'active', gender: hand.gender })).filter(
    (h) => !h.isDemo && h.status === 'active',
  );
  const realCodes = new Set(same.map((h) => h.code));
  realCodes.add(hand.code);
  const votes = (await store.listVotesForHands(Array.from(realCodes))).filter(
    (v) => realCodes.has(v.handA) && realCodes.has(v.handB),
  );
  const stats = computeArchiveStats(hand, same, votes);
  return { hand, stats };
}

/**
 * B안 — the multi-league crown data for one result card (/h/[code]).
 * 100% real votes only: demo/hidden/deleted hands and their votes never enter a league.
 */
export type HandCrown = {
  hand: Hand;
  season: Season;
  /** auto-selected best title (highest-ranked league of this hand) — null while nothing is ranked */
  best: HandLeagueLine | null;
  /** comparison chips: 전체 · 국가 · 연령×성별 · 누구의 시선 */
  chips: HandLeagueLine[];
  /** real-vote trend line for the result card — null while the hand has under 5 votes */
  trend: HandTrend | null;
};

export async function getHandCrown(code: string): Promise<HandCrown | null> {
  const store = getStore();
  const hand = await store.getHand(code);
  if (!hand || hand.status !== 'active' || hand.isDemo) return null;
  const active = (await store.listHands({ status: 'active' })).filter((h) => !h.isDemo && h.status === 'active');
  const realCodes = new Set(active.map((h) => h.code));
  if (!realCodes.has(hand.code)) realCodes.add(hand.code);
  const votes = (await store.listVotesForHands(Array.from(realCodes))).filter(
    (v) => !v.isDemo && realCodes.has(v.handA) && realCodes.has(v.handB),
  );
  const allHands = active.some((h) => h.code === hand.code) ? active : [...active, hand];
  const lines = handLeagueLines(allHands, votes, code);
  return {
    hand,
    season: seasonOf(new Date()),
    best: selectBestTitle(lines),
    chips: selectChips(lines, hand),
    trend: handTrend(votes, code),
  };
}

/**
 * Full multi-league standings for the ranking board (/rank).
 * Every number is derived from active real hands + their real votes (demo 0%).
 */
export async function getLeagueInputs(): Promise<{ hands: Hand[]; votes: Vote[] }> {
  const store = getStore();
  const hands = (await store.listHands({ status: 'active' })).filter((h) => !h.isDemo && h.status === 'active');
  const codes = new Set(hands.map((h) => h.code));
  const raw = await store.listVotesForHands(Array.from(codes));
  const votes = raw.filter((v) => !v.isDemo && codes.has(v.handA) && codes.has(v.handB));
  return { hands, votes };
}

export async function deleteHand(code: string, token: string): Promise<boolean> {
  if (!token) return false;
  const store = getStore();
  const hand = await store.getHand(code);
  if (!hand || hand.status === 'deleted') return false;
  const a = Buffer.from(sha256Hex(token));
  const b = Buffer.from(hand.deleteTokenHash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  // Real erasure: scrub the row into a content-free tombstone (kept only so /h/[code] can answer 410),
  // delete reports/votes/session links, then remove the original image from storage.
  const imageUrl = hand.imageUrl;
  await store.updateHand(code, {
    status: 'deleted',
    imageUrl: '',
    note: '',
    aiReport: null,
    deleteTokenHash: '',
    reportCount: 0,
    boostUntil: null,
    guaranteedBoostRemaining: 0,
  });
  await store.deleteReports(code);
  await store.deleteVotesForHand(code);
  await store.clearOwnHandReferences(code);
  try {
    await getStorage().deleteImage(imageUrl);
  } catch (e) {
    console.error('[gallery] image delete failed', code, e);
  }
  return true;
}

/** Public state used by the /h/[code] status API (and the 410 middleware). */
export async function getHandPublicState(code: string): Promise<'active' | 'hidden' | 'deleted' | 'missing'> {
  if (!code || !/^[a-z0-9_-]{2,40}$/i.test(code)) return 'missing';
  const hand = await getStore().getHand(code);
  // Demo/seed rows are not part of the public gallery → treated exactly like an unknown code.
  if (!hand || hand.isDemo) return 'missing';
  if (hand.status === 'deleted') return 'deleted';
  if (hand.status === 'hidden') return 'hidden';
  return 'active';
}

export type Participation = {
  /** top 3 active countries by registered active hands */
  top: { country: string; count: number }[];
  totalCountries: number;
  totalHands: number;
};

/**
 * Global participation strip data — real aggregate of active hands only.
 * Returns null unless at least 3 distinct active countries exist (safety guard so a
 * nearly-empty gallery never displays a thin/embarrassing counter).
 */
export async function getGlobalParticipation(): Promise<Participation | null> {
  const hands = (await getStore().listHands({ status: 'active' })).filter((h) => !h.isDemo);
  const by = new Map<string, number>();
  for (const h of hands) {
    const c = (h.country || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(c)) continue;
    by.set(c, (by.get(c) ?? 0) + 1);
  }
  if (by.size < 3) return null;
  const rows = Array.from(by.entries())
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count || a.country.localeCompare(b.country));
  return { top: rows.slice(0, 3), totalCountries: rows.length, totalHands: hands.length };
}

export type HomeSnapshot = {
  /** home 1-line flag capsule (real active hands only) */
  participation: ParticipationCapsule;
  /** real-hand gate state → drives `1:1 비교 · {n}/10` vs `1:1 비교 보기` */
  gate: PlayGate;
};

/**
 * Home `/` server snapshot in one store read: the 1-line flag capsule + the 10-photo gate
 * progress for the secondary `1:1 compare` link. Active REAL hands only.
 */
export async function getHomeSnapshot(): Promise<HomeSnapshot> {
  const activeHands = (await getStore().listHands({ status: 'active' })).filter((h) => !h.isDemo);
  return { participation: buildParticipationCapsule(activeHands), gate: computePlayGate(activeHands) };
}

export function adapterInfo() {
  return { db: storeMode(), vision: visionMode(), demoSeed: GALLERY.demoSeed };
}
