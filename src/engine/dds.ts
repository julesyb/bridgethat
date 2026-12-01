/**
 * A compact double-dummy solver: with all four hands known, how many tricks can declarer's side take
 * from this position with best play by everyone? Alpha-beta search with a transposition table at trick
 * boundaries and "equivalent card" pruning (touching cards in one hand are interchangeable).
 * Used by the game debrief to tell you which card would have done better.
 */
import { type Card, type Seat, type Suit, SUITS, nextSeat, sideOf } from './cards';

const SEATS: Seat[] = ['N', 'E', 'S', 'W'];
const S_IDX: Record<Suit, number> = { S: 0, H: 1, D: 2, C: 3 };

export interface DDPosition {
  hands: Record<Seat, Card[]>;
  trump: Suit | null;
  declarer: Seat;
  /** whose turn */
  turn: Seat;
  /** cards already played to the current (unfinished) trick, in order */
  trick: { seat: Seat; card: Card }[];
}

interface Ctx {
  masks: number[][]; // [seat][suit] 13-bit mask, bit (rank-2)
  trump: number; // suit index or -1
  declSide: 0 | 1; // 0 = NS
  tt: Map<string, [number, number]>; // key -> [lower, upper] bounds on tricks from here
  nodes: number;
  limit: number;
}

const seatIdx = (s: Seat) => SEATS.indexOf(s);
const sideIdx = (i: number) => (i % 2 === 0 ? 0 : 1);

/** Candidate cards for a hand in a suit, one per run of equivalent cards. */
function candidates(ctx: Ctx, seat: number, suit: number): number[] {
  const mine = ctx.masks[seat][suit];
  if (!mine) return [];
  const all = ctx.masks[0][suit] | ctx.masks[1][suit] | ctx.masks[2][suit] | ctx.masks[3][suit];
  const out: number[] = [];
  let prevMine = false;
  for (let r = 12; r >= 0; r--) {
    const bit = 1 << r;
    if (!(all & bit)) continue; // played already: doesn't break a sequence
    if (mine & bit) {
      if (!prevMine) out.push(r);
      prevMine = true;
    } else prevMine = false;
  }
  return out;
}

class Abort extends Error {}

/** Returns declarer-side tricks from this position, searched within [alpha, beta]. */
function search(ctx: Ctx, turn: number, trick: { seat: number; suit: number; rank: number }[], alpha: number, beta: number): number {
  if (++ctx.nodes > ctx.limit) throw new Abort();
  const left = ctx.masks[turn].reduce((t, m) => t + popcount(m), 0);
  if (trick.length === 0) {
    if (left === 0) return 0;
    const remaining = left; // tricks left
    if (alpha >= remaining) return alpha; // can't do better than remaining
    const key = ctx.masks.map((s) => s.join(',')).join('|') + '#' + turn;
    const b = ctx.tt.get(key);
    if (b) {
      if (b[0] === b[1]) return b[0];
      if (b[0] >= beta) return b[0];
      if (b[1] <= alpha) return b[1];
      alpha = Math.max(alpha, b[0]);
      beta = Math.min(beta, b[1]);
    }
    const v = searchMoves(ctx, turn, trick, alpha, beta);
    const old = ctx.tt.get(key) ?? [0, remaining];
    if (v <= alpha) ctx.tt.set(key, [old[0], Math.min(old[1], v)]);
    else if (v >= beta) ctx.tt.set(key, [Math.max(old[0], v), old[1]]);
    else ctx.tt.set(key, [v, v]);
    return v;
  }
  return searchMoves(ctx, turn, trick, alpha, beta);
}

function popcount(m: number) {
  let c = 0;
  while (m) {
    m &= m - 1;
    c++;
  }
  return c;
}

function moves(ctx: Ctx, turn: number, trick: { suit: number }[]): [number, number][] {
  const led = trick.length ? trick[0].suit : -1;
  const out: [number, number][] = [];
  if (led >= 0 && ctx.masks[turn][led]) {
    for (const r of candidates(ctx, turn, led)) out.push([led, r]);
    return out;
  }
  for (let s = 0; s < 4; s++) for (const r of candidates(ctx, turn, s)) out.push([s, r]);
  return out;
}

function winnerOf(ctx: Ctx, trick: { seat: number; suit: number; rank: number }[]) {
  let w = trick[0];
  for (const t of trick.slice(1)) {
    if (t.suit === w.suit ? t.rank > w.rank : t.suit === ctx.trump) w = t;
  }
  return w.seat;
}

function searchMoves(ctx: Ctx, turn: number, trick: { seat: number; suit: number; rank: number }[], alpha: number, beta: number): number {
  const maximizing = sideIdx(turn) === ctx.declSide;
  const ms = moves(ctx, turn, trick);
  // order: high cards first when leading or able to win, else low
  ms.sort((a, b) => b[1] - a[1]);
  let best = maximizing ? -1 : 99;
  for (const [suit, rank] of ms) {
    ctx.masks[turn][suit] &= ~(1 << rank);
    const t2 = [...trick, { seat: turn, suit, rank }];
    let v: number;
    if (t2.length === 4) {
      const w = winnerOf(ctx, t2);
      const won = sideIdx(w) === ctx.declSide ? 1 : 0;
      v = won + search(ctx, w, [], alpha - won, beta - won);
    } else v = search(ctx, (turn + 1) % 4, t2, alpha, beta);
    ctx.masks[turn][suit] |= 1 << rank;
    if (maximizing) {
      if (v > best) best = v;
      if (best > alpha) alpha = best;
    } else {
      if (v < best) best = v;
      if (best < beta) beta = best;
    }
    if (alpha >= beta) break;
  }
  return best;
}

function makeCtx(pos: DDPosition, limit: number): Ctx {
  const masks = SEATS.map(() => [0, 0, 0, 0]);
  for (const s of SEATS) for (const c of pos.hands[s]) masks[seatIdx(s)][S_IDX[c.suit]] |= 1 << (c.rank - 2);
  return { masks, trump: pos.trump ? S_IDX[pos.trump] : -1, declSide: sideOf(pos.declarer) === 'NS' ? 0 : 1, tt: new Map(), nodes: 0, limit };
}

/** Declarer-side tricks still to come from this position (not counting tricks already won). null if it ran out of budget. */
export function ddTricks(pos: DDPosition, limit = 2_000_000): number | null {
  const ctx = makeCtx(pos, limit);
  const trick = pos.trick.map((t) => ({ seat: seatIdx(t.seat), suit: S_IDX[t.card.suit], rank: t.card.rank - 2 }));
  const total = Math.max(...ctx.masks.map((m) => m.reduce((a, b) => a + popcount(b), 0)));
  try {
    // exact value by narrowing the window
    let lo = 0;
    let hi = total;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      const v = search(ctx, seatIdx(pos.turn), trick, mid - 1, mid);
      if (v >= mid) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  } catch (e) {
    if (e instanceof Abort) return null;
    throw e;
  }
}

/** For each legal card of the player on turn: the declarer-side tricks that result with best play afterwards. */
export function ddCardValues(pos: DDPosition, legal: Card[], limit = 2_000_000): { card: Card; tricks: number }[] | null {
  const out: { card: Card; tricks: number }[] = [];
  for (const card of legal) {
    const hands = { ...pos.hands, [pos.turn]: pos.hands[pos.turn].filter((c) => !(c.suit === card.suit && c.rank === card.rank)) };
    const trick = [...pos.trick, { seat: pos.turn, card }];
    let bonus = 0;
    let next: DDPosition;
    if (trick.length === 4) {
      const ctxW = makeCtx({ ...pos, hands }, 1);
      const w = SEATS[winnerOf(ctxW, trick.map((t) => ({ seat: seatIdx(t.seat), suit: S_IDX[t.card.suit], rank: t.card.rank - 2 })))];
      bonus = sideOf(w) === sideOf(pos.declarer) ? 1 : 0;
      next = { ...pos, hands, trick: [], turn: w };
    } else next = { ...pos, hands, trick, turn: nextSeat(pos.turn) };
    const t = ddTricks(next, limit);
    if (t === null) return null;
    out.push({ card, tricks: t + bonus });
  }
  return out;
}

export { SUITS };
