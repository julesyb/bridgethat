/**
 * Double-dummy solver: with all four hands visible, how many tricks can declarer's side take
 * from this position with best play by everyone?
 *
 * Technique (standard for DD solvers, kept small):
 * - alpha-beta with null-window probes and a binary search on the trick count
 * - transposition table at trick boundaries that remembers only the cards that mattered: each result is stored with,
 *   per suit, how many of the top cards (in relative rank) took part in winning a trick below it. Any later position
 *   with the same suit lengths and the same holders of those top cards has the same result, whatever the small cards are.
 *   This is what lets a whole 52-card deal be solved (partition search, as in the well-known solvers)
 * - equivalent-card pruning (touching cards in one hand are interchangeable)
 * - move ordering: win cheaply, duck low, ruff low
 * Verified against brute-force minimax in src/engine/__tests__/dds.test.ts.
 */
import { type Suit, SEATS, SUITS, sideOf } from './cards';
import type { PlayState } from './play';

const suitIndex = (s: Suit) => SUITS.indexOf(s);

/** Any play state works as a position: hands, trumps, declarer, whose turn, and the trick so far. */
export type DDPosition = Pick<PlayState, 'hands' | 'trump' | 'declarer' | 'turn' | 'trick'>;

class OutOfBudget extends Error {}

class Solver {
  /** masks[seat * 4 + suit]: 13-bit set of ranks (bit 0 = the 2) */
  m = new Int32Array(16);
  tSeat = new Int32Array(4);
  tSuit = new Int32Array(4);
  tRank = new Int32Array(4);
  tLen = 0;
  /** shape key (leader and every suit length) -> entries of 10 numbers: per suit how many top cards mattered, who holds them, then the lower and upper bound */
  tt = new Map<string, number[]>();
  /** per search depth (cards played), per suit: the lowest rank that mattered to the result below, 13 for none */
  private W = new Int8Array(54 * 4);
  /** scratch: per suit, the holders of the top k cards packed in base 4, for k = 0..13 */
  private prefix = new Float64Array(4 * 14);
  nodes = 0;
  /** scratch buffer for building TT keys without allocating */
  private keyBuf: number[] = new Array(13).fill(0);
  /** saved trick per depth, so finishing a trick in the search allocates nothing */
  private saved = new Int32Array(14 * 12);

  constructor(
    readonly trump: number,
    readonly declSide: number,
    public limit: number,
  ) {}

  /** Put a position on the table. The transposition table is kept: its entries hold for any position with this trump suit and declaring side. */
  load(pos: DDPosition) {
    this.m.fill(0);
    SEATS.forEach((seat, i) => {
      for (const c of pos.hands[seat]) this.m[i * 4 + suitIndex(c.suit)] |= 1 << (c.rank - 2);
    });
    pos.trick.forEach((t, i) => {
      this.tSeat[i] = SEATS.indexOf(t.seat);
      this.tSuit[i] = suitIndex(t.card.suit);
      this.tRank[i] = t.card.rank - 2;
    });
    this.tLen = pos.trick.length;
  }

  cardsLeft(seat: number) {
    let n = 0;
    for (let s = 0; s < 4; s++) n += popcount(this.m[seat * 4 + s]);
    return n;
  }

  /** The shape of the position: who leads and how many cards each hand holds in each suit. */
  key(leader: number): string {
    const parts = this.keyBuf;
    parts[0] = leader;
    for (let seat = 0; seat < 4; seat++) {
      let code = 0;
      for (let s = 0; s < 4; s++) code = code * 16 + popcount(this.m[seat * 4 + s]);
      parts[1 + seat] = code;
    }
    return String.fromCharCode(parts[0], parts[1], parts[2], parts[3], parts[4]);
  }

  /** Fill `prefix`: for each suit, the holders of its top k remaining cards, packed, for every k. */
  private topHolders() {
    const pf = this.prefix;
    for (let s = 0; s < 4; s++) {
      const all = this.m[s] | this.m[4 + s] | this.m[8 + s] | this.m[12 + s];
      let code = 0;
      let k = 0;
      pf[s * 14] = 0;
      for (let r = 12; r >= 0; r--) {
        const bit = 1 << r;
        if (!(all & bit)) continue;
        const holder = this.m[s] & bit ? 0 : this.m[4 + s] & bit ? 1 : this.m[8 + s] & bit ? 2 : 3;
        code = code * 4 + holder;
        pf[s * 14 + ++k] = code;
      }
      for (k++; k < 14; k++) pf[s * 14 + k] = -1;
    }
  }

  /** How many remaining cards of `suit` rank at or above `rank` (13: none matter). */
  private countFrom(suit: number, rank: number): number {
    if (rank > 12) return 0;
    const all = this.m[suit] | this.m[4 + suit] | this.m[8 + suit] | this.m[12 + suit];
    return popcount(all >> rank);
  }

  /** The rank of the k-th highest remaining card of `suit` (13 when k is 0). */
  private rankOfTop(suit: number, k: number): number {
    if (k <= 0) return 13;
    const all = this.m[suit] | this.m[4 + suit] | this.m[8 + suit] | this.m[12 + suit];
    for (let r = 12; r >= 0; r--) if (all & (1 << r) && --k === 0) return r;
    return 0;
  }

  /** Ranks of this seat's cards in `suit`, one per run of equivalent cards, high to low. */
  candidates(seat: number, suit: number, out: number[]) {
    const mine = this.m[seat * 4 + suit];
    if (!mine) return;
    let all = this.m[suit] | this.m[4 + suit] | this.m[8 + suit] | this.m[12 + suit];
    for (let i = 0; i < this.tLen; i++) if (this.tSuit[i] === suit) all |= 1 << this.tRank[i];
    let prevMine = false;
    for (let r = 12; r >= 0; r--) {
      const bit = 1 << r;
      if (!(all & bit)) continue;
      if (mine & bit) {
        if (!prevMine) out.push(suit * 16 + r);
        prevMine = true;
      } else prevMine = false;
    }
  }

  /**
   * Quick tricks: winners the leader can cash right now from the top of suits they hold themselves,
   * without giving up the lead. A safe lower bound for the leader's side.
   */
  quickTricks(leader: number, out: number): number {
    const lhs = (leader + 1) % 4;
    const rhs = (leader + 3) % 4;
    const oppTrumps = this.trump >= 0 ? this.m[lhs * 4 + this.trump] | this.m[rhs * 4 + this.trump] : 0;
    let q = 0;
    for (let s = 0; s < 4; s++) {
      const mine = this.m[leader * 4 + s];
      if (!mine) continue;
      const all = this.m[s] | this.m[4 + s] | this.m[8 + s] | this.m[12 + s];
      let k = 0;
      for (let r = 12; r >= 0; r--) {
        const bit = 1 << r;
        if (!(all & bit)) continue;
        if (mine & bit) {
          k++;
          this.W[out + s] = r; // these top cards are what the bound rests on
        } else break;
      }
      if (k && s !== this.trump && oppTrumps) {
        // an opponent with trumps who runs out of this suit can ruff
        const shortest = Math.min(popcount(this.m[lhs * 4 + s]) || (this.m[lhs * 4 + this.trump] ? 0 : 99), popcount(this.m[rhs * 4 + s]) || (this.m[rhs * 4 + this.trump] ? 0 : 99));
        k = Math.min(k, shortest);
      }
      q += k;
    }
    return q;
  }

  /** Index into the trick of the card currently winning. */
  winning(): number {
    let w = 0;
    for (let i = 1; i < this.tLen; i++) {
      const sameSuit = this.tSuit[i] === this.tSuit[w];
      if (sameSuit ? this.tRank[i] > this.tRank[w] : this.tSuit[i] === this.trump) w = i;
    }
    return w;
  }

  /** Legal candidate moves, ordered so the likely-best are tried first. */
  orderedMoves(seat: number): number[] {
    const out: number[] = [];
    const led = this.tLen ? this.tSuit[0] : -1;
    if (led >= 0 && this.m[seat * 4 + led]) this.candidates(seat, led, out);
    else for (let s = 0; s < 4; s++) this.candidates(seat, s, out);
    if (out.length < 2) return out;
    if (this.tLen === 0) {
      // leading: cash masters first, then lead toward partner's strength, else low from length
      const partner = (seat + 2) % 4;
      const lead = (mv: number) => {
        const suit = mv >> 4;
        const rank = mv & 15;
        const all = this.m[suit] | this.m[4 + suit] | this.m[8 + suit] | this.m[12 + suit];
        const top = 31 - Math.clz32(all);
        if (rank === top) return 100 + rank;
        if (this.m[partner * 4 + suit] & (1 << top)) return 60 - rank;
        return 20 + popcount(this.m[seat * 4 + suit]) - rank / 13;
      };
      return sortByScore(out, lead);
    }
    const w = this.winning();
    const partnerWinning = (this.tSeat[w] & 1) === (seat & 1);
    const score = (mv: number) => {
      const suit = mv >> 4;
      const rank = mv & 15;
      const beats = suit === this.tSuit[w] ? rank > this.tRank[w] : suit === this.trump;
      if (partnerWinning) return -rank - (suit === this.trump ? 20 : 0); // play low, don't waste trumps
      if (beats) return 100 - rank - (suit === this.trump ? 10 : 0); // win as cheaply as possible
      return -rank - (suit === this.trump ? 20 : 0); // can't win: lowest
    };
    return sortByScore(out, score);
  }

  /**
   * Declarer-side tricks from here. Always called with a null window (beta = alpha + 1), so the answer is
   * a bound: at least beta, or at most alpha. `d` counts the cards played so far in the search.
   * On return, W[d] holds, per suit, the lowest rank that mattered to that answer.
   */
  search(turn: number, alpha: number, beta: number, d = 0): number {
    if (++this.nodes > this.limit) throw new OutOfBudget();
    const W = this.W;
    const out = d * 4;
    W[out] = W[out + 1] = W[out + 2] = W[out + 3] = 13;
    let ttKey = '';
    let remaining = 0;
    if (this.tLen === 0) {
      remaining = this.cardsLeft(turn);
      if (remaining === 0) return 0;
      if (alpha >= remaining) return remaining;
      if (beta <= 0) return 0;
      // quick-trick bounds for the side on lead
      const qt = Math.min(remaining, this.quickTricks(turn, out));
      if ((turn & 1) === this.declSide) {
        if (qt >= beta) return qt;
      } else if (remaining - qt <= alpha) return remaining - qt;
      W[out] = W[out + 1] = W[out + 2] = W[out + 3] = 13;
      ttKey = this.key(turn);
      const bucket = this.tt.get(ttKey);
      if (bucket) {
        this.topHolders();
        const pf = this.prefix;
        for (let i = 0; i < bucket.length; i += 10) {
          const lo = bucket[i + 8];
          const hi = bucket[i + 9];
          if (lo < beta && hi > alpha) continue;
          if (pf[bucket[i]] !== bucket[i + 4] || pf[14 + bucket[i + 1]] !== bucket[i + 5] || pf[28 + bucket[i + 2]] !== bucket[i + 6] || pf[42 + bucket[i + 3]] !== bucket[i + 7]) continue;
          for (let s = 0; s < 4; s++) W[out + s] = this.rankOfTop(s, bucket[i + s]);
          return lo >= beta ? lo : hi;
        }
      }
    }
    const maximizing = (turn & 1) === this.declSide;
    let best = maximizing ? -1 : 99;
    const child = out + 4;
    let w0 = 13;
    let w1 = 13;
    let w2 = 13;
    let w3 = 13;
    let cut = false;
    for (const mv of this.orderedMoves(turn)) {
      const suit = mv >> 4;
      const rank = mv & 15;
      const idx = turn * 4 + suit;
      this.m[idx] &= ~(1 << rank);
      const pos = this.tLen;
      this.tSeat[pos] = turn;
      this.tSuit[pos] = suit;
      this.tRank[pos] = rank;
      this.tLen++;
      let v: number;
      // the card that took the trick matters when it won by rank over another card of its suit
      let wonSuit = -1;
      let wonRank = 13;
      if (this.tLen === 4) {
        const wi = this.winning();
        const winner = this.tSeat[wi];
        for (let i = 0; i < 4; i++) if (i !== wi && this.tSuit[i] === this.tSuit[wi]) wonSuit = this.tSuit[wi];
        if (wonSuit >= 0) wonRank = this.tRank[wi];
        const won = (winner & 1) === this.declSide ? 1 : 0;
        const base = (12 - this.cardsLeft(turn)) * 12; // one slot per trick depth
        for (let i = 0; i < 4; i++) {
          this.saved[base + i] = this.tSeat[i];
          this.saved[base + 4 + i] = this.tSuit[i];
          this.saved[base + 8 + i] = this.tRank[i];
        }
        this.tLen = 0;
        v = won + this.search(winner, alpha - won, beta - won, d + 1);
        for (let i = 0; i < 4; i++) {
          this.tSeat[i] = this.saved[base + i];
          this.tSuit[i] = this.saved[base + 4 + i];
          this.tRank[i] = this.saved[base + 8 + i];
        }
        this.tLen = 4;
      } else v = this.search((turn + 1) % 4, alpha, beta, d + 1);
      this.tLen--;
      this.m[idx] |= 1 << rank;
      let c0 = W[child];
      let c1 = W[child + 1];
      let c2 = W[child + 2];
      let c3 = W[child + 3];
      if (wonSuit === 0 && wonRank < c0) c0 = wonRank;
      else if (wonSuit === 1 && wonRank < c1) c1 = wonRank;
      else if (wonSuit === 2 && wonRank < c2) c2 = wonRank;
      else if (wonSuit === 3 && wonRank < c3) c3 = wonRank;
      if (maximizing ? v > best : v < best) best = v;
      if (maximizing ? best >= beta : best <= alpha) {
        // one move is enough to prove the bound: only its cards matter
        w0 = c0;
        w1 = c1;
        w2 = c2;
        w3 = c3;
        cut = true;
        break;
      }
      // otherwise every move has to fail, so every move's cards matter
      if (c0 < w0) w0 = c0;
      if (c1 < w1) w1 = c1;
      if (c2 < w2) w2 = c2;
      if (c3 < w3) w3 = c3;
    }
    W[out] = w0;
    W[out + 1] = w1;
    W[out + 2] = w2;
    W[out + 3] = w3;
    if (ttKey) {
      this.topHolders();
      const pf = this.prefix;
      let bucket = this.tt.get(ttKey);
      if (!bucket) this.tt.set(ttKey, (bucket = []));
      const maxing = (turn & 1) === this.declSide;
      const failHigh = maxing ? cut : !cut;
      const k0 = this.countFrom(0, w0);
      const k1 = this.countFrom(1, w1);
      const k2 = this.countFrom(2, w2);
      const k3 = this.countFrom(3, w3);
      bucket.push(k0, k1, k2, k3, pf[k0], pf[14 + k1], pf[28 + k2], pf[42 + k3], failHigh ? best : 0, failHigh ? remaining : best);
    }
    return best;
  }
}

/** Sort moves by a score computed once per move (insertion sort: at most 13 moves). */
function sortByScore(moves: number[], score: (mv: number) => number): number[] {
  const scores = moves.map(score);
  for (let i = 1; i < moves.length; i++) {
    const m = moves[i];
    const sc = scores[i];
    let j = i - 1;
    while (j >= 0 && scores[j] < sc) {
      moves[j + 1] = moves[j];
      scores[j + 1] = scores[j];
      j--;
    }
    moves[j + 1] = m;
    scores[j + 1] = sc;
  }
  return moves;
}

function popcount(x: number) {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

function build(pos: DDPosition, limit: number): Solver {
  const s = new Solver(pos.trump ? suitIndex(pos.trump) : -1, sideOf(pos.declarer) === 'NS' ? 0 : 1, limit);
  s.load(pos);
  return s;
}

/**
 * Tricks declarer's side will still take from this position with best play (tricks already won are not counted).
 * Returns null if the search exceeds `limit` nodes.
 */
export function ddTricks(pos: DDPosition, limit = 3_000_000): number | null {
  const s = build(pos, limit);
  const turn = SEATS.indexOf(pos.turn);
  const total = Math.max(...SEATS.map((_, i) => s.cardsLeft(i)));
  try {
    let lo = 0;
    let hi = total;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (s.search(turn, mid - 1, mid) >= mid) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  } catch (e) {
    if (e instanceof OutOfBudget) return null;
    throw e;
  }
}

/**
 * A solver that can be stopped and picked up again, and that remembers what it learned.
 *
 * Work is done in slices of `nodes` positions. A slice that runs out leaves the transposition table holding
 * everything it finished, so the next slice redoes little. The table is kept between questions too, so the
 * positions of one hand (same trumps, same declarer) help each other: a whole hand solves far faster in one
 * solver than position by position.
 */
export class DDSession {
  static MAX_TABLE = 100_000;
  private solver: Solver;
  private q: { pos: DDPosition; turn: number; lo: number; hi: number; guess?: number } | null = null;

  constructor(trump: DDPosition['trump'], declarer: DDPosition['declarer']) {
    this.solver = new Solver(trump ? suitIndex(trump) : -1, sideOf(declarer) === 'NS' ? 0 : 1, 0);
  }

  /** positions searched so far */
  get nodes() {
    return this.solver.nodes;
  }

  /** Let the transposition table go (it can hold many megabytes). Answers stay right; later questions start the table afresh. */
  forget() {
    this.solver.tt.clear();
  }

  /** shapes in the transposition table */
  get tableSize() {
    return this.solver.tt.size;
  }

  /**
   * Tricks declarer's side will still take from `pos`, working at most `nodes` positions; undefined when not
   * finished yet (call again with the same position). `guess`, usually right, is tried first.
   */
  tricks(pos: DDPosition, nodes: number, guess?: number): number | undefined {
    const s = this.solver;
    if (!this.q || this.q.pos !== pos) {
      // keep memory in check on a phone: start the table afresh when it grows very large
      if (s.tt.size > DDSession.MAX_TABLE) s.tt.clear();
      s.load(pos);
      const total = Math.max(...SEATS.map((_, i) => s.cardsLeft(i)));
      this.q = { pos, turn: SEATS.indexOf(pos.turn), lo: 0, hi: total, guess };
    }
    const q = this.q;
    s.limit = s.nodes + nodes;
    try {
      while (q.lo < q.hi) {
        // a good guess first (usually the answer), then the step above it; else halve the range
        let mid = Math.ceil((q.lo + q.hi) / 2);
        if (q.guess !== undefined) {
          if (q.guess > q.lo && q.guess <= q.hi) mid = q.guess;
          else if (q.guess === q.lo) mid = q.lo + 1;
          else if (q.guess > q.hi) mid = q.hi;
        }
        if (s.search(q.turn, mid - 1, mid) >= mid) q.lo = mid;
        else q.hi = mid - 1;
      }
    } catch (e) {
      if (!(e instanceof OutOfBudget)) throw e;
      // the search was cut mid-trick: put the position back as it was
      s.load(pos);
      return undefined;
    }
    this.q = null;
    return q.lo;
  }

  /** Solve to the end, however long it takes. */
  solve(pos: DDPosition, guess?: number): number {
    for (;;) {
      const v = this.tricks(pos, 1e9, guess);
      if (v !== undefined) return v;
    }
  }
}

/** Positions solved between stops, about 15 ms on a laptop and a few times that on a phone. */
const SLICE_NODES = 20_000;

/**
 * ddTricks that stops every SLICE_NODES positions, so it can be run in slices (see slice.ts) without freezing
 * the screen. Null if it needs more than `limit` positions, as ddTricks.
 */
export function* solveSliced(pos: DDPosition, limit: number): Generator<void, number | null, void> {
  const dd = new DDSession(pos.trump, pos.declarer);
  for (;;) {
    const left = limit - dd.nodes;
    if (left <= 0) return null;
    const v = dd.tricks(pos, Math.min(SLICE_NODES, left));
    if (v !== undefined) return v;
    yield;
  }
}
