/**
 * The auction: whose turn it is, which calls are legal, when bidding ends, and who declares.
 * Plus robot bidders that follow the SAYC taught in the lessons.
 *
 * Calls are strings: 'P' (pass), 'X' (double), 'XX' (redouble), or a bid like '1C', '3NT'.
 */
import { type Hand, type Seat, type Strain, type Suit, SUITS, ACE, KING, hcp, lengths, isBalanced, hasStopper, partnerOf, sideOf } from './cards';
import { t, suitWord, type Key } from '../i18n';
import { openingBid, respondTo1NT, respondToMajor, directAction, supportPoints, goodSuit, overcallQuality, acolNotrumpRebid, type BiddingSystem } from './bidding';

export type { BiddingSystem } from './bidding';

export type Call = string;

export interface Auction {
  dealer: Seat;
  calls: Call[];
}

/** Clockwise from North. */
const ORDER: Seat[] = ['N', 'E', 'S', 'W'];
const STRAIN_ORDER: Strain[] = ['C', 'D', 'H', 'S', 'NT'];

export interface Bid {
  level: number;
  strain: Strain;
}

export function parseBid(call: Call): Bid | null {
  const m = /^([1-7])(C|D|H|S|NT)$/.exec(call);
  return m ? { level: Number(m[1]), strain: m[2] as Strain } : null;
}

const rank = (b: Bid) => (b.level - 1) * 5 + STRAIN_ORDER.indexOf(b.strain);
const bidOf = (level: number, strain: Strain): Call => `${level}${strain}`;

export const seatAt = (a: Auction, i: number): Seat => ORDER[(ORDER.indexOf(a.dealer) + i) % 4];
export const toCall = (a: Auction): Seat => seatAt(a, a.calls.length);

interface Entry {
  call: Call;
  seat: Seat;
  i: number;
}
const entries = (a: Auction): Entry[] => a.calls.map((call, i) => ({ call, seat: seatAt(a, i), i }));

function lastBid(a: Auction): (Entry & Bid) | null {
  for (let i = a.calls.length - 1; i >= 0; i--) {
    const b = parseBid(a.calls[i]);
    if (b) return { ...b, call: a.calls[i], seat: seatAt(a, i), i };
  }
  return null;
}

/** 0 = undoubled, 1 = doubled, 2 = redoubled, for the current last bid. */
function doubling(a: Auction): 0 | 1 | 2 {
  const lb = lastBid(a);
  if (!lb) return 0;
  const after = a.calls.slice(lb.i + 1);
  return after.includes('XX') ? 2 : after.includes('X') ? 1 : 0;
}

export function legalCalls(a: Auction): Call[] {
  if (auctionOver(a)) return [];
  const lb = lastBid(a);
  const me = toCall(a);
  const out: Call[] = ['P'];
  const theirs = !!lb && sideOf(lb.seat) !== sideOf(me);
  const d = doubling(a);
  if (lb && theirs && d === 0) out.push('X');
  if (lb && !theirs && d === 1) out.push('XX');
  for (let level = 1; level <= 7; level++)
    for (const strain of STRAIN_ORDER) if (!lb || rank({ level, strain }) > rank(lb)) out.push(bidOf(level, strain));
  return out;
}

/** Over after four opening passes, or three passes following any bid. */
export function auctionOver(a: Auction): boolean {
  const n = a.calls.length;
  if (n >= 4 && a.calls.every((c) => c === 'P')) return true;
  return !!lastBid(a) && n >= 4 && a.calls.slice(-3).every((c) => c === 'P');
}

export interface Contract {
  level: number;
  strain: Strain;
  doubled: 0 | 1 | 2;
  declarer: Seat;
}

/** The final contract, or null if everyone passed. Declarer is the first of the side to name the strain. */
export function contractOf(a: Auction): Contract | null {
  const lb = lastBid(a);
  if (!lb) return null;
  const side = sideOf(lb.seat);
  const first = entries(a).find((e) => sideOf(e.seat) === side && parseBid(e.call)?.strain === lb.strain)!;
  return { level: lb.level, strain: lb.strain, doubled: doubling(a), declarer: first.seat };
}

// ---------------------------------------------------------------- what a player has shown

interface Shown {
  min: number;
  max: number;
  /** suit lengths shown (at least) */
  len: Record<Suit, number>;
  /** showed a balanced hand */
  nt: boolean;
  /** asked a question (Stayman) rather than naming a suit */
  asked?: boolean;
}

const MAJOR = (s: Strain): s is 'H' | 'S' => s === 'H' || s === 'S';

/** A weak two opening: 2D, 2H or 2S (2C is strong). */
const weakTwo = (call: Call) => call === '2D' || call === '2H' || call === '2S';

/** Game level for a strain. */
const GAME: Record<Strain, number> = { NT: 3, S: 4, H: 4, D: 5, C: 5 };

/** The lowest level at which `strain` can be bid after the calls in `before`. */
function cheapestLevel(before: Entry[], strain: Strain): number {
  let last: Bid | null = null;
  for (const x of before) last = parseBid(x.call) ?? last;
  let level = 1;
  while (last && rank({ level, strain }) <= rank(last)) level++;
  return level;
}

/** A takeout double: the doubler's side had not acted, and it doubles an opponent's suit bid at the 1-4 level. */
function isTakeoutX(all: Entry[], e: Entry): boolean {
  if (e.call !== 'X') return false;
  const before = all.slice(0, e.i);
  if (before.some((x) => sideOf(x.seat) === sideOf(e.seat) && x.call !== 'P')) return false;
  const bids = before.filter((x) => parseBid(x.call));
  const last = bids.length ? parseBid(bids[bids.length - 1].call)! : null;
  return !!last && sideOf(bids[0].seat) !== sideOf(e.seat) && last.strain !== 'NT' && last.level <= 4;
}

/** Responder's double of a suit overcall (through 2S) after partner opened one of a suit: negative, showing the unbid majors. */
function isNegativeX(all: Entry[], e: Entry): boolean {
  if (e.call !== 'X') return false;
  const acts = all.slice(0, e.i).filter((x) => x.call !== 'P');
  if (acts.length !== 2) return false;
  const [o, v] = acts;
  const ob = parseBid(o.call);
  const vb = parseBid(v.call);
  if (!ob || !vb || o.seat !== partnerOf(e.seat) || v.i !== e.i - 1) return false;
  return ob.level === 1 && ob.strain !== 'NT' && vb.strain !== 'NT' && rank(vb) <= rank({ level: 2, strain: 'S' });
}

/** The suits an unbid major would be found in after a negative double. */
function negativeSuits(all: Entry[], e: Entry): Suit[] {
  const named = all.slice(0, e.i).map((x) => parseBid(x.call)?.strain);
  const majors = (['S', 'H'] as Suit[]).filter((s) => !named.includes(s));
  return majors.length ? majors : SUITS.filter((s) => !named.includes(s));
}

/**
 * A two-suited overcall straight over their one-level suit opening: the cuebid (Michaels) or the jump to 2NT (Unusual).
 * Returns the suits it promises five of: both majors over a minor, the other major (plus an unnamed minor) over a major,
 * and the two lowest unbid suits for 2NT. Null for any other call.
 */
function twoSuiter(all: Entry[], e: Entry): Suit[] | null {
  const b = parseBid(e.call);
  if (!b || b.level !== 2) return null;
  const acts = all.slice(0, e.i).filter((x) => x.call !== 'P');
  if (acts.length !== 1 || acts[0].i !== e.i - 1) return null;
  const o = parseBid(acts[0].call);
  if (!o || o.level !== 1 || o.strain === 'NT') return null;
  if (b.strain === o.strain) return MAJOR(o.strain) ? [o.strain === 'H' ? 'S' : 'H'] : ['S', 'H'];
  if (b.strain === 'NT') return (['C', 'D', 'H'] as Suit[]).filter((s) => s !== o.strain).slice(0, 2);
  return null;
}

/** A double that is for penalty: not a takeout double and not a negative double. */
const isPenaltyX = (all: Entry[], e: Entry) => e.call === 'X' && !isTakeoutX(all, e) && !isNegativeX(all, e);

/**
 * Our strong notrump that Stayman and transfers apply over at the three level: a 2NT opening, or 2C - 2D - 2NT,
 * with the opponents silent throughout. Returns that 2NT bid and the points it promises at least.
 */
function strongNT(all: Entry[], side: 'NS' | 'EW', acol: boolean): { base: Entry; min: number } | null {
  if (all.some((x) => sideOf(x.seat) !== side && x.call !== 'P')) return null;
  const ours = all.filter((x) => x.call !== 'P');
  if (ours[0]?.call === '2NT') return { base: ours[0], min: 20 };
  if (ours[0]?.call === '2C' && ours[1]?.call === '2D' && ours[2]?.call === '2NT') return { base: ours[2], min: acol ? 23 : 22 };
  return null;
}

/** Blackwood: 4NT after a suit bid by the asker's side, or after 1M - 2NT (Jacoby; not in Acol). Otherwise 4NT over our notrump is quantitative. */
function isBlackwood(all: Entry[], e: Entry, system: BiddingSystem = 'standard'): boolean {
  if (e.call !== '4NT') return false;
  const ours = all.slice(0, e.i).filter((x) => sideOf(x.seat) === sideOf(e.seat) && parseBid(x.call));
  if (!ours.length) return false;
  const opened = ours[0] === all.find((x) => parseBid(x.call));
  const jacoby = system === 'standard' && opened && (ours[0].call === '1H' || ours[0].call === '1S') && ours[1]?.call === '2NT';
  return jacoby || parseBid(ours[ours.length - 1].call)!.strain !== 'NT';
}

/** What `seat` has told their partner so far. */
function shownBy(a: Auction, seat: Seat, system: BiddingSystem = 'standard'): Shown {
  const acol = system === 'acol';
  // Acol's 1NT is 3 points weaker (12-14), so responder's ranges over it are 3 points higher
  const off = acol ? 3 : 0;
  const sh: Shown = { min: 0, max: 37, len: { S: 0, H: 0, D: 0, C: 0 }, nt: false };
  const all = entries(a);
  const partner = partnerOf(seat);
  const atLeast = (n: number) => (sh.min = Math.max(sh.min, n));
  const atMost = (n: number) => (sh.max = Math.min(sh.max, n));
  const range = (lo: number, hi: number) => ([sh.min, sh.max] = [lo, hi]);
  const suit = (s: Suit, n: number) => (sh.len[s] = Math.max(sh.len[s], n));
  for (const e of all.filter((x) => x.seat === seat)) {
    const before = all.slice(0, e.i);
    const bidsBefore = before.filter((x) => parseBid(x.call));
    const firstBid = bidsBefore[0];
    const partnerBids = before.filter((x) => x.seat === partner && parseBid(x.call));
    const partnerActs = before.filter((x) => x.seat === partner && x.call !== 'P');
    const myBids = before.filter((x) => x.seat === seat && x.call !== 'P');
    const oppStrains = bidsBefore.filter((x) => sideOf(x.seat) !== sideOf(seat)).map((x) => parseBid(x.call)!.strain);
    const b = parseBid(e.call);
    // pass-out seat (one bid, then two passes): actions are about 3 points lighter
    const balancing = bidsBefore.length === 1 && e.i >= 3 && before[e.i - 1].call === 'P' && before[e.i - 2].call === 'P';
    const lighter = () => {
      if (balancing) range(Math.max(0, sh.min - 3), sh.max - 3);
    };
    if (e.call === 'P') {
      // a pass limits the hand: no opening (at most 11), or no answer to partner's one-level opening in a quiet auction
      const acts = before.filter((x) => x.call !== 'P');
      if (!acts.length) atMost(11);
      else if (acts.length === 1 && acts[0].seat === partner && before[e.i - 1]?.call === 'P') {
        const o = parseBid(acts[0].call);
        if (o?.level === 1) atMost(o.strain === 'NT' ? 7 + off : 5);
      }
      continue;
    }
    if (e.call === 'X') {
      if (isNegativeX(all, e)) {
        atLeast(bidsBefore[bidsBefore.length - 1].call[0] === '1' ? 6 : 8);
        negativeSuits(all, e).forEach((s) => suit(s, 4));
      }
      if (isTakeoutX(all, e)) {
        atLeast(12);
        lighter();
        SUITS.forEach((s) => !oppStrains.includes(s) && suit(s, 3));
      }
      continue;
    }
    if (!b) continue;
    // Michaels or the Unusual 2NT: five cards in each of two suits
    const two = twoSuiter(all, e);
    if (two) {
      range(8, 16);
      two.forEach((s) => suit(s, 5));
      continue;
    }
    // Stayman, transfers and their answers over our 2NT say little about strength beyond the 2NT itself
    const ladder = strongNT(all, sideOf(seat), acol);
    if (ladder && e.i > ladder.base.i) {
      const mineAfter = myBids.filter((x) => x.i > ladder.base.i).length;
      const opener = ladder.base.seat === seat;
      if (!opener && mineAfter === 0) {
        if (b.level === 3 && (b.strain === 'D' || b.strain === 'H')) suit(b.strain === 'D' ? 'H' : 'S', 5);
        else atLeast(Math.max(0, 25 - ladder.min));
        if (b.level === 3 && b.strain === 'C') sh.asked = true;
      } else if (opener && mineAfter === 0 && partnerBids[partnerBids.length - 1]?.call === '3C' && (b.strain === 'H' || b.strain === 'S')) suit(b.strain, 4);
      else if (!opener && b.level === 4 && (b.strain === 'H' || b.strain === 'S')) suit(b.strain, Math.max(4, sh.len[b.strain] + 1));
      continue;
    }
    // answering partner's takeout double: forced to bid, so a cheapest-level suit shows 0-8
    const px = partnerActs.length === 1 && isTakeoutX(all, partnerActs[0]) ? partnerActs[0] : null;
    if (px && !myBids.length) {
      const free = before.some((x) => x.i > px.i && parseBid(x.call));
      if (b.strain === 'NT') {
        sh.nt = true;
        if (b.level === 1) range(6, 10);
        else if (b.level === 2) range(11, 12);
        else range(13, 16);
      } else if (oppStrains.includes(b.strain)) atLeast(12); // cuebid
      else {
        suit(b.strain, 4);
        const jumped = b.level > cheapestLevel(before, b.strain);
        if (free) range(6, 10);
        else if (!jumped) range(0, 8); // forced, even when the cheapest level is already game
        else if (b.level >= GAME[b.strain]) atLeast(10);
        else range(9, 11);
      }
      continue;
    }
    const pFirst = partnerBids[0] ? parseBid(partnerBids[0].call)! : null;
    if (!firstBid) {
      // opening
      if (b.strain === 'NT') {
        sh.nt = true;
        if (b.level === 1) [sh.min, sh.max] = acol ? [12, 14] : [15, 17];
        else if (b.level === 2) [sh.min, sh.max] = acol ? [20, 22] : [20, 21];
      } else if (b.level === 1) {
        [sh.min, sh.max] = acol ? [12, 22] : [12, 21];
        suit(b.strain, acol ? 4 : MAJOR(b.strain) ? 5 : 3);
      } else if (b.level === 2 && b.strain === 'C') atLeast(acol ? 23 : 22);
      else {
        [sh.min, sh.max] = [5, 10];
        suit(b.strain as Suit, b.level === 2 ? 6 : 7);
      }
      continue;
    }
    if (!myBids.length && !partnerBids.length && sideOf(firstBid.seat) !== sideOf(seat)) {
      // an overcall of their opening
      const open = parseBid(firstBid.call)!;
      if (b.strain === 'NT') {
        sh.nt = true;
        [sh.min, sh.max] = [15, 18];
      } else {
        [sh.min, sh.max] = open.strain === 'NT' ? [8, 16] : open.level >= 2 ? [12, 18] : b.level === 1 ? [8, 16] : [11, 16];
        suit(b.strain, 5);
      }
      lighter();
      continue;
    }
    // advancing partner's overcall with a cuebid of their suit: a raise with 10 or more
    const pOver = partnerActs.length === 1 && partnerBids.length === 1 && sideOf(firstBid.seat) !== sideOf(seat) && partnerBids[0].i > firstBid.i ? parseBid(partnerBids[0].call)! : null;
    if (!myBids.length && pOver && pOver.strain !== 'NT' && b.strain !== 'NT' && oppStrains.includes(b.strain) && !twoSuiter(all, partnerBids[0])) {
      atLeast(10);
      suit(pOver.strain as Suit, 3);
      continue;
    }
    // (only the first chance: a hand that passed partner's opening and bids later is not answering it)
    const passedOpening = before.some((x) => x.seat === seat && x.i > (partnerBids[0]?.i ?? Infinity));
    if (!myBids.length && pFirst && partnerBids[0].i === firstBid.i && !passedOpening) {
      // first response to partner's opening
      if (pFirst.level === 1 && pFirst.strain === 'NT') {
        if (b.level === 2 && b.strain === 'C') atLeast(8 + off);
        else if (b.level === 2 && (b.strain === 'D' || b.strain === 'H')) suit(b.strain === 'D' ? 'H' : 'S', 5);
        else if (b.level === 2 && b.strain === 'S') atMost(7 + off); // puppet to 3C: a weak hand with a long minor
        else if (b.strain === 'NT') {
          sh.nt = true;
          atLeast((b.level === 2 ? 8 : b.level === 3 ? 10 : 16) + off);
        } else {
          atLeast(10 + off);
          suit(b.strain as Suit, 5);
        }
        continue;
      }
      if (pFirst.level === 2 && pFirst.strain === 'C') continue; // 2D waiting
      if (weakTwo(partnerBids[0].call) && b.strain === pFirst.strain) {
        // raising partner's weak two: below game it is preemptive (the Law of Total Tricks), not an invitation
        suit(b.strain as Suit, 3);
        if (b.level < GAME[b.strain]) range(0, 13);
        continue;
      }
      if (weakTwo(partnerBids[0].call) && b.strain !== 'NT' && b.strain !== pFirst.strain && b.level < GAME[b.strain]) {
        // a new suit over partner's weak two: forcing, a good five-card suit and real values
        atLeast(14);
        suit(b.strain, 5);
        continue;
      }
      if (b.strain === pFirst.strain) {
        atLeast(b.level - pFirst.level === 1 ? 6 : 10);
        suit(b.strain as Suit, b.level - pFirst.level === 1 && !acol ? 3 : 4);
      } else if (b.strain === 'NT') {
        sh.nt = true;
        if (acol) {
          // 1NT 6-9, 2NT 10-12, 3NT 13-15, all denying four-card support
          if (b.level === 1) range(6, 9);
          else if (b.level === 2) range(10, 12);
          else range(13, 15);
        } else if (b.level === 2 && MAJOR(pFirst.strain)) {
          atLeast(13);
          suit(pFirst.strain as Suit, 4); // Jacoby 2NT
        } else atLeast(b.level === 1 ? 6 : 13);
      } else {
        atLeast(b.level === 1 ? 6 : acol ? 9 : 10);
        // a strong jump shift needs an unpassed hand and a quiet auction; otherwise a jump is just a long suit
        const passedHand = before.some((x) => x.seat === seat && x.i < firstBid.i);
        if (b.level > cheapestLevel(before, b.strain) && !passedHand && !oppStrains.length) atLeast(17);
        else if (b.level > cheapestLevel(before, b.strain)) {
          suit(b.strain, 6);
          range(6, 10);
        }
        suit(b.strain, 4);
      }
      continue;
    }
    // 2C - 2D - a suit: opener's long suit, five or more
    if (firstBid.seat === seat && myBids.length === 1 && myBids[0].call === '2C' && partnerBids[partnerBids.length - 1]?.call === '2D' && partnerBids.length === 1 && b.strain !== 'NT') {
      suit(b.strain, 5);
      continue;
    }
    // transfer completions and Stayman replies after our own 1NT
    const pLast = partnerBids[partnerBids.length - 1];
    const myFirst = myBids[0] ? parseBid(myBids[0].call) : null;
    if (myFirst?.level === 1 && myFirst.strain === 'NT' && myBids.length === 1 && pLast) {
      const pc = parseBid(pLast.call)!;
      if (pc.level === 2 && (pc.strain === 'D' || pc.strain === 'H' || pc.strain === 'S')) continue; // completing a transfer or the puppet
      if (pc.level === 2 && pc.strain === 'C') {
        if (b.strain === 'H' || b.strain === 'S') suit(b.strain, 4);
        continue;
      }
    }
    // responder's rebid after partner's 1NT and our own Stayman, transfer or puppet
    if (pFirst?.level === 1 && pFirst.strain === 'NT' && partnerBids[0].i === firstBid.i && myBids.length === 1 && myFirst?.level === 2) {
      const reply = pLast && pLast.i > myBids[0].i ? parseBid(pLast.call)?.strain : undefined;
      const invite = () => (b.level === 2 ? range(8 + off, 9 + off) : atLeast(10 + off));
      if (myFirst.strain === 'S') {
        atMost(7 + off); // the sign-off in a minor
        if (b.strain !== 'NT') suit(b.strain, 6);
        continue;
      }
      if (myFirst.strain === 'C' && b.strain === 'NT') {
        // Stayman, then notrump: no fit in the major partner showed, so I hold the other one
        sh.nt = true;
        invite();
        if (reply === 'H') suit('S', 4);
        if (reply === 'S') suit('H', 4);
        continue;
      }
      if (myFirst.strain === 'D' || myFirst.strain === 'H') {
        const m: Suit = myFirst.strain === 'D' ? 'H' : 'S';
        if (b.strain === 'NT') {
          sh.nt = true;
          invite(); // exactly five in the major: partner picks notrump or the major
          continue;
        }
        if (b.strain === m) {
          suit(m, 6);
          atLeast((b.level >= 4 ? 10 : 8) + off);
          continue;
        }
      }
    }
    // opener's rebid after 1x - 1y, uncontested (after a raise, 1NT or a forcing two-level response the general rules apply)
    const oppBid = before.some((x) => sideOf(x.seat) !== sideOf(seat) && parseBid(x.call));
    if (firstBid.seat === seat && myBids.length === 1 && pLast && !oppBid) {
      const o = parseBid(firstBid.call)!;
      const pl = parseBid(pLast.call)!;
      // answers to Jacoby 2NT: 3M 18+, 3NT 15-17, 4M a minimum, and a new suit at the three level shows shortness there
      if (!acol && o.level === 1 && MAJOR(o.strain) && pLast.call === '2NT' && partnerBids.length === 1) {
        if (b.strain === o.strain) b.level === 3 ? atLeast(18) : atMost(14);
        else if (b.strain === 'NT') range(15, 17);
        continue;
      }
      // 1x - 1NT - 3x: a jump in opener's own suit shows 16-18, as it does after a new suit
      if (o.level === 1 && o.strain !== 'NT' && pl.level === 1 && pl.strain === 'NT' && b.strain === o.strain && b.level === 3) {
        suit(o.strain, 6);
        range(16, 18);
        continue;
      }
      if (o.level === 1 && o.strain !== 'NT' && pl.level === 1 && pl.strain !== 'NT' && pl.strain !== o.strain) {
        const jump = b.level - cheapestLevel(before, b.strain);
        if (b.strain === 'NT') {
          sh.nt = true;
          if (acol) {
            // a balanced 12-14 opens 1NT, so these show 15-17, 17-18 and 19
            if (b.level === 1) range(15, 17);
            else if (b.level === 2) range(17, 18);
            else range(19, 19);
          } else if (b.level === 1) range(12, 14);
          else if (b.level === 2) {
            if (jump) range(18, 19);
            else range(12, 14);
          } else if (pl.level === 1) range(18, 21);
        } else if (b.strain === o.strain) {
          suit(o.strain, acol ? 5 : 6);
          if (jump) range(16, 18);
          else atMost(16);
        } else if (b.strain === pl.strain) {
          suit(b.strain, 4);
          if (jump >= 2) atLeast(19);
          else if (jump === 1) range(16, 18);
          else atMost(16);
        } else {
          suit(b.strain, 4);
          if (jump) atLeast(19); // jump shift
          else if (pl.level === 1 && b.level === 2 && STRAIN_ORDER.indexOf(b.strain) > STRAIN_ORDER.indexOf(o.strain)) atLeast(17); // reverse
        }
        continue;
      }
    }
    if (b.strain === 'NT') sh.nt = true;
    else suit(b.strain, sh.len[b.strain] >= 4 ? sh.len[b.strain] + 1 : 4);
    // an uncontested raise of partner's strain to just short of game (an invitation), or to game,
    // says how many points we hold between us
    const partnerNamed = b.strain === 'NT' ? partnerBids.length > 0 : partnerBids.some((x) => parseBid(x.call)!.strain === b.strain);
    if (!oppBid && partnerNamed && b.level >= Math.min(3, GAME[b.strain] - 1) && b.level < 6) {
      const pMin = shownBy({ dealer: a.dealer, calls: a.calls.slice(0, e.i) }, partner, system).min;
      atLeast(b.level >= GAME[b.strain] ? 24 - pMin : 22 - pMin);
    }
  }
  if (sh.nt) SUITS.forEach((s) => suit(s, 2));
  if (sh.max < sh.min) sh.max = sh.min;
  return sh;
}

/**
 * The suits each player showed four or more cards in, read the way the robots read calls (so Stayman and
 * transfers count for the suit they show, not the one they name). Longest first. Used for the opening lead.
 */
export function suitsShown(a: Auction, system: BiddingSystem = 'standard'): Record<Seat, Suit[]> {
  const out = {} as Record<Seat, Suit[]>;
  for (const seat of ORDER) {
    const len = shownBy(a, seat, system).len;
    // a balanced notrump hand shows two of everything, which is no suit at all
    out[seat] = SUITS.filter((x) => len[x] >= 4).sort((x, y) => len[y] - len[x]);
  }
  return out;
}

// ---------------------------------------------------------------- robots

function respondToMinor(hand: Hand, minor: 'C' | 'D', system: BiddingSystem = 'standard'): Call {
  const p = hcp(hand);
  const L = lengths(hand);
  // Acol: 1NT 6-9, raises 6-9 and 10-12, 2NT 10-12
  const low = system === 'acol' ? 9 : 10;
  if (p < 6) return 'P';
  // longer diamonds first when the hand is strong enough to bid twice; otherwise majors up the line (spades first with five-five)
  if (minor === 'C' && p >= 12 && L.D >= 5 && L.D > Math.max(L.H, L.S)) return '1D';
  if (L.H >= 4 || L.S >= 4) return L.S > L.H || (L.S >= 5 && L.S === L.H) ? '1S' : '1H';
  if (minor === 'C' && L.D >= 4) return '1D';
  // game values with clubs over 1D: a forcing new suit rather than a limit raise
  if (p >= 13 && minor === 'D' && L.C >= 4) return '2C';
  if (L[minor] >= 5 && !isBalanced(hand)) return p <= low ? '2' + minor : p <= 12 ? '3' + minor : '3NT';
  if (p <= low) return '1NT';
  return p <= 12 ? '2NT' : '3NT';
}

function rebidAfter2C(hand: Hand): Call {
  const L = lengths(hand);
  if (isBalanced(hand)) return hcp(hand) >= 25 ? '3NT' : '2NT';
  const s = [...SUITS].sort((x, y) => L[y] - L[x])[0];
  return s === 'H' || s === 'S' ? '2' + s : '3' + s;
}

/** Levels at which each strain can be bid over `over`. */
const levelOver = (over: Bid) => (s: Strain) => {
  let l = 1;
  while (rank({ level: l, strain: s }) <= rank(over)) l++;
  return l;
};

/** Their opening, our side silent so far: overcall, double or pass. The pass-out seat acts with about 3 points less. */
function compete(hand: Hand, a: Auction, open: Bid): Call {
  const n = a.calls.length;
  const balancing = n >= 3 && a.calls[n - 1] === 'P' && a.calls[n - 2] === 'P' ? 3 : 0;
  const p = hcp(hand) + balancing;
  const L = lengths(hand);
  if (open.strain === 'NT') {
    if (open.level !== 1 || p < 8) return 'P';
    // natural two-level overcall: a good six-card suit, or 5-5 (bid the higher)
    const six = SUITS.filter((s) => L[s] >= 6 && goodSuit(hand, s)).sort((x, y) => L[y] - L[x])[0];
    if (six) return '2' + six;
    const fives = SUITS.filter((s) => L[s] >= 5);
    return fives.length >= 2 ? '2' + fives[0] : 'P';
  }
  if (open.level === 1) {
    const d = directAction(hand, open.strain, balancing).call;
    if (d !== 'P') return d;
    // too strong to pass: double first, bid again later
    if (p >= 17) return 'X';
    // two five-card suits: Michaels or the Unusual 2NT when the suits fit, otherwise overcall the higher one
    const two = SUITS.filter((s) => s !== open.strain && L[s] >= 5);
    if (two.length >= 2 && !balancing && p >= 8) {
      const has = (x: Suit[]) => x.every((s) => two.includes(s));
      const lowest = (['C', 'D', 'H'] as Suit[]).filter((s) => s !== open.strain).slice(0, 2);
      const other: Suit = open.strain === 'H' ? 'S' : 'H';
      if (MAJOR(open.strain) ? two.includes(other) : has(['S', 'H'])) return `2${open.strain}`;
      if (has(lowest)) return '2NT';
    }
    if (two.length >= 2 && p >= 10) return `${levelOver(open)(two[0])}${two[0]}`;
    return 'P';
  }
  if (open.level === 2 && open.strain === 'C') return 'P'; // strong and artificial
  // a weak two or a preempt: takeout double or natural action with opening values
  const theirs = open.strain;
  const need = open.level >= 4 ? 16 : open.level === 3 ? 14 : 13;
  const others = SUITS.filter((s) => s !== theirs);
  const level = levelOver(open);
  const short = L[theirs] <= 2;
  if (p >= need && short && others.every((s) => L[s] >= 3)) return 'X';
  if (isBalanced(hand) && hasStopper(hand, theirs)) {
    // the pass-out seat's extra points decide whether to act, never how high: 2NT or 3NT goes by the real count
    const real = hcp(hand);
    if (level('NT') === 2 && p >= 15) return real <= 18 ? '2NT' : '3NT';
    if (level('NT') === 3 && real >= 15 && real <= 20) return '3NT';
  }
  const s = others.filter((x) => L[x] >= 5 && goodSuit(hand, x) && level(x) <= 4).sort((x, y) => L[y] - L[x])[0];
  if (s && p >= need - 1 && (level(s) === open.level || L[s] >= 6)) return `${level(s)}${s}`;
  if (p >= need + 3 && short) return 'X';
  return 'P';
}

/**
 * They opened and responded (1x - pass - 1y, a raise, or 1NT) and our side has been silent:
 * a takeout double with support for the unbid suits, or a good long suit. Stays out above the two level.
 */
function competeLate(hand: Hand, a: Auction): Call {
  const bids = entries(a).filter((e) => parseBid(e.call));
  const lb = lastBid(a)!;
  if (bids.length !== 2 || lb.level > 2 || parseBid(bids[0].call)!.level !== 1 || a.calls.some((c) => c === 'X' || c === 'XX')) return 'P';
  const p = hcp(hand);
  const L = lengths(hand);
  const theirs = SUITS.filter((s) => bids.some((e) => parseBid(e.call)!.strain === s));
  const unbid = SUITS.filter((s) => !theirs.includes(s));
  const level = levelOver(lb);
  const s = unbid.filter((x) => overcallQuality(hand, x, level(x))).sort((x, y) => L[y] - L[x])[0];
  if (s && ((level(s) === 1 && p >= 8) || (level(s) === 2 && p >= 11 && (L[s] >= 6 || p >= 13)))) return `${level(s)}${s}`;
  const shape = unbid.every((x) => L[x] >= (unbid.length === 2 ? 4 : 3)) && theirs.every((x) => L[x] <= (theirs.length === 2 ? 3 : 2));
  if (lb.strain !== 'NT' && shape && p >= (lb.level === 1 ? 12 : 13)) return 'X';
  return 'P';
}

/** Partner showed two suits (Michaels or the Unusual 2NT): choose between them. With no liking for the major, 3C asks for the minor. */
function advanceTwoSuiter(hand: Hand, a: Auction, suits: Suit[], legal: Call[]): Call {
  const L = lengths(hand);
  const level = levelOver(lastBid(a)!);
  const take = (c: Call) => (legal.includes(c) ? c : 'P');
  if (suits.length === 1) {
    // the other major and an unnamed minor
    const m = suits[0];
    if (L[m] >= 3 || (L[m] === 2 && L.C <= 3 && L.D <= 3)) return take(bidOf(L[m] >= 3 && supportPoints(hand, m) >= 14 ? Math.max(4, level(m)) : level(m), m));
    return take(bidOf(level('C'), 'C'));
  }
  const s = [...suits].sort((x, y) => L[y] - L[x] || Number(MAJOR(y)) - Number(MAJOR(x)) || SUITS.indexOf(y) - SUITS.indexOf(x))[0];
  const game = MAJOR(s) && L[s] >= 3 && supportPoints(hand, s) >= 14;
  return take(bidOf(game ? Math.max(4, level(s)) : level(s), s));
}

/** Partner's negative double, RHO passed: opener must answer. A four-card major partner showed, notrump with their suit stopped, or a suit of our own. */
function answerNegativeX(hand: Hand, a: Auction, mine: Suit, shown: Suit[], theirs: Suit, legal: Call[]): Call {
  const p = hcp(hand);
  const L = lengths(hand);
  const level = levelOver(lastBid(a)!);
  const take = (l: number, s: Strain) => (legal.includes(bidOf(l, s)) ? bidOf(l, s) : null);
  const fit = shown.filter((s) => s !== mine && L[s] >= 4).sort((x, y) => L[y] - L[x])[0];
  if (fit) {
    const c = take(p >= 19 ? Math.max(GAME[fit], level(fit)) : p >= 16 ? level(fit) + 1 : level(fit), fit) ?? take(level(fit), fit);
    if (c) return c;
  }
  if (isBalanced(hand) && hasStopper(hand, theirs)) {
    const c = p >= 18 ? take(Math.max(2, level('NT')) + (level('NT') === 1 ? 0 : 0), 'NT') ?? take(3, 'NT') : take(level('NT'), 'NT');
    if (c && (p >= 18 || level('NT') <= 2)) return c;
  }
  if (L[mine] >= 6) return take(p >= 16 ? level(mine) + 1 : level(mine), mine) ?? 'P';
  const second = SUITS.filter((s) => s !== mine && s !== theirs && L[s] >= 4 && (level(s) <= 2 && (rank({ level: level(s), strain: s }) < rank({ level: 2, strain: mine }) || p >= 16)))[0];
  if (second) return take(level(second), second) ?? 'P';
  if (L[mine] >= 5) return take(level(mine), mine) ?? 'P';
  if (hasStopper(hand, theirs)) return take(level('NT'), 'NT') ?? 'P';
  const best = shown.filter((s) => s !== mine).sort((x, y) => L[y] - L[x])[0] ?? mine;
  return take(level(best), best) ?? take(level(mine), mine) ?? 'P';
}

/**
 * Stayman and transfers over our 2NT (opened, or rebid after 2C - 2D). Null when this isn't such an auction.
 * `min` is what the 2NT promised, so game needs 25 - min and slam 33 - min from the other hand.
 */
function overStrongNT(hand: Hand, all: Entry[], seat: Seat, legal: Call[], acol: boolean): Call | null {
  const ctx = strongNT(all, sideOf(seat), acol);
  if (!ctx) return null;
  const seq = all.filter((x) => x.i > ctx.base.i && x.call !== 'P');
  const p = hcp(hand);
  const L = lengths(hand);
  const take = (c: Call) => (legal.includes(c) ? c : 'P');
  const game = ctx.min === 20 ? (acol ? 4 : 5) : 25 - ctx.min;
  const slam = 33 - ctx.min;
  const flat = Object.values(L).sort().join('') === '3334';
  if (ctx.base.seat !== seat) {
    // responder
    if (seq.length === 0) {
      const five = L.S >= 5 && L.S >= L.H ? 'S' : L.H >= 5 ? 'H' : null;
      if (five) return take(five === 'S' ? '3H' : '3D');
      if (p >= game && (L.S === 4 || L.H === 4) && !flat) return take('3C');
      if (p >= slam) return take('6NT');
      if (p >= slam - 2) return take('4NT');
      return p >= game ? take('3NT') : 'P';
    }
    if (seq.length === 2) {
      const mine = seq[0].call;
      const reply = parseBid(seq[1].call)!.strain;
      if (mine === '3D' || mine === '3H') {
        const m: Suit = mine === '3D' ? 'H' : 'S';
        if (p < game) return 'P';
        if (L[m] >= 6) return take(p >= slam - 1 ? '4NT' : `4${m}`);
        return take(p >= slam ? '6NT' : '3NT');
      }
      if (mine === '3C') {
        if (reply !== 'NT' && reply !== 'D' && L[reply] >= 4) return take(p >= slam - 1 ? '4NT' : `4${reply}`);
        return take(p >= slam ? '6NT' : '3NT');
      }
    }
    return 'P';
  }
  // the 2NT bidder
  if (seq.length === 1) {
    const c = seq[0].call;
    if (c === '3C') return take(L.H >= 4 ? '3H' : L.S >= 4 ? '3S' : '3D');
    if (c === '3D') return take('3H');
    if (c === '3H') return take('3S');
    if (c === '4NT') return hcp(hand) > ctx.min ? take('6NT') : 'P';
    return 'P';
  }
  if (seq.length === 3 && seq[2].call === '3NT') {
    const first = seq[0].call;
    // a transfer then 3NT offers a choice: the major with three, else notrump
    if (first === '3D' && L.H >= 3) return take('4H');
    if (first === '3H' && L.S >= 3) return take('4S');
    // Stayman then 3NT over our 3H: partner has four spades
    if (first === '3C' && seq[1].call === '3H' && L.S >= 4) return take('4S');
  }
  return 'P';
}

/**
 * Partner has bid two suits and the next hand passed: with more cards in the first, go back to it
 * at the cheapest level rather than pass the second (a simple preference, promising nothing extra).
 */
function preference(hand: Hand, all: Entry[], seat: Seat, legal: Call[]): Call | null {
  const n = all.length;
  if (n < 2 || all[n - 1].call !== 'P') return null;
  const pe = all[n - 2];
  const pb = parseBid(pe.call);
  if (!pb || pb.strain === 'NT' || pb.level > 2 || all.some((e) => sideOf(e.seat) !== sideOf(seat) && e.call !== 'P')) return null;
  const pSuits = all.filter((e) => e.seat === pe.seat && parseBid(e.call) && parseBid(e.call)!.strain !== 'NT').map((e) => parseBid(e.call)!.strain as Suit);
  if (pSuits.length !== 2 || pSuits[0] === pSuits[1] || all.some((e) => e.seat === seat && parseBid(e.call)?.strain === pSuits[0])) return null;
  const L = lengths(hand);
  if (L[pSuits[0]] <= L[pb.strain as Suit] || L[pb.strain as Suit] >= 4) return null;
  const c = bidOf(levelOver(pb)(pSuits[0]), pSuits[0]);
  return parseBid(c)!.level <= 2 && legal.includes(c) ? c : null;
}

/** Rough count of the tricks this hand takes on defense against their suit contract: [in all, in trumps]. */
function defensiveTricks(hand: Hand, trump: Suit): [number, number] {
  const L = lengths(hand);
  let side = 0;
  for (const s of SUITS) {
    if (s === trump) continue;
    const has = (r: number) => hand.some((c) => c.suit === s && c.rank === r);
    let t = (has(ACE) ? 1 : 0) + (has(KING) && L[s] >= 2 ? (has(ACE) ? 1 : 0.5) : 0) + (has(KING) && has(KING - 1) && !has(ACE) ? 0.5 : 0);
    if (L[s] >= 6) t = Math.min(t, 1);
    side += t;
  }
  const ht = (r: number, need: number) => (hand.some((c) => c.suit === trump && c.rank === r) && L[trump] >= need ? 1 : 0);
  const trumps = ht(ACE, 1) + ht(KING, 2) + ht(KING - 1, 3) + ht(KING - 2, 4) + (L[trump] >= 5 ? 0.5 * (L[trump] - 4) : 0);
  return [side + trumps, trumps];
}

/** Double their contract for penalty: our side has bid (so the double is not for takeout) and they look to be going down. */
function penaltyDouble(hand: Hand, a: Auction, seat: Seat, legal: Call[], system: BiddingSystem): boolean {
  if (!legal.includes('X')) return false;
  const lb = lastBid(a)!;
  const tried = entries({ dealer: a.dealer, calls: [...a.calls, 'X'] });
  if (!isPenaltyX(tried, tried[tried.length - 1])) return false;
  const ps = shownBy(a, partnerOf(seat), system);
  const mine = hcp(hand);
  if (lb.strain === 'NT') return lb.level <= 3 ? mine + ps.min >= (lb.level === 1 ? 22 : 24) && mine >= 9 : mine + ps.min >= 22;
  const [tricks, trumps] = defensiveTricks(hand, lb.strain);
  const need = 8 - lb.level;
  if (tricks + Math.min(3, ps.min / 6) >= need + 1 && trumps >= (lb.level <= 3 ? 2 : lb.level === 4 ? 1 : 0)) return true;
  // the balance of the points is ours and they have climbed high: double on values
  if (lb.level >= 4) return mine + ps.min >= 24 && tricks >= 2;
  return lb.level === 3 && mine + ps.min >= 26 && trumps >= 1.5;
}

/**
 * Must this player bid? Partner's last call was forcing and the next hand passed:
 * a strong 2C auction below game, a new suit by an unpassed responder, opener's reverse or jump shift,
 * a cuebid of their suit, a two-suited overcall, or any call below game after Jacoby 2NT.
 */
function mustBid(a: Auction, seat: Seat, system: BiddingSystem): boolean {
  const all = entries(a);
  const n = all.length;
  if (n < 2 || all[n - 1].call !== 'P') return false;
  const pe = all[n - 2];
  const pb = parseBid(pe.call);
  if (!pb || pb.level >= GAME[pb.strain]) return false;
  const side = sideOf(seat);
  const partner = partnerOf(seat);
  const bids = all.filter((e) => parseBid(e.call));
  const ours = bids.filter((e) => sideOf(e.seat) === side);
  const theirs = bids.filter((e) => sideOf(e.seat) !== side);
  const opened = bids[0] === ours[0];
  if (twoSuiter(all, pe)) return true;
  if (pb.strain !== 'NT' && theirs.some((e) => parseBid(e.call)!.strain === pb.strain) && !ours.some((e) => e.i < pe.i && parseBid(e.call)!.strain === pb.strain)) return true; // a cuebid
  if (!opened) return false;
  if (ours[0].call === '2C') return !theirs.length || pb.strain !== 'NT';
  if (system === 'standard' && (ours[0].call === '1H' || ours[0].call === '1S') && ours[1]?.call === '2NT' && !theirs.length) return true;
  const o = parseBid(ours[0].call)!;
  // a new suit by responder to our weak two is forcing for one round
  if (weakTwo(ours[0].call) && ours[0].seat === seat && ours.length === 2 && !theirs.length && pb.strain !== 'NT' && pb.strain !== o.strain) return true;
  if (o.level !== 1 || o.strain === 'NT' || pb.strain === 'NT') return false;
  const newSuit = !ours.some((e) => e.i < pe.i && parseBid(e.call)!.strain === pb.strain);
  if (!newSuit) return false;
  const myLast = [...ours].reverse().find((e) => e.seat === seat);
  if (ours[0].seat === seat) {
    // I opened: an unpassed responder's new suit is forcing, unless I have just limited my hand in notrump
    const passedHand = all.some((e) => e.seat === partner && e.i < ours[0].i);
    return !passedHand && pb.level <= 3 && !(myLast && parseBid(myLast.call)!.strain === 'NT');
  }
  // partner opened and now shows a second suit: forcing when it is a reverse or a jump
  const mine = ours.filter((e) => e.seat === seat);
  const pBids = ours.filter((e) => e.seat === partner);
  if (pBids.length !== 2 || !mine.length || theirs.length) return false;
  const before = all.slice(0, pe.i);
  const jump = pb.level > cheapestLevel(before, pb.strain);
  const reverse = pb.level === 2 && parseBid(mine[0].call)!.level === 1 && STRAIN_ORDER.indexOf(pb.strain) > STRAIN_ORDER.indexOf(o.strain);
  return jump || reverse;
}

/** The cheapest sensible call when passing is not allowed: a known fit, a preference, a long suit of our own, or notrump. */
function forcedCall(hand: Hand, a: Auction, seat: Seat, legal: Call[], system: BiddingSystem): Call | null {
  const all = entries(a);
  const L = lengths(hand);
  const partner = partnerOf(seat);
  const ps = shownBy(a, partner, system);
  const level = levelOver(lastBid(a)!);
  const theirs = new Set(all.filter((e) => sideOf(e.seat) !== sideOf(seat) && parseBid(e.call) && !all.some((x) => x.i < e.i && sideOf(x.seat) === sideOf(seat) && parseBid(x.call)?.strain === parseBid(e.call)!.strain)).map((e) => parseBid(e.call)!.strain));
  const pSuits = all.filter((e) => e.seat === partner && parseBid(e.call) && parseBid(e.call)!.strain !== 'NT').map((e) => parseBid(e.call)!.strain as Suit).filter((s) => !theirs.has(s) && ps.len[s] >= 3);
  const mySuits = SUITS.filter((s) => !theirs.has(s)).sort((x, y) => L[y] - L[x]);
  const stopped = [...theirs].every((x) => x === 'NT' || hasStopper(hand, x));
  const order: Strain[] = [];
  for (const s of [...SUITS].sort((x, y) => Number(MAJOR(y)) - Number(MAJOR(x)))) if (!theirs.has(s) && ps.len[s] >= 4 && L[s] + ps.len[s] >= 8) order.push(s);
  if (L[mySuits[0]] >= 6) order.push(mySuits[0]);
  for (const s of pSuits) if (L[s] >= 3) order.push(s);
  if (stopped && isBalanced(hand)) order.push('NT');
  if (L[mySuits[0]] >= 5) order.push(mySuits[0]);
  if (pSuits.length) order.push([...pSuits].sort((x, y) => L[y] + ps.len[y] - L[x] - ps.len[x])[0]);
  order.push('NT', mySuits[0]);
  for (const s of order) {
    const c = bidOf(level(s), s);
    if (level(s) <= 7 && legal.includes(c)) return c;
  }
  return null;
}

/** Partner's takeout double, RHO passed: we must bid. Cheapest level 0-8, jump 9-11, game 12+. */
function respondToTakeout(hand: Hand, a: Auction, seat: Seat): Call {
  const theirs = new Set(entries(a).filter((e) => sideOf(e.seat) !== sideOf(seat) && parseBid(e.call)).map((e) => parseBid(e.call)!.strain));
  const p = hcp(hand);
  const L = lengths(hand);
  const unbid = SUITS.filter((s) => !theirs.has(s)).sort((x, y) => L[y] - L[x] || Number(MAJOR(y)) - Number(MAJOR(x)) || SUITS.indexOf(x) - SUITS.indexOf(y));
  const best = unbid[0];
  const level = levelOver(lastBid(a)!);
  const stopped = [...theirs].every((x) => x === 'NT' || hasStopper(hand, x));
  const fourMajor = unbid.some((s) => MAJOR(s) && L[s] >= 4);
  if (p >= 12) {
    if (MAJOR(best) && L[best] >= 4 && level(best) <= 4) return `4${best}`;
    if (stopped && level('NT') <= 3) return '3NT';
    return bidOf(Math.min(level(best) + 1, 5), best);
  }
  if (!fourMajor && stopped && isBalanced(hand) && p >= 6) {
    if (p <= 10 && level('NT') === 1) return '1NT';
    if (p >= 11 && level('NT') <= 2) return '2NT';
  }
  if (p >= 9 && level(best) + 1 <= 3) return bidOf(level(best) + 1, best);
  return bidOf(level(best), best);
}

/** Blackwood (standard, docs/BRIDGE_RULES.md 14.2): 5C = 0 or 4 aces, 5D = 1, 5H = 2, 5S = 3. Null when not in a Blackwood sequence. */
function blackwood(hand: Hand, a: Auction, seat: Seat, legal: Call[], system: BiddingSystem = 'standard'): Call | null {
  const all = entries(a);
  const ask = [...all].reverse().find((e) => sideOf(e.seat) === sideOf(seat) && isBlackwood(all, e, system));
  if (!ask) return null;
  const after = all.filter((e) => e.i > ask.i);
  const aces = hand.filter((c) => c.rank === ACE).length;
  const take = (c: Call) => (legal.includes(c) ? c : 'P');
  if (ask.seat !== seat) {
    if (after.some((e) => e.seat === seat)) return 'P'; // I answered; partner has placed the contract
    if (after.some((e) => parseBid(e.call))) return null; // they interfered
    return take(['5C', '5D', '5H', '5S'][aces % 4]);
  }
  if (after.some((e) => e.seat === seat)) return 'P'; // I have already placed the contract
  const reply = after.find((e) => e.seat === partnerOf(seat));
  const r = reply ? parseBid(reply.call) : null;
  if (!r || r.level !== 5 || r.strain === 'NT') return null;
  const steps: Record<Suit, number> = { C: aces === 0 ? 4 : 0, D: 1, H: 2, S: 3 };
  const missing = 4 - aces - steps[r.strain as Suit];
  const ourSuits = all.filter((e) => e.i < ask.i && sideOf(e.seat) === sideOf(seat) && parseBid(e.call) && parseBid(e.call)!.strain !== 'NT');
  // after Jacoby 2NT the trump suit is the opened major, whatever shortness was shown since
  const jacoby = system === 'standard' && /^1[HS]$/.test(ourSuits[0].call) && all.find((e) => e.i > ourSuits[0].i && e.seat === partnerOf(ourSuits[0].seat) && e.call !== 'P')?.call === '2NT';
  const trump = jacoby ? parseBid(ourSuits[0].call)!.strain : parseBid(ourSuits[ourSuits.length - 1].call)!.strain;
  if (missing >= 2 && r.strain === trump) return 'P';
  // every ace held and the values for thirteen tricks: the grand slam
  const grand = missing === 0 && hcp(hand) + shownBy(a, partnerOf(seat), system).min >= 37;
  const l = Math.max(grand ? 7 : missing >= 2 ? 5 : 6, levelOver(lastBid(a)!)(trump));
  return take(bidOf(Math.min(l, 7), trump));
}

/** Opener's cheapest sensible rebid when partner's new suit forces one: raise, rebid a six-card suit, notrump, a second suit, or the first suit again. */
function forcedRebid(hand: Hand, a: Auction, mine: Suit, theirs: Suit, legal: Call[], acolUnbalanced = false): Call {
  const L = lengths(hand);
  const level = levelOver(lastBid(a)!);
  // Acol, unbalanced: no notrump (it would show 15-17 balanced), and no reverse (16+) on a minimum
  const reverse = (s: Suit) => level(s) === 2 && STRAIN_ORDER.indexOf(s) > STRAIN_ORDER.indexOf(mine);
  const second = SUITS.filter((s) => s !== mine && s !== theirs && L[s] >= 4 && level(s) <= 2 && !(acolUnbalanced && reverse(s) && hcp(hand) < 16))[0];
  const order: Strain[] = [];
  if (L[theirs] >= 4 || (MAJOR(theirs) === false && L[theirs] >= 3 && level(theirs) <= 3)) order.push(theirs);
  if (L[mine] >= 6) order.push(mine);
  if (!acolUnbalanced && isBalanced(hand)) order.push('NT');
  if (second) order.push(second);
  order.push(mine, theirs, 'NT');
  for (const s of order) {
    const c = bidOf(level(s), s);
    if (legal.includes(c)) return c;
  }
  return 'P';
}

/**
 * Opener's rebid after 1x - 1y, uncontested, when the hand has more than a minimum: the rebid must show
 * the extra strength, because 1NT and a simple rebid of the suit say 12-14 or so.
 * 16-18 with six: jump in the suit. 18-19 balanced: jump to 2NT. 17+: a reverse. 19+: a jump shift.
 * Raises of responder's major stay with `place`, which already jumps with extras. Null: no special rebid.
 */
function openerRebid(hand: Hand, x: Suit, y: Suit, legal: Call[]): Call | null {
  const p = hcp(hand);
  const L = lengths(hand);
  const take = (level: number, s: Strain) => (legal.includes(bidOf(level, s)) ? bidOf(level, s) : null);
  const level = levelOver({ level: 1, strain: y });
  if (MAJOR(y) && L[y] >= 4) return null;
  if (isBalanced(hand)) {
    if (p >= 18 && p <= 19) return take(2, 'NT');
    // a minimum with four spades shows them at the one level rather than hiding them in 1NT
    return p <= 14 && y === 'H' && L.S >= 4 ? take(1, 'S') : null;
  }
  // a second suit: the longest, then the higher-ranking
  const seconds = SUITS.filter((s) => s !== x && s !== y && L[s] >= 4).sort((s, t) => L[t] - L[s]);
  if (p >= 19) {
    if (seconds.length && level(seconds[0]) <= 2) return take(level(seconds[0]) + 1, seconds[0]);
    // one long suit and game values: game in a six-card major, 3NT with the unbid suits held, else the jump rebid
    if (L[x] >= 6) {
      if (MAJOR(x)) return take(4, x);
      if (SUITS.every((s) => s === x || s === y || hasStopper(hand, s))) return take(3, 'NT');
      return take(level(x) + 1, x);
    }
    return null;
  }
  if (L[x] >= 6 && p >= 16) return take(level(x) + 1, x);
  for (const s of seconds) {
    const reverse = level(s) === 2 && STRAIN_ORDER.indexOf(s) > STRAIN_ORDER.indexOf(x);
    if (level(s) === 1 || !reverse || (p >= 17 && L[x] > L[s])) return take(level(s), s);
  }
  // no second suit to show: rebid the long suit rather than a 1NT that would show 12-14
  return L[x] >= 5 ? take(level(x), x) : null;
}

/** Decide where to play from what partner has shown, then bid towards it. */
function place(hand: Hand, a: Auction, seat: Seat, legal: Call[], system: BiddingSystem = 'standard'): Call {
  const mine = hcp(hand);
  const L = lengths(hand);
  const partner = partnerOf(seat);
  const ps = shownBy(a, partner, system);
  const all = entries(a);
  const myFirstCall = !all.some((e) => e.seat === seat && e.call !== 'P');
  // a free bid needs some values (passing partner's bid is always fine)
  if (myFirstCall && mine < 6) return 'P';
  // suits the opponents have bid are theirs, not ours (unless partner has bid it too)
  // (a cuebid of a suit we named first does not make it theirs)
  const oppBids = all.filter((e) => sideOf(e.seat) !== sideOf(seat) && parseBid(e.call) && !all.some((x) => x.i < e.i && sideOf(x.seat) === sideOf(seat) && parseBid(x.call)?.strain === parseBid(e.call)!.strain));
  const theirs = new Set(oppBids.map((e) => parseBid(e.call)!.strain));
  // natural notrump needs their suits stopped: by me, or by partner's notrump bid made over them
  const partnerStops = (x: Strain) => {
    const first = oppBids.find((e) => parseBid(e.call)!.strain === x)!;
    return all.some((e) => e.seat === partner && e.i > first.i && parseBid(e.call)?.strain === 'NT');
  };
  const stopped = [...theirs].every((x) => x === 'NT' || hasStopper(hand, x) || partnerStops(x));
  const fit = (s: Suit) => L[s] + ps.len[s];
  // partner's minimum, plus one because partners are seldom exactly minimum, but never more than partner can hold
  let total = Math.min(mine + ps.min + (ps.min ? 1 : 0), mine + ps.max);
  const lb = lastBid(a);
  const ours = !!lb && sideOf(lb.seat) === sideOf(seat);

  const majors = (['S', 'H'] as Suit[]).filter((s) => fit(s) >= 8).sort((x, y) => fit(y) - fit(x));
  const minors = (['D', 'C'] as Suit[]).filter((s) => fit(s) >= 8).sort((x, y) => fit(y) - fit(x));
  const myLong = [...SUITS].filter((x) => !theirs.has(x) || ps.len[x] >= 4).sort((x, y) => L[y] - L[x])[0];
  let strain: Strain;
  // a minor fit with game values: 3NT is the nearer game unless this hand has a void or a small singleton
  const noShortness = SUITS.every((x) => L[x] >= 2 || (L[x] === 1 && hand.some((c) => c.suit === x && c.rank >= KING)));
  const ntShape = isBalanced(hand) || ps.nt || (total < 33 && noShortness);
  if (majors.length) strain = majors[0];
  else if (minors.length && !(total >= 25 && stopped && ntShape)) strain = minors[0];
  else if (minors.length) strain = 'NT';
  // (a long minor with game values and their suits held plays in 3NT, the nearer game)
  else if (L[myLong] >= 6 && !ps.nt && !(total >= 25 && !MAJOR(myLong) && ps.min > 0 && stopped && SUITS.every((x) => L[x] >= 1))) strain = myLong;
  else if ((ps.min > 0 || isBalanced(hand)) && stopped) strain = 'NT';
  else if (L[myLong] >= 5) strain = myLong;
  else {
    // their suit is wide open: go back to partner's suit instead of notrump
    const back = SUITS.filter((x) => ps.len[x] >= 4 && !theirs.has(x) && fit(x) >= 7).sort((x, y) => fit(y) - fit(x))[0];
    // nowhere to play but the values are ours: double them
    if (!back) return !ours && total >= 23 && legal.includes('X') ? 'X' : 'P';
    strain = back;
  }
  if (strain !== 'NT' && L[strain] <= ps.len[strain]) total += supportPoints(hand, strain) - mine; // dummy's shortness
  // a ninth and tenth trump are worth a little when deciding whether to compete or invite, never enough for slam alone
  if (strain !== 'NT' && fit(strain) >= 9 && total < 25) total += Math.min(2, fit(strain) - 8);

  const game = GAME[strain];
  // the same thresholds as chooseContract in bidding.ts: 25 for game in notrump or a major, 28 for a minor
  const target = total >= 33 ? 6 : total >= (strain === 'C' || strain === 'D' ? 28 : 25) ? game : total >= 23 ? Math.min(3, game - 1) : strain === 'NT' ? 1 : 2;

  // partner's 3NT with a known eight-card major fit: play four of the major
  const toMajorGame = ours && lb!.strain === 'NT' && lb!.level === 3 && lb!.seat === partner && MAJOR(strain) && target === 4;
  // once we're in game, only go on with slam values
  if (ours && lb!.level >= GAME[lb!.strain] && (target < 6 || lb!.level >= 6) && !toMajorGame) return 'P';
  if (ours && lb!.strain === strain && lb!.level >= target) return 'P';
  // slam values and a trump fit: check aces first
  const askedBefore = all.some((e) => sideOf(e.seat) === sideOf(seat) && isBlackwood(all, e, system));
  if (target >= 6 && strain !== 'NT' && fit(strain) >= 8 && !askedBefore && legal.includes('4NT')) return '4NT';
  let cheapest = 1;
  while (cheapest <= 7 && lb && rank({ level: cheapest, strain }) <= rank(lb)) cheapest++;
  if (cheapest > target) {
    // they've outbid us: double them if we clearly hold the balance of points
    if (!ours && lb && lb.level >= 3 && total >= 25 && mine >= 10 && legal.includes('X')) return 'X';
    return 'P';
  }
  // with an agreed fit, invite by jumping to the three level, so partner bids game with a maximum
  // (an invitation in notrump is a raise to 2NT, not the cheapest notrump bid)
  const level = target >= game || (strain !== 'NT' && fit(strain) >= 8) || (strain === 'NT' && target === 2 && total >= 24) ? target : cheapest;
  const call = bidOf(level, strain);
  return legal.includes(call) ? call : 'P';
}

/** A robot's call: the system's openings and responses (Standard American by default, or Acol), then sensible placement. */
export function robotCall(hand: Hand, a: Auction, system: BiddingSystem = 'standard'): Call {
  const c = planCall(hand, a, system);
  if (c !== 'P') return c;
  const seat = toCall(a);
  const legal = legalCalls(a);
  const all = entries(a);
  // Stayman and transfer auctions over 2NT run to their own script, passes included
  if (strongNT(all, sideOf(seat), system === 'acol')) return c;
  if (mustBid(a, seat, system)) return forcedCall(hand, a, seat, legal, system) ?? c;
  const pref = preference(hand, all, seat, legal);
  if (pref) return pref;
  return lastBid(a) && sideOf(lastBid(a)!.seat) !== sideOf(seat) && penaltyDouble(hand, a, seat, legal, system) ? 'X' : c;
}

function planCall(hand: Hand, a: Auction, system: BiddingSystem): Call {
  const seat = toCall(a);
  const legal = legalCalls(a);
  const take = (c: Call) => (legal.includes(c) ? c : null);
  const all = entries(a);
  const bids = all.filter((e) => parseBid(e.call));
  const opening = bids[0];
  const partner = partnerOf(seat);
  const myActions = all.filter((e) => e.seat === seat && e.call !== 'P');
  const ourActions = all.filter((e) => sideOf(e.seat) === sideOf(seat) && e.call !== 'P');
  const bw = blackwood(hand, a, seat, legal, system);
  if (bw) return bw;
  const nt = overStrongNT(hand, all, seat, legal, system === 'acol');
  if (nt) return nt;
  if (myActions.length >= 4) return 'P';
  // partner doubled them for penalty: leave it in
  const n = all.length;
  if (n >= 2 && all[n - 1].call === 'P' && isPenaltyX(all, all[n - 2])) return 'P';

  // nobody has bid: open (or pass)
  if (!opening) return take(openingBid(hand, system).call) ?? 'P';
  const open = parseBid(opening.call)!;

  // they opened and our side is silent: overcall, double, or pass (lighter in the pass-out seat)
  if (sideOf(opening.seat) !== sideOf(seat) && !ourActions.length) {
    if (bids.length > 1) return take(competeLate(hand, a)) ?? 'P';
    return take(compete(hand, a, open)) ?? 'P';
  }

  // partner's Michaels cuebid or Unusual 2NT: choose one of the suits
  const pOnly = all.filter((e) => e.seat === partner && e.call !== 'P');
  const pTwo = pOnly.length === 1 ? twoSuiter(all, pOnly[0]) : null;
  if (pTwo && !myActions.length) {
    if (all.some((e) => e.seat === seat && e.i > pOnly[0].i)) return 'P'; // I declined once already
    if (all[all.length - 1].call === 'P') return advanceTwoSuiter(hand, a, pTwo, legal);
    // they bid over it: compete only with a real fit
    const L = lengths(hand);
    const s = pTwo.filter((x) => L[x] >= 3).sort((x, y) => L[y] - L[x])[0];
    const lv = s ? levelOver(lastBid(a)!)(s) : 9;
    return s && lv <= 3 ? take(bidOf(lv, s)) ?? 'P' : 'P';
  }
  // my own two-suiter: partner has chosen. Over a 3C that asked for my minor, pass with clubs or correct to diamonds
  if (myActions.length === 1 && twoSuiter(all, myActions[0])) {
    const shown = twoSuiter(all, myActions[0])!;
    const pb = pOnly.length === 1 ? pOnly[0].call : '';
    if (shown.length === 1 && pb === '3C' && lengths(hand).D > lengths(hand).C) return take('3D') ?? 'P';
    return 'P';
  }

  // partner overcalled a suit: with support and 10 or more, cuebid their suit (a limit raise or better)
  if (!myActions.length && pOnly.length === 1 && !pTwo && sideOf(opening.seat) !== sideOf(seat)) {
    const po = parseBid(pOnly[0].call);
    const L = lengths(hand);
    if (po && po.strain !== 'NT' && pOnly[0].i > opening.i && L[po.strain as Suit] >= 3 && hcp(hand) >= 10 && supportPoints(hand, po.strain as Suit) >= 11) {
      const cue = bidOf(levelOver(lastBid(a)!)(open.strain), open.strain);
      const lv = parseBid(cue)!.level;
      if (open.strain !== 'NT' && lv <= 3 && rank(parseBid(cue)!) < rank({ level: GAME[po.strain], strain: po.strain }) && take(cue)) return cue;
    }
  }

  // partner's takeout double and RHO passed: a forced response
  const pActs = all.filter((e) => e.seat === partner && e.call !== 'P');
  if (!myActions.length && pActs.length === 1 && isTakeoutX(all, pActs[0]) && !bids.some((e) => e.i > pActs[0].i))
    return take(respondToTakeout(hand, a, seat)) ?? 'P';

  // I doubled and partner was forced to answer at the cheapest level (0-8): pass with a minimum double
  if (myActions.length === 1 && isTakeoutX(all, myActions[0]) && bids.some((e) => e.seat === partner && e.i > myActions[0].i)) {
    if (shownBy(a, partner, system).max <= 8 && hcp(hand) <= 16) return 'P';
  }

  // 1NT - 2S (puppet) - 3C: responder passes with clubs or corrects to 3D, and opener passes
  const ourBids = bids.filter((e) => sideOf(e.seat) === sideOf(seat));
  if (ourBids[0]?.call === '1NT' && ourBids[0].i === opening.i && ourBids[1]?.call === '2S' && ourBids[2]?.call === '3C') {
    if (opening.seat === partner && myActions.length === 1) {
      const L = lengths(hand);
      return L.D > L.C ? take('3D') ?? 'P' : 'P';
    }
    if (opening.seat === seat) return 'P';
  }

  // partner opened and this is my first chance to answer
  if (opening.seat === partner && !myActions.length) {
    const quiet = bids.length === 1 && !all.some((e) => e.i > opening.i && e.call === 'X');
    if (quiet) {
      let c: Call = 'P';
      if (open.level === 1 && open.strain === 'NT') c = respondTo1NT(hand, system).call;
      else if (open.level === 1 && MAJOR(open.strain)) c = respondToMajor(hand, open.strain, system).call;
      else if (open.level === 1) c = respondToMinor(hand, open.strain as 'C' | 'D', system);
      else if (open.level === 2 && open.strain === 'C') c = '2D';
      else if (weakTwo(opening.call) && lengths(hand)[open.strain as Suit] >= 3 && hcp(hand) < 14) {
        // a weak raise (the Law of Total Tricks): bid to the level of the trumps we hold together, three with nine, four with ten
        const fit = lengths(hand)[open.strain as Suit] + 6;
        c = bidOf(Math.min(fit - 6, GAME[open.strain]), open.strain);
      } else {
        c = place(hand, a, seat, legal, system);
        // over a weak two a new suit below game is forcing, so it needs real values; with less, pass
        const nb = parseBid(c);
        if (weakTwo(opening.call) && nb && nb.strain !== 'NT' && nb.strain !== open.strain && nb.level < GAME[nb.strain] && hcp(hand) < 14) c = 'P';
      }
      return take(c) ?? 'P';
    }
    // they overcalled a suit: a negative double shows the unbid major(s) without the strength or length to bid one
    const over = bids.length === 2 ? bids[1] : null;
    const tried = entries({ dealer: a.dealer, calls: [...a.calls, 'X'] });
    if (over && legal.includes('X') && isNegativeX(tried, tried[tried.length - 1])) {
      const L = lengths(hand);
      const p = hcp(hand);
      const ov = parseBid(over.call)!;
      const o = open.strain as Suit;
      const want = negativeSuits(tried, tried[tried.length - 1]);
      const lv = levelOver(ov);
      const majorsUnbid = want.every((s) => MAJOR(s));
      const shape = majorsUnbid ? (want.length === 2 && ov.level === 1 ? want.every((s) => L[s] >= 4) : want.some((s) => L[s] >= 4)) : want.every((s) => L[s] >= 4);
      // a five-card major we are strong enough to bid ourselves is bid, not doubled
      const canBid = want.some((s) => L[s] >= 5 && (lv(s) === 1 || p >= 10));
      const raise = MAJOR(o) && L[o] >= 3;
      if (shape && !canBid && !raise && p >= (ov.level === 1 ? 6 : 8)) return 'X';
    }
    return place(hand, a, seat, legal, system);
  }

  // partner's negative double of their overcall: I opened and must answer
  if (opening.seat === seat && myActions.length === 1 && all.length >= 2 && all[all.length - 1].call === 'P' && isNegativeX(all, all[all.length - 2])) {
    const x = all[all.length - 2];
    const theirs = parseBid(bids[1].call)!.strain as Suit;
    return answerNegativeX(hand, a, open.strain as Suit, negativeSuits(all, x), theirs, legal);
  }

  // I opened: answer partner's conventions
  if (opening.seat === seat && myActions.length === 1) {
    const pBid = [...bids].reverse().find((e) => e.seat === partner);
    const pc = pBid ? parseBid(pBid.call) : null;
    const quiet = pBid && bids[bids.length - 1].i === pBid.i;
    if (pc && quiet && open.level === 1 && open.strain === 'NT' && pc.level === 2) {
      const L = lengths(hand);
      if (pc.strain === 'D') return take('2H') ?? 'P';
      if (pc.strain === 'H') return take('2S') ?? 'P';
      if (pc.strain === 'S') return take('3C') ?? 'P';
      if (pc.strain === 'C') return take(L.H >= 4 ? '2H' : L.S >= 4 ? '2S' : '2D') ?? 'P';
    }
    if (pc && quiet && open.level === 2 && open.strain === 'C' && pc.level === 2 && pc.strain === 'D') return take(rebidAfter2C(hand)) ?? 'P';
    // Jacoby 2NT: shortness first, then strength (3M 18+, 3NT 15-17, 4M a minimum)
    // (with slam values opposite the 13 partner promised, go straight to asking for aces)
    if (system === 'standard' && pc && quiet && bids.length === 2 && open.level === 1 && MAJOR(open.strain) && pBid!.call === '2NT' && hcp(hand) < 19) {
      const L = lengths(hand);
      const p = hcp(hand);
      const short = SUITS.filter((s) => s !== open.strain && L[s] <= 1).sort((x, y) => L[x] - L[y])[0];
      const c = short ? `3${short}` : p >= 18 ? `3${open.strain}` : p >= 15 ? '3NT' : `4${open.strain}`;
      if (take(c)) return c;
    }
    // Acol: a balanced 15-19 opened a suit to rebid notrump (1NT 15-17, 2NT 17-18, 3NT 19)
    if (system === 'acol' && pc && quiet && open.level === 1 && open.strain !== 'NT' && pc.level === 1 && pc.strain !== 'NT' && pc.strain !== open.strain) {
      const r = acolNotrumpRebid(hand, pc.strain as Suit);
      if (r && take(r.call)) return r.call;
    }
    // Standard, 1x - 1y: show extra values with the rebid
    if (system === 'standard' && pc && open.level === 1 && open.strain !== 'NT' && pc.level === 1 && pc.strain !== 'NT' && pc.strain !== open.strain && bids.length === 2 && !a.calls.some((c) => c === 'X' || c === 'XX')) {
      const c = openerRebid(hand, open.strain as Suit, pc.strain as Suit, legal);
      if (c) return c;
    }
    // a new suit by responder is forcing: opener must bid again
    const respondedNewSuit = pc && quiet && open.level === 1 && open.strain !== 'NT' && pc.strain !== 'NT' && pc.strain !== open.strain && pc.level <= 2;
    if (respondedNewSuit) {
      const c = place(hand, a, seat, legal, system);
      // Acol: a notrump rebid below game promises a balanced hand (1NT 15-17), so an unbalanced opener bids a suit
      const c2 = parseBid(c);
      const reverse = !!c2 && c2.level === 2 && c2.strain !== 'NT' && c2.strain !== pc.strain && STRAIN_ORDER.indexOf(c2.strain) > STRAIN_ORDER.indexOf(open.strain) && pc.level === 1;
      if (system === 'acol' && !isBalanced(hand) && ((c2?.strain === 'NT' && c2.level < 3) || (reverse && hcp(hand) < 16)))
        return forcedRebid(hand, a, open.strain as Suit, pc.strain as Suit, legal, true);
      return c !== 'P' ? c : forcedRebid(hand, a, open.strain as Suit, pc.strain as Suit, legal);
    }
  }

  const c = place(hand, a, seat, legal, system);
  // 1NT - 2C - answer, quiet: the same ranges as answering 1NT directly. 8-9 invites (11-12 in Acol), game needs 10 (13)
  const off = system === 'acol' ? 3 : 0;
  const staymanRebid =
    ourBids.length === 3 && ourBids[0].call === '1NT' && ourBids[0].i === opening.i && ourBids[0].seat === partner && ourBids[1].call === '2C' && ourBids[1].seat === seat && ourBids[2].seat === partner && bids.length === 3;
  if (staymanRebid && c === '3NT' && hcp(hand) < 10 + off) return take('2NT') ?? c;
  return c;
}

/** Run the robots until it's a human's turn or the auction ends. */
export function robotsBid(a: Auction, hands: Record<Seat, Hand>, humans: Seat[], system: BiddingSystem = 'standard'): Auction {
  let cur = a;
  while (!auctionOver(cur) && !humans.includes(toCall(cur))) cur = { ...cur, calls: [...cur.calls, robotCall(hands[toCall(cur)], cur, system)] };
  return cur;
}

// ---------------------------------------------------------------- what a call means

/**
 * What call number `i` of the auction says, in a sentence or two: the convention's name when it is one,
 * then the points and suit lengths it shows. This is the same reading the robots make of each other's calls.
 */
export function meaningOf(a: Auction, i: number, system: BiddingSystem = 'standard'): string {
  const upTo = (n: number): Auction => ({ dealer: a.dealer, calls: a.calls.slice(0, n) });
  const all = entries(upTo(i + 1));
  const e = all[i];
  if (e.call === 'P') return t('mean.pass');
  if (e.call === 'XX') return t('mean.redouble');
  const seat = e.seat;
  const side = sideOf(seat);
  const partner = partnerOf(seat);
  const was = shownBy(upTo(i), seat, system);
  const now = shownBy(upTo(i + 1), seat, system);
  const b = parseBid(e.call);
  let label = '';
  // artificial: the strain named says nothing about that suit (or about a balanced hand)
  let artificial = false;
  const name = (k: Key, vars?: Record<string, string | number>) => {
    label = t(k, vars);
    artificial = true;
  };
  if (!b) label = t(isTakeoutX(all, e) ? 'mean.takeout' : isNegativeX(all, e) ? 'mean.negative' : 'mean.penalty');
  else {
    const prior = all.slice(0, i);
    const bids = prior.filter((x) => parseBid(x.call));
    const ours = prior.filter((x) => sideOf(x.seat) === side && x.call !== 'P');
    const mine = ours.filter((x) => x.seat === seat);
    const theirs = ours.filter((x) => x.seat === partner);
    const quiet = prior.every((x) => sideOf(x.seat) === side || x.call === 'P');
    const pLast = theirs[theirs.length - 1];
    const strong = strongNT(prior, side, system === 'acol');
    const base = strong?.base ?? (ours[0]?.call === '1NT' && bids[0] === ours[0] && quiet ? ours[0] : null);
    const seq = base ? ours.filter((x) => x.i > base.i) : [];
    const lvl = base ? parseBid(base.call)!.level + 1 : 0;
    const first = seq[0] ? parseBid(seq[0].call) : null;
    if (twoSuiter(all, e)) name(b.strain === 'NT' ? 'mean.unusual' : 'mean.michaels');
    else if (isBlackwood(all, e, system)) name('mean.blackwood');
    else if (pLast && isBlackwood(prior, pLast, system) && b.level === 5 && b.strain !== 'NT' && !prior.some((x) => x.i > pLast.i && x.call !== 'P')) name(`mean.aces.${'CDHS'.indexOf(b.strain)}` as Key);
    else if (!bids.length && e.call === '2C') name('mean.strong2c');
    else if (!bids.length && b.strain !== 'NT' && b.level === 2) label = t('mean.weakTwo');
    else if (!bids.length && b.strain !== 'NT' && b.level >= 3) label = t('mean.preempt');
    else if (theirs[0]?.call === '2C' && bids[0] === theirs[0] && !mine.length && e.call === '2D' && quiet) name('mean.waiting');
    else if (base && base.seat !== seat && seq.length === 0 && b.level === lvl && b.strain === 'C') name('mean.stayman');
    else if (base && base.seat !== seat && seq.length === 0 && b.level === lvl && (b.strain === 'D' || b.strain === 'H')) name('mean.transfer', { suit: suitWord(b.strain === 'D' ? 'H' : 'S') });
    else if (base && base.seat !== seat && seq.length === 0 && e.call === '2S') name('mean.puppet');
    else if (base && base.seat === seat && seq.length === 1 && first?.level === lvl && first.strain === 'C' && b.strain === 'D') name('mean.staymanNo');
    else if (base && base.seat === seat && seq.length === 1 && first?.level === lvl && first.strain !== 'C' && first.strain !== 'NT') name('mean.complete');
    else if (system === 'standard' && quiet && theirs.length === 1 && bids[0] === theirs[0] && /^1[HS]$/.test(theirs[0].call) && !mine.length && e.call === '2NT') name('mean.jacoby');
    else if (system === 'standard' && quiet && mine.length === 1 && bids[0] === mine[0] && /^1[HS]$/.test(mine[0].call) && theirs.length === 1 && pLast.call === '2NT' && b.level === 3 && b.strain !== 'NT' && b.strain !== mine[0].call[1])
      name('mean.shortness', { suit: suitWord(b.strain) });
    else if (b.strain !== 'NT' && bids.some((x) => sideOf(x.seat) !== side && parseBid(x.call)!.strain === b.strain) && !ours.some((x) => parseBid(x.call)?.strain === b.strain)) name('mean.cue');
  }
  const parts: string[] = [];
  if (now.min !== was.min || now.max !== was.max) {
    if (now.max >= 30) now.min > 0 && parts.push(t('mean.atLeast', { lo: now.min }));
    else if (now.min <= 0) parts.push(t('mean.atMost', { hi: now.max }));
    else parts.push(now.min === now.max ? t('mean.exactly', { lo: now.min }) : t('mean.range', { lo: now.min, hi: now.max }));
  }
  for (const s of SUITS) if (now.len[s] > was.len[s] && now.len[s] >= 3 && !(artificial && b?.strain === s)) parts.push(t('mean.len', { n: now.len[s], suit: suitWord(s) }));
  if (now.nt && !was.nt && !artificial) parts.push(t('mean.balanced'));
  const detail = parts.length ? parts.join(', ') + '.' : '';
  if (!label && !detail) return t('mean.natural');
  return [label, detail ? detail[0].toUpperCase() + detail.slice(1) : ''].filter(Boolean).join(' ');
}
