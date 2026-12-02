/**
 * The auction: whose turn it is, which calls are legal, when bidding ends, and who declares.
 * Plus robot bidders that follow the SAYC taught in the lessons.
 *
 * Calls are strings: 'P' (pass), 'X' (double), 'XX' (redouble), or a bid like '1C', '3NT'.
 */
import { type Hand, type Seat, type Strain, type Suit, SUITS, ACE, KING, hcp, lengths, isBalanced, hasStopper, partnerOf, sideOf } from './cards';
import { openingBid, respondTo1NT, respondToMajor, directAction, supportPoints, goodSuit, acolNotrumpRebid, type BiddingSystem } from './bidding';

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
}

const MAJOR = (s: Strain): s is 'H' | 'S' => s === 'H' || s === 'S';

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
    if (e.call === 'X') {
      if (isTakeoutX(all, e)) {
        atLeast(12);
        lighter();
        SUITS.forEach((s) => !oppStrains.includes(s) && suit(s, 3));
      }
      continue;
    }
    if (!b) continue;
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
        if (b.level >= GAME[b.strain]) atLeast(10);
        else if (free) range(6, 10);
        else if (b.level > cheapestLevel(before, b.strain)) range(9, 11);
        else range(0, 8);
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
    if (!myBids.length && pFirst && partnerBids[0].i === firstBid.i) {
      // first response to partner's opening
      if (pFirst.level === 1 && pFirst.strain === 'NT') {
        if (b.level === 2 && b.strain === 'C') atLeast(8 + off);
        else if (b.level === 2 && (b.strain === 'D' || b.strain === 'H')) suit(b.strain === 'D' ? 'H' : 'S', 5);
        else if (b.level === 2 && b.strain === 'S') atMost(7 + off); // puppet to 3C: a weak hand with a long minor
        else if (b.strain === 'NT') {
          sh.nt = true;
          atLeast((b.level === 2 ? 8 : b.level === 3 ? 10 : 16) + off);
        } else atLeast(10 + off);
        continue;
      }
      if (pFirst.level === 2 && pFirst.strain === 'C') continue; // 2D waiting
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
        if (b.level > cheapestLevel(before, b.strain)) atLeast(17); // strong jump shift
        suit(b.strain, 4);
      }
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

// ---------------------------------------------------------------- robots

function respondToMinor(hand: Hand, minor: 'C' | 'D', system: BiddingSystem = 'standard'): Call {
  const p = hcp(hand);
  const L = lengths(hand);
  // Acol: 1NT 6-9, raises 6-9 and 10-12, 2NT 10-12
  const low = system === 'acol' ? 9 : 10;
  if (p < 6) return 'P';
  if (L.H >= 4 || L.S >= 4) return L.S > L.H ? '1S' : '1H';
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
    // two five-card suits: overcall the higher one
    const two = SUITS.filter((s) => s !== open.strain && L[s] >= 5);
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
    if (level('NT') === 2 && p >= 15) return p <= 18 ? '2NT' : '3NT';
    if (level('NT') === 3 && p >= 15 && p <= 20) return '3NT';
  }
  const s = others.filter((x) => L[x] >= 5 && goodSuit(hand, x) && level(x) <= 4).sort((x, y) => L[y] - L[x])[0];
  if (s && p >= need - 1 && (level(s) === open.level || L[s] >= 6)) return `${level(s)}${s}`;
  if (p >= need + 3 && short) return 'X';
  return 'P';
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
  const trump = parseBid(ourSuits[ourSuits.length - 1].call)!.strain;
  if (missing >= 2 && r.strain === trump) return 'P';
  const l = Math.max(missing >= 2 ? 5 : 6, levelOver(lastBid(a)!)(trump));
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
  if (isBalanced(hand)) return p >= 18 && p <= 19 ? take(2, 'NT') : null;
  if (p < 15) return null;
  // a second suit: the longest, then the higher-ranking
  const seconds = SUITS.filter((s) => s !== x && s !== y && L[s] >= 4).sort((s, t) => L[t] - L[s]);
  if (p >= 19) return seconds.length && level(seconds[0]) <= 2 ? take(level(seconds[0]) + 1, seconds[0]) : null;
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
  const oppBids = all.filter((e) => sideOf(e.seat) !== sideOf(seat) && parseBid(e.call));
  const theirs = new Set(oppBids.map((e) => parseBid(e.call)!.strain));
  // natural notrump needs their suits stopped: by me, or by partner's notrump bid made over them
  const partnerStops = (x: Strain) => {
    const first = oppBids.find((e) => parseBid(e.call)!.strain === x)!;
    return all.some((e) => e.seat === partner && e.i > first.i && parseBid(e.call)?.strain === 'NT');
  };
  const stopped = [...theirs].every((x) => x === 'NT' || hasStopper(hand, x) || partnerStops(x));
  const fit = (s: Suit) => L[s] + ps.len[s];
  let total = mine + ps.min + (ps.min ? 1 : 0);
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
  else if (L[myLong] >= 6 && !ps.nt) strain = myLong;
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

  const game = GAME[strain];
  const target = total >= 33 ? 6 : total >= (strain === 'C' || strain === 'D' ? 29 : 25) ? game : total >= 23 ? Math.min(3, game - 1) : strain === 'NT' ? 1 : 2;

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
  const level = target >= game || (strain !== 'NT' && fit(strain) >= 8) ? target : cheapest;
  const call = bidOf(level, strain);
  return legal.includes(call) ? call : 'P';
}

/** A robot's call: the system's openings and responses (Standard American by default, or Acol), then sensible placement. */
export function robotCall(hand: Hand, a: Auction, system: BiddingSystem = 'standard'): Call {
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
  if (myActions.length >= 4) return 'P';

  // nobody has bid: open (or pass)
  if (!opening) return take(openingBid(hand, system).call) ?? 'P';
  const open = parseBid(opening.call)!;

  // they opened and our side is silent: overcall, double, or pass (lighter in the pass-out seat)
  if (sideOf(opening.seat) !== sideOf(seat) && !ourActions.length) {
    if (bids.length > 1) return 'P';
    return take(compete(hand, a, open)) ?? 'P';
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
      else if (open.level === 2 && open.strain === 'NT') c = hcp(hand) >= (system === 'acol' ? 4 : 5) ? '3NT' : 'P';
      else c = place(hand, a, seat, legal, system);
      return take(c) ?? 'P';
    }
    return place(hand, a, seat, legal, system);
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

  return place(hand, a, seat, legal, system);
}

/** Run the robots until it's a human's turn or the auction ends. */
export function robotsBid(a: Auction, hands: Record<Seat, Hand>, humans: Seat[], system: BiddingSystem = 'standard'): Auction {
  let cur = a;
  while (!auctionOver(cur) && !humans.includes(toCall(cur))) cur = { ...cur, calls: [...cur.calls, robotCall(hands[toCall(cur)], cur, system)] };
  return cur;
}
