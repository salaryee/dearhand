import type { Hand, PendingVerification, Report, Session, Vote } from '../types';

export type VoteFilter = {
  voterId?: string;
  sinceIso?: string;
};

/**
 * Storage-agnostic data layer for the gallery.
 * - `MockStore` (file-backed JSON) is the zero-config local / preview implementation.
 * - `SupabaseStore` (PostgREST) is the production adapter — selected when
 *   SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set. See db/schema.sql.
 */
export interface GalleryStore {
  getHand(code: string): Promise<Hand | null>;
  listHands(filter?: { status?: Hand['status']; gender?: Hand['gender'] }): Promise<Hand[]>;
  insertHand(hand: Hand): Promise<Hand>;
  updateHand(code: string, patch: Partial<Hand>): Promise<Hand | null>;

  listVotes(filter?: VoteFilter): Promise<Vote[]>;
  listVotesForHands(codes: string[]): Promise<Vote[]>;
  insertVote(vote: Vote): Promise<Vote>;

  listReports(handCode: string): Promise<Report[]>;
  insertReport(report: Report): Promise<Report>;
  deleteReports(handCode: string): Promise<void>;

  /** erase every vote involving the given hand (owner delete → real erasure) */
  deleteVotesForHand(code: string): Promise<void>;

  getSession(voterId: string): Promise<Session | null>;
  upsertSession(session: Session): Promise<Session>;
  /** drop own_hand_code links pointing at a deleted hand */
  clearOwnHandReferences(code: string): Promise<void>;

  savePending(pending: PendingVerification): Promise<void>;
  takePending(id: string): Promise<PendingVerification | null>;
}
