/**
 * Double-dummy solver: with all four hands visible, how many tricks can declarer's side take
 * from this position with best play by everyone?
 *
 * Technique (standard for DD solvers, kept small):
 * - alpha-beta with null-window probes and a binary search on the trick count
 * - transposition table at trick boundaries keyed by RELATIVE ranks (once the ace is gone, the king plays like the ace)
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
  tt = new Map<string, number>(); // key -> (lower << 4) | upper
  nodes = 0;
  /** scratch buffer for building TT keys without allocating */
  private keyBuf: number[] = new Array(13).fill(0);
  /** saved trick per depth, so finishing a trick in the search allocates nothing */
  private saved = new Int32Array(14 * 12);

  constructor(
    readonly trump: number,
    readonly declSide: number,
    readonly limit: number,
  ) {}

  cardsLeft(seat: number) {
    let n = 0;
    for (let s = 0; s < 4; s++) n += popcount(this.m[seat * 4 + s]);
    return n;
  }

  key(leader: number): string {
    const parts = this.keyBuf;
    parts[0] = leader;
    for (let s = 0; s < 4; s++) {
      const all = this.m[s] | this.m[4 + s] | this.m[8 + s] | this.m[12 + s];
      let code = 0;
      let len = 0;
      for (let r = 12; r >= 0; r--) {
        const bit = 1 << r;
        if (!(all & bit)) continue;
        const holder = this.m[s] & bit ? 0 : this.m[4 + s] & bit ? 1 : this.m[8 + s] & bit ? 2 : 3;
        code = code * 4 + holder;
        len++;
      }
      parts[1 + s * 3] = len;
      parts[2 + s * 3] = code & 0x1fff;
      parts[3 + s * 3] = Math.floor(code / 0x2000);
    }
    return String.fromCharCode.apply(null, parts);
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
  quickTricks(leader: number): number {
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
        if (mine & bit) k++;
        else break;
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

  /** Declarer-side tricks from here, as a fail-soft alpha-beta value. */
  search(turn: number, alpha: number, beta: number): number {
    if (++this.nodes > this.limit) throw new OutOfBudget();
    let ttKey = '';
    let remaining = 0;
    if (this.tLen === 0) {
      remaining = this.cardsLeft(turn);
      if (remaining === 0) return 0;
      if (alpha >= remaining) return remaining;
      if (beta <= 0) return 0;
      // quick-trick bounds for the side on lead
      const qt = Math.min(remaining, this.quickTricks(turn));
      if ((turn & 1) === this.declSide) {
        if (qt >= beta) return qt;
      } else if (remaining - qt <= alpha) return remaining - qt;
      ttKey = this.key(turn);
      const b = this.tt.get(ttKey);
      if (b !== undefined) {
        const lo = b >> 4;
        const hi = b & 15;
        if (lo === hi || lo >= beta) return lo;
        if (hi <= alpha) return hi;
        if (lo > alpha) alpha = lo;
        if (hi < beta) beta = hi;
      }
    }
    const a0 = alpha;
    const b0 = beta;
    const maximizing = (turn & 1) === this.declSide;
    let best = maximizing ? -1 : 99;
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
      if (this.tLen === 4) {
        const winner = this.tSeat[this.winning()];
        const won = (winner & 1) === this.declSide ? 1 : 0;
        const base = (12 - this.cardsLeft(turn)) * 12; // one slot per trick depth
        for (let i = 0; i < 4; i++) {
          this.saved[base + i] = this.tSeat[i];
          this.saved[base + 4 + i] = this.tSuit[i];
          this.saved[base + 8 + i] = this.tRank[i];
        }
        this.tLen = 0;
        v = won + this.search(winner, alpha - won, beta - won);
        for (let i = 0; i < 4; i++) {
          this.tSeat[i] = this.saved[base + i];
          this.tSuit[i] = this.saved[base + 4 + i];
          this.tRank[i] = this.saved[base + 8 + i];
        }
        this.tLen = 4;
      } else v = this.search((turn + 1) % 4, alpha, beta);
      this.tLen--;
      this.m[idx] |= 1 << rank;
      if (maximizing) {
        if (v > best) best = v;
        if (best > alpha) alpha = best;
      } else {
        if (v < best) best = v;
        if (best < beta) beta = best;
      }
      if (alpha >= beta) break;
    }
    if (ttKey) {
      const old = this.tt.get(ttKey);
      let lo = old !== undefined ? old >> 4 : 0;
      let hi = old !== undefined ? old & 15 : remaining;
      if (best <= a0) hi = Math.min(hi, best);
      else if (best >= b0) lo = Math.max(lo, best);
      else lo = hi = best;
      this.tt.set(ttKey, (lo << 4) | hi);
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
  SEATS.forEach((seat, i) => {
    for (const c of pos.hands[seat]) s.m[i * 4 + suitIndex(c.suit)] |= 1 << (c.rank - 2);
  });
  pos.trick.forEach((t, i) => {
    s.tSeat[i] = SEATS.indexOf(t.seat);
    s.tSuit[i] = suitIndex(t.card.suit);
    s.tRank[i] = t.card.rank - 2;
  });
  s.tLen = pos.trick.length;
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
