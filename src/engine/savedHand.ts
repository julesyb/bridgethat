/**
 * An unfinished hand against the computer, as kept on the device so the player can pick it up later:
 * the deal, the auction so far or the contract and the play so far, the score for the sitting, and the robots' level.
 * Pure (no storage here), so it can be tested; src/savedHand.ts reads and writes it.
 */
import type { Auction } from './auction';
import type { Card, Deal, Seat } from './cards';
import type { PlayState } from './play';
import type { Level } from './robots';
import type { Session } from './scorePad';
import type { FreshDeal, PlaySetup } from './setup';

export interface SavedHand {
  v: 1;
  level?: Level;
  /** the score pad for the sitting */
  session: Session;
  fresh: FreshDeal;
  /** the bidding so far, while the auction is on */
  auction?: Auction;
  /** the contract, once the auction is over */
  setup?: PlaySetup;
  /** the play so far */
  play?: PlayState;
  /** when it was saved (ms) */
  at: number;
}

export const HAND_KEY = 'bridge-that-hand-v1';

const SEATS: Seat[] = ['N', 'E', 'S', 'W'];
const isSeat = (s: unknown): s is Seat => typeof s === 'string' && (SEATS as string[]).includes(s);
const isCard = (c: unknown): c is Card => !!c && typeof c === 'object' && typeof (c as Card).rank === 'number' && ['S', 'H', 'D', 'C'].includes((c as Card).suit);
const isHands = (d: unknown, total?: number): d is Deal => {
  if (!d || typeof d !== 'object') return false;
  const h = d as Record<string, unknown>;
  if (!SEATS.every((s) => Array.isArray(h[s]) && (h[s] as unknown[]).every(isCard))) return false;
  return total === undefined || SEATS.reduce((t, s) => t + (h[s] as unknown[]).length, 0) === total;
};
const isAuction = (a: unknown): a is Auction => !!a && typeof a === 'object' && isSeat((a as Auction).dealer) && Array.isArray((a as Auction).calls) && (a as Auction).calls.every((c) => typeof c === 'string');

/** Read a saved hand back; anything broken or from another version is ignored (null), never thrown. */
export function parseSavedHand(raw: string | null): SavedHand | null {
  if (!raw) return null;
  try {
    const h = JSON.parse(raw);
    if (!h || h.v !== 1 || !h.fresh || typeof h.fresh.board !== 'number' || !isHands(h.fresh.deal, 52)) return null;
    const s = h.session;
    if (!s || typeof s.we !== 'number' || typeof s.they !== 'number' || typeof s.hands !== 'number') return null;
    // the score sheet rows came later: a hand saved without them, or with a broken list, starts a fresh sheet
    if (s.rows !== undefined && (!Array.isArray(s.rows) || !s.rows.every((r: unknown) => !!r && typeof r === 'object' && typeof (r as { board?: unknown }).board === 'number'))) delete s.rows;
    if (h.auction !== undefined && !isAuction(h.auction)) return null;
    if (h.setup !== undefined) {
      const p = h.setup;
      if (!p || !isHands(p.deal, 52) || typeof p.level !== 'number' || typeof p.strain !== 'string' || (p.declarer !== undefined && !isSeat(p.declarer))) return null;
    }
    if (h.play !== undefined) {
      const p = h.play;
      if (!h.setup || !p || !isHands(p.hands) || !isSeat(p.turn) || !isSeat(p.declarer) || !Array.isArray(p.trick) || !Array.isArray(p.tricks)) return null;
    }
    return h as SavedHand;
  } catch {
    return null;
  }
}
