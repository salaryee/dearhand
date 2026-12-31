/**
 * Supabase (PostgREST) adapter for the gallery store.
 * Selected automatically when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set.
 * Tables/columns are defined in lib/gallery/db/schema.sql (snake_case ↔ camelCase mapped here).
 * Server-only: the service role key must never reach the client bundle.
 */
import { createHash } from 'node:crypto';
import { GALLERY } from '../config';
import { coerceStoredReport } from '../report';
import { buildDemoHands, buildDemoVotes } from '../seed';
import type { Hand, PendingVerification, Report, Session, Vote } from '../types';
import type { GalleryStore, VoteFilter } from './types';

type Row = Record<string, unknown>;

function sbConfig() {
  const url = process.env.SUPABASE_URL as string;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY as string;
  return { url: url.replace(/\/$/, ''), key };
}

async function rest<T>(pathAndQuery: string, init?: RequestInit & { prefer?: string }): Promise<T> {
  const { url, key } = sbConfig();
  const headers: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: 'application/json',
    ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
    ...(init?.prefer ? { Prefer: init.prefer } : {}),
  };
  const res = await fetch(`${url}/rest/v1/${pathAndQuery}`, { ...init, headers, cache: 'no-store' });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Supabase ${init?.method ?? 'GET'} ${pathAndQuery} → ${res.status} ${text.slice(0, 300)}`);
  }
  if (res.status === 204) return null as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

const s = (v: unknown) => (v == null ? null : String(v));

export function handFromRow(r: Row): Hand {
  return {
    code: String(r.code),
    imageUrl: String(r.image_url),
    country: String(r.country),
    gender: r.gender as Hand['gender'],
    ageBand: r.age_band as Hand['ageBand'],
    handType: r.hand_type as Hand['handType'],
    registeredYm: String(r.registered_ym),
    note: String(r.note ?? ''),
    noteLocale: r.note_locale as Hand['noteLocale'],
    // `ai_report` may be absent (column not migrated yet / row predates the report) → null
    aiReport: coerceStoredReport(r.ai_report),
    isDemo: Boolean(r.is_demo),
    status: r.status as Hand['status'],
    reportCount: Number(r.report_count ?? 0),
    boostUntil: s(r.boost_until),
    guaranteedBoostRemaining: Number(r.guaranteed_boost_remaining ?? 0),
    verifyProvider: s(r.verify_provider),
    deleteTokenHash: String(r.delete_token_hash),
    createdAt: String(r.created_at),
  };
}

function handToRow(h: Hand): Row {
  const row: Row = {
    code: h.code,
    image_url: h.imageUrl,
    country: h.country,
    gender: h.gender,
    age_band: h.ageBand,
    hand_type: h.handType,
    registered_ym: h.registeredYm,
    note: h.note,
    note_locale: h.noteLocale,
    is_demo: h.isDemo,
    status: h.status,
    report_count: h.reportCount,
    boost_until: h.boostUntil,
    guaranteed_boost_remaining: h.guaranteedBoostRemaining,
    verify_provider: h.verifyProvider,
    delete_token_hash: h.deleteTokenHash,
    created_at: h.createdAt,
  };
  // Only sent when there is a report to store — inserts stay valid on a database that has not
  // applied the additive `add column if not exists ai_report jsonb` migration yet.
  if (h.aiReport) row.ai_report = h.aiReport;
  return row;
}

/** True when a PostgREST error says the optional `hands.ai_report` column does not exist. */
function isAiReportColumnError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  return msg.includes('ai_report') || msg.includes('42703');
}

function withoutAiReport(row: Row): Row {
  const copy: Row = { ...row };
  delete copy.ai_report;
  return copy;
}

const HAND_PATCH_COLUMNS: Record<string, string> = {
  imageUrl: 'image_url',
  country: 'country',
  status: 'status',
  reportCount: 'report_count',
  boostUntil: 'boost_until',
  guaranteedBoostRemaining: 'guaranteed_boost_remaining',
  note: 'note',
  aiReport: 'ai_report',
  ageBand: 'age_band',
  gender: 'gender',
  handType: 'hand_type',
  deleteTokenHash: 'delete_token_hash',
};

function voteFromRow(r: Row): Vote {
  return {
    id: String(r.id),
    handA: String(r.hand_a),
    handB: String(r.hand_b),
    chosen: String(r.chosen),
    voterId: s(r.voter_id),
    voterGender: (r.voter_gender as Vote['voterGender']) ?? null,
    voterCountry: s(r.voter_country),
    isDemo: Boolean(r.is_demo),
    createdAt: String(r.created_at),
  };
}

function reportFromRow(r: Row): Report {
  return {
    id: String(r.id),
    handCode: String(r.hand_code),
    reporterId: String(r.reporter_id),
    reporterIpHash: s(r.reporter_ip_hash),
    reason: s(r.reason),
    createdAt: String(r.created_at),
  };
}

function pendingToRow(p: PendingVerification): Row {
  return {
    id: p.id,
    payload: p,
    expires_at: p.expiresAt,
  };
}

/** Deterministic UUID for a demo seed vote so seeding is idempotent (votes.id is a uuid column). */
function seedVoteUuid(seedId: string): string {
  const h = createHash('sha1').update(`dearhand-seed:${seedId}`).digest('hex');
  const variant = ((Number.parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16).padStart(2, '0');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variant}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}

export class SupabaseStore implements GalleryStore {
  private seedPromise: Promise<void> | null = null;
  /** cached result of the optional `hands.ai_report` column probe (null = not checked yet) */
  private aiReportColumn: boolean | null = null;

  /**
   * Whether `hands.ai_report` exists (additive migration at the bottom of schema.sql).
   * Probed once per server process; false → inserts/patches simply omit ai_report so an older
   * database keeps working with zero errors (the card then uses the locale default report).
   */
  private async supportsAiReport(): Promise<boolean> {
    if (this.aiReportColumn !== null) return this.aiReportColumn;
    try {
      await rest<Row[]>('hands?select=code,ai_report&limit=1');
      this.aiReportColumn = true;
    } catch (e) {
      if (!isAiReportColumnError(e)) throw e;
      this.aiReportColumn = false;
    }
    return this.aiReportColumn;
  }

  /**
   * DEMO_SEED=true: ensure the demo hands + deterministic demo votes exist in Supabase,
   * exactly like the mock store's local seed (first screen / blind duels stay populated
   * until real hands arrive). Runs once per server process; failures never block requests.
   */
  private ready(): Promise<void> {
    if (!GALLERY.demoSeed) return Promise.resolve();
    if (!this.seedPromise) {
      this.seedPromise = this.ensureDemoSeed().catch((e) => {
        console.error('[gallery] supabase demo seed failed', e);
        this.seedPromise = null;
      });
    }
    return this.seedPromise;
  }

  private async ensureDemoSeed(): Promise<void> {
    const seeded = await rest<Row[]>('votes?is_demo=eq.true&select=id&limit=1');
    if (seeded && seeded.length > 0) return;
    const hands = buildDemoHands();
    const votes = buildDemoVotes(hands);
    await rest<Row[]>('hands', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates',
      body: JSON.stringify(hands.map(handToRow)),
    });
    const voteRows = votes.map((v) => ({
      id: seedVoteUuid(v.id),
      hand_a: v.handA,
      hand_b: v.handB,
      chosen: v.chosen,
      voter_id: v.voterId,
      voter_gender: v.voterGender,
      voter_country: v.voterCountry,
      is_demo: true,
      created_at: v.createdAt,
    }));
    // Chunked so a single PostgREST request stays small.
    for (let i = 0; i < voteRows.length; i += 100) {
      // eslint-disable-next-line no-await-in-loop
      await rest<Row[]>('votes', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates',
        body: JSON.stringify(voteRows.slice(i, i + 100)),
      });
    }
  }

  async getHand(code: string): Promise<Hand | null> {
    await this.ready();
    const rows = await rest<Row[]>(`hands?code=eq.${encodeURIComponent(code)}&select=*&limit=1`);
    return rows?.[0] ? handFromRow(rows[0]) : null;
  }

  async listHands(filter?: { status?: Hand['status']; gender?: Hand['gender'] }): Promise<Hand[]> {
    await this.ready();
    const q: string[] = ['select=*'];
    if (filter?.status) q.push(`status=eq.${filter.status}`);
    if (filter?.gender) q.push(`gender=eq.${filter.gender}`);
    const rows = await rest<Row[]>(`hands?${q.join('&')}`);
    return (rows ?? []).map(handFromRow);
  }

  async insertHand(hand: Hand): Promise<Hand> {
    await this.ready();
    const row = handToRow(hand);
    let includeReport = Boolean(row.ai_report);
    if (includeReport) includeReport = await this.supportsAiReport().catch(() => false);
    const body = includeReport ? row : withoutAiReport(row);
    try {
      const rows = await rest<Row[]>('hands', {
        method: 'POST',
        prefer: 'return=representation',
        body: JSON.stringify(body),
      });
      return rows?.[0] ? handFromRow(rows[0]) : hand;
    } catch (e) {
      // Column disappeared / probe was stale → retry once without ai_report (never lose the hand).
      if (includeReport && isAiReportColumnError(e)) {
        this.aiReportColumn = false;
        const retry = await rest<Row[]>('hands', {
          method: 'POST',
          prefer: 'return=representation',
          body: JSON.stringify(withoutAiReport(row)),
        });
        return retry?.[0] ? handFromRow(retry[0]) : hand;
      }
      throw e;
    }
  }

  async updateHand(code: string, patch: Partial<Hand>): Promise<Hand | null> {
    await this.ready();
    const row: Row = {};
    for (const [k, v] of Object.entries(patch)) {
      const col = HAND_PATCH_COLUMNS[k];
      if (col) row[col] = v;
    }
    if ('ai_report' in row && !(await this.supportsAiReport().catch(() => false))) {
      delete row.ai_report;
    }
    if (Object.keys(row).length === 0) return this.getHand(code);
    const rows = await rest<Row[]>(`hands?code=eq.${encodeURIComponent(code)}`, {
      method: 'PATCH',
      prefer: 'return=representation',
      body: JSON.stringify(row),
    });
    return rows?.[0] ? handFromRow(rows[0]) : null;
  }

  async listVotes(filter?: VoteFilter): Promise<Vote[]> {
    await this.ready();
    const q: string[] = ['select=*', 'order=created_at.asc'];
    if (filter?.voterId) q.push(`voter_id=eq.${encodeURIComponent(filter.voterId)}`);
    if (filter?.sinceIso) q.push(`created_at=gte.${encodeURIComponent(filter.sinceIso)}`);
    const rows = await rest<Row[]>(`votes?${q.join('&')}`);
    return (rows ?? []).map(voteFromRow);
  }

  async listVotesForHands(codes: string[]): Promise<Vote[]> {
    if (codes.length === 0) return [];
    const seen = new Map<string, Vote>();
    const chunkSize = 40;
    for (let i = 0; i < codes.length; i += chunkSize) {
      const chunk = codes.slice(i, i + chunkSize).map(encodeURIComponent).join(',');
      const inList = `in.(${chunk})`;
      const [asA, asB] = await Promise.all([
        rest<Row[]>(`votes?select=*&hand_a=${inList}`),
        rest<Row[]>(`votes?select=*&hand_b=${inList}`),
      ]);
      for (const r of [...(asA ?? []), ...(asB ?? [])]) {
        const v = voteFromRow(r);
        seen.set(v.id, v);
      }
    }
    return Array.from(seen.values());
  }

  async insertVote(vote: Vote): Promise<Vote> {
    await this.ready();
    const id = vote.id || crypto.randomUUID();
    const rows = await rest<Row[]>('votes', {
      method: 'POST',
      prefer: 'return=representation',
      body: JSON.stringify({
        id,
        hand_a: vote.handA,
        hand_b: vote.handB,
        chosen: vote.chosen,
        voter_id: vote.voterId,
        voter_gender: vote.voterGender,
        voter_country: vote.voterCountry,
        is_demo: vote.isDemo,
        created_at: vote.createdAt,
      }),
    });
    return rows?.[0] ? voteFromRow(rows[0]) : vote;
  }

  async listReports(handCode: string): Promise<Report[]> {
    const rows = await rest<Row[]>(`reports?select=*&hand_code=eq.${encodeURIComponent(handCode)}`);
    return (rows ?? []).map(reportFromRow);
  }

  async insertReport(report: Report): Promise<Report> {
    const rows = await rest<Row[]>('reports', {
      method: 'POST',
      prefer: 'return=representation',
      body: JSON.stringify({
        id: report.id,
        hand_code: report.handCode,
        reporter_id: report.reporterId,
        reporter_ip_hash: report.reporterIpHash,
        reason: report.reason,
        created_at: report.createdAt,
      }),
    });
    return rows?.[0] ? reportFromRow(rows[0]) : report;
  }

  async deleteReports(handCode: string): Promise<void> {
    await rest<Row[]>(`reports?hand_code=eq.${encodeURIComponent(handCode)}`, { method: 'DELETE' });
  }

  async deleteVotesForHand(code: string): Promise<void> {
    const enc = encodeURIComponent(code);
    await rest<Row[]>(`votes?or=(hand_a.eq.${enc},hand_b.eq.${enc})`, { method: 'DELETE' });
  }

  async getSession(voterId: string): Promise<Session | null> {
    await this.ready();
    const rows = await rest<Row[]>(`sessions?voter_id=eq.${encodeURIComponent(voterId)}&select=*&limit=1`);
    const r = rows?.[0];
    return r
      ? { voterId: String(r.voter_id), ownHandCode: s(r.own_hand_code), ref: s(r.ref), createdAt: String(r.created_at) }
      : null;
  }

  async upsertSession(session: Session): Promise<Session> {
    await this.ready();
    await rest<Row[]>('sessions', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=representation',
      body: JSON.stringify({
        voter_id: session.voterId,
        own_hand_code: session.ownHandCode,
        ref: session.ref,
        created_at: session.createdAt,
      }),
    });
    return session;
  }

  async clearOwnHandReferences(code: string): Promise<void> {
    await rest<Row[]>(`sessions?own_hand_code=eq.${encodeURIComponent(code)}`, {
      method: 'PATCH',
      body: JSON.stringify({ own_hand_code: null }),
    });
  }

  async savePending(pending: PendingVerification): Promise<void> {
    await rest<Row[]>('pending_verifications', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates',
      body: JSON.stringify(pendingToRow(pending)),
    });
  }

  async takePending(id: string): Promise<PendingVerification | null> {
    const rows = await rest<Row[]>(`pending_verifications?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
    const r = rows?.[0];
    if (!r) return null;
    await rest<Row[]>(`pending_verifications?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
    const p = r.payload as PendingVerification;
    if (!p || new Date(p.expiresAt).getTime() < Date.now()) return null;
    return p;
  }
}
