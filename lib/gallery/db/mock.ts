import fs from 'node:fs';
import path from 'node:path';
import { GALLERY } from '../config';
import { buildDemoHands, buildDemoVotes } from '../seed';
import type { Hand, PendingVerification, Report, Session, Vote } from '../types';
import type { GalleryStore, VoteFilter } from './types';

type DbShape = {
  version: 1;
  hands: Hand[];
  votes: Vote[];
  reports: Report[];
  sessions: Session[];
  pending: PendingVerification[];
};

function emptyDb(): DbShape {
  return { version: 1, hands: [], votes: [], reports: [], sessions: [], pending: [] };
}

/**
 * File-backed mock store (`.data/mock-db.json`).
 * Survives server restarts so the local flow (vote → unlock → upload → /h/[code] → report x3)
 * can be exercised end-to-end with no database configured.
 */
export class MockStore implements GalleryStore {
  private db: DbShape;
  private readonly file: string;

  constructor(dataDir: string) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.file = path.join(dataDir, 'mock-db.json');
    this.db = this.load();
    if (GALLERY.demoSeed) this.ensureDemoSeed();
  }

  private load(): DbShape {
    try {
      if (fs.existsSync(this.file)) {
        const parsed = JSON.parse(fs.readFileSync(this.file, 'utf8')) as Partial<DbShape>;
        return {
          version: 1,
          hands: (parsed.hands ?? []).map((h) => ({
            ...h,
            guaranteedBoostRemaining: h.guaranteedBoostRemaining ?? 0,
            aiReport: h.aiReport ?? null,
          })),
          votes: parsed.votes ?? [],
          reports: (parsed.reports ?? []).map((r) => ({ ...r, reporterIpHash: r.reporterIpHash ?? null })),
          sessions: (parsed.sessions ?? []).map((s) => ({ ...s, ref: s.ref ?? null })),
          pending: (parsed.pending ?? []).map((p) => ({ ...p, imageBytes: p.imageBytes ?? 0 })),
        };
      }
    } catch {
      // corrupted file → start fresh rather than crash the whole app
    }
    return emptyDb();
  }

  private persist(): void {
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.db));
    fs.renameSync(tmp, this.file);
  }

  /** only when DEMO_SEED=true: insert explicit demo placeholder hands + deterministic demo votes */
  private ensureDemoSeed(): void {
    const already = this.db.hands.some((h) => h.isDemo);
    if (already) {
      // keep demo records at the configured seed set even if the file predates a seed change
      return;
    }
    const hands = buildDemoHands();
    const votes = buildDemoVotes(hands);
    this.db.hands.push(...hands);
    this.db.votes.push(...votes);
    this.persist();
  }

  async getHand(code: string): Promise<Hand | null> {
    return this.db.hands.find((h) => h.code === code) ?? null;
  }

  async listHands(filter?: { status?: Hand['status']; gender?: Hand['gender'] }): Promise<Hand[]> {
    return this.db.hands.filter(
      (h) => (!filter?.status || h.status === filter.status) && (!filter?.gender || h.gender === filter.gender),
    );
  }

  async insertHand(hand: Hand): Promise<Hand> {
    this.db.hands.push(hand);
    this.persist();
    return hand;
  }

  async updateHand(code: string, patch: Partial<Hand>): Promise<Hand | null> {
    const i = this.db.hands.findIndex((h) => h.code === code);
    if (i < 0) return null;
    const next = { ...this.db.hands[i], ...patch };
    this.db.hands[i] = next;
    this.persist();
    return next;
  }

  async listVotes(filter?: VoteFilter): Promise<Vote[]> {
    return this.db.votes.filter((v) => {
      if (filter?.voterId && v.voterId !== filter.voterId) return false;
      if (filter?.sinceIso && v.createdAt < filter.sinceIso) return false;
      return true;
    });
  }

  async listVotesForHands(codes: string[]): Promise<Vote[]> {
    const set = new Set(codes);
    return this.db.votes.filter((v) => set.has(v.handA) || set.has(v.handB));
  }

  async insertVote(vote: Vote): Promise<Vote> {
    this.db.votes.push(vote);
    this.persist();
    return vote;
  }

  async listReports(handCode: string): Promise<Report[]> {
    return this.db.reports.filter((r) => r.handCode === handCode);
  }

  async insertReport(report: Report): Promise<Report> {
    this.db.reports.push(report);
    this.persist();
    return report;
  }

  async deleteReports(handCode: string): Promise<void> {
    this.db.reports = this.db.reports.filter((r) => r.handCode !== handCode);
    this.persist();
  }

  async deleteVotesForHand(code: string): Promise<void> {
    this.db.votes = this.db.votes.filter((v) => v.handA !== code && v.handB !== code);
    this.persist();
  }

  async getSession(voterId: string): Promise<Session | null> {
    return this.db.sessions.find((s) => s.voterId === voterId) ?? null;
  }

  async upsertSession(session: Session): Promise<Session> {
    const i = this.db.sessions.findIndex((s) => s.voterId === session.voterId);
    if (i >= 0) this.db.sessions[i] = session;
    else this.db.sessions.push(session);
    this.persist();
    return session;
  }

  async clearOwnHandReferences(code: string): Promise<void> {
    let changed = false;
    for (const s of this.db.sessions) {
      if (s.ownHandCode === code) {
        s.ownHandCode = null;
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  async savePending(pending: PendingVerification): Promise<void> {
    // prune expired rows while we're here
    const now = Date.now();
    this.db.pending = this.db.pending.filter((p) => new Date(p.expiresAt).getTime() > now);
    this.db.pending.push(pending);
    this.persist();
  }

  async takePending(id: string): Promise<PendingVerification | null> {
    const i = this.db.pending.findIndex((p) => p.id === id);
    if (i < 0) return null;
    const [pending] = this.db.pending.splice(i, 1);
    this.persist();
    if (new Date(pending.expiresAt).getTime() < Date.now()) return null;
    return pending;
  }
}
