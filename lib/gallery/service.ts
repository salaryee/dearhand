/**
 * Warm-gallery business logic: voting → unlock → live-camera verification → archive card → reports/delete.
 * All state lives behind the GalleryStore / ImageStorage / VisionProvider adapters.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { GALLERY } from './config';
import { getStore, storeMode } from './db';
import { getStorage } from './storage';
import { getVision, rejectionReasons, visionMode, type RejectReason, type VerifyInput } from './vision';
import { computeArchiveStats, revealFromHand } from './stats';
import { isAgeBand, isGender, isHandType, type AgeBand, type Archive, type Gender, type Hand, type HandType, type Locale, type Pair, type PendingVerification, type Progress, type PublicHand, type Session, type VoteResult } from './types';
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

function weightedPick(pool: Hand[], nowMs: number): Hand {
  const weights = pool.map((h) => (h.boostUntil && new Date(h.boostUntil).getTime() > nowMs ? 2 : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i += 1) {
    r -= weights[i];
    if (r < 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export async function ensureSession(voterId: string): Promise<Session> {
  const store = getStore();
  const existing = await store.getSession(voterId);
  if (existing) return existing;
  const created: Session = { voterId, ownHandCode: null, createdAt: nowIso() };
  await store.upsertSession(created);
  return created;
}

export async function getProgress(voterId: string | null): Promise<Progress> {
  const threshold = GALLERY.unlockThreshold;
  const empty: Progress = {
    votedCount: 0,
    dailyVotes: 0,
    unlockThreshold: threshold,
    unlocked: threshold <= 0,
    ownHandCode: null,
    boostUntil: null,
    boostDailyVotes: GALLERY.boostDailyVotes,
  };
  if (!voterId) return empty;

  const store = getStore();
  const votes = await store.listVotes({ voterId });
  const since = startOfTodayKstIso();
  const dailyVotes = votes.filter((v) => v.createdAt >= since).length;
  const session = await store.getSession(voterId);
  let ownHandCode: string | null = null;
  let boostUntil: string | null = null;
  if (session?.ownHandCode) {
    const own = await store.getHand(session.ownHandCode);
    if (own && own.status === 'active') {
      ownHandCode = own.code;
      boostUntil = own.boostUntil;
    }
  }
  return {
    votedCount: votes.length,
    dailyVotes,
    unlockThreshold: threshold,
    unlocked: votes.length >= threshold,
    ownHandCode,
    boostUntil,
    boostDailyVotes: GALLERY.boostDailyVotes,
  };
}

/** Two active hands of the same gender (F vs F / M vs M). Never includes the voter's own hand. */
export async function getPair(voterId: string | null, exclude: string[] = []): Promise<Pair | null> {
  const store = getStore();
  const session = voterId ? await store.getSession(voterId) : null;
  const own = session?.ownHandCode ?? null;
  const active = (await store.listHands({ status: 'active' })).filter((h) => h.code !== own);
  const now = Date.now();

  const tryPick = (ex: Set<string>): Pair | null => {
    const pools = (['F', 'M'] as const)
      .map((g) => active.filter((h) => h.gender === g && !ex.has(h.code)))
      .filter((p) => p.length >= 2);
    if (pools.length === 0) return null;
    const pool = pools[Math.floor(Math.random() * pools.length)];
    const first = weightedPick(pool, now);
    const second = weightedPick(
      pool.filter((h) => h.code !== first.code),
      now,
    );
    return { a: toPublic(first), b: toPublic(second) };
  };

  let pair = tryPick(new Set(exclude));
  if (!pair) pair = tryPick(new Set()); // exclusions drained the pool → start a fresh cycle
  return pair;
}

export async function castVote(input: {
  voterId: string | null;
  handA: string;
  handB: string;
  chosen: 'A' | 'B';
  voterGender: Gender | null;
  voterCountry?: string | null;
}): Promise<VoteResult> {
  const store = getStore();
  if (input.handA === input.handB) throw new ServiceError('pair_invalid', 400);
  const a = await store.getHand(input.handA);
  const b = await store.getHand(input.handB);
  if (!a || !b || a.status !== 'active' || b.status !== 'active') throw new ServiceError('pair_unavailable', 409);
  if (a.gender !== b.gender) throw new ServiceError('pair_invalid', 400);

  const chosenCode = input.chosen === 'A' ? a.code : b.code;
  await store.insertVote({
    id: randomId(),
    handA: a.code,
    handB: b.code,
    chosen: chosenCode,
    voterId: input.voterId,
    voterGender: input.voterGender,
    voterCountry: input.voterCountry ?? null,
    isDemo: false,
    createdAt: nowIso(),
  });

  // 24h "2x visibility boost": voting BOOST_DAILY_VOTES times today keeps the voter's own hand boosted
  let boostActivated = false;
  if (input.voterId) {
    const session = await ensureSession(input.voterId);
    if (session.ownHandCode) {
      const own = await store.getHand(session.ownHandCode);
      if (own && own.status === 'active') {
        const today = await store.listVotes({ voterId: input.voterId, sinceIso: startOfTodayKstIso() });
        if (today.length >= GALLERY.boostDailyVotes) {
          const prev = own.boostUntil ? new Date(own.boostUntil).getTime() : 0;
          const next = Math.max(prev, Date.now() + GALLERY.boostHours * 3600 * 1000);
          await store.updateHand(own.code, { boostUntil: new Date(next).toISOString() });
          boostActivated = next > prev;
        }
      }
    }
  }

  const votes = await store.listVotesForHands([a.code, b.code]);
  const progress = await getProgress(input.voterId);
  return { a: revealFromHand(a, votes), b: revealFromHand(b, votes), progress, boostActivated };
}

export async function reportHand(input: {
  reporterId: string;
  handCode: string;
  reason?: string | null;
}): Promise<{ reportCount: number; hidden: boolean }> {
  const store = getStore();
  const hand = await store.getHand(input.handCode);
  if (!hand) throw new ServiceError('not_found', 404);

  const before = await store.listReports(hand.code);
  if (!before.some((r) => r.reporterId === input.reporterId)) {
    await store.insertReport({
      id: randomId(),
      handCode: hand.code,
      reporterId: input.reporterId,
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
  return { reportCount: distinct, hidden };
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
  mockScenario?: string | null;
}): Promise<VerifyResponse> {
  if (typeof input.imageDataUrl !== 'string' || !input.imageDataUrl.startsWith('data:image/')) {
    throw new ServiceError('image_required', 400);
  }
  if (input.imageDataUrl.length > GALLERY.maxImageDataUrlChars) throw new ServiceError('image_too_large', 413);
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
    checks: out.checks,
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
    isDemo: false,
    status: 'active',
    reportCount: 0,
    boostUntil: null,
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
  if (!hand || hand.status !== 'active') return null;
  const same = await store.listHands({ status: 'active', gender: hand.gender });
  const votes = await store.listVotesForHands(same.map((h) => h.code));
  const stats = computeArchiveStats(hand, same, votes);
  return { hand, stats };
}

export async function deleteHand(code: string, token: string): Promise<boolean> {
  if (!token) return false;
  const store = getStore();
  const hand = await store.getHand(code);
  if (!hand || hand.status === 'deleted') return false;
  const a = Buffer.from(sha256Hex(token));
  const b = Buffer.from(hand.deleteTokenHash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  await store.updateHand(code, { status: 'deleted' });
  return true;
}

export function adapterInfo() {
  return { db: storeMode(), vision: visionMode(), demoSeed: GALLERY.demoSeed };
}
