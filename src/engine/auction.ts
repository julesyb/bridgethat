/**
 * The auction: whose turn it is, which calls are legal, when bidding ends, and who declares.
 * Plus robot bidders that follow the SAYC taught in the lessons.
 *
 * Calls are strings: 'P' (pass), 'X' (double), 'XX' (redouble), or a bid like '1C', '3NT'.
 */
import { type Hand, type Seat, type Strain, type Suit, SUITS, hcp, lengths, isBalanced, partnerOf, sideOf } from './cards';
import { openingBid, respondTo1NT, respondToMajor, directAction, supportPoints } from './bidding';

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

/** What `seat` has told their partner so far. */
function shownBy(a: Auction, seat: Seat): Shown {
  const sh: Shown = { min: 0, max: 37, len: { S: 0, H: 0, D: 0, C: 0 }, nt: false };
  const all = entries(a);
  const atLeast = (n: number) => (sh.min = Math.max(sh.min, n));
  const suit = (s: Suit, n: number) => (sh.len[s] = Math.max(sh.len[s], n));
  for (const e of all.filter((x) => x.seat === seat)) {
    const before = all.slice(0, e.i);
    const firstBid = before.find((x) => parseBid(x.call));
    const partnerBids = before.filter((x) => x.seat === partnerOf(seat) && parseBid(x.call));
    const myBids = before.filter((x) => x.seat === seat && x.call !== 'P');
    const b = parseBid(e.call);
    if (e.call === 'X') {
      if (!myBids.length && firstBid && sideOf(firstBid.seat) !== sideOf(seat)) {
        atLeast(12);
        SUITS.forEach((s) => s !== parseBid(firstBid.call)!.strain && suit(s, 3));
      }
      continue;
    }
    if (!b) continue;
    const pFirst = partnerBids[0] ? parseBid(partnerBids[0].call)! : null;
    if (!firstBid) {
      // opening
      if (b.strain === 'NT') {
        sh.nt = true;
        if (b.level === 1) [sh.min, sh.max] = [15, 17];
        else if (b.level === 2) [sh.min, sh.max] = [20, 21];
      } else if (b.level === 1) {
        [sh.min, sh.max] = [12, 21];
        suit(b.strain, MAJOR(b.strain) ? 5 : 3);
      } else if (b.level === 2 && b.strain === 'C') atLeast(22);
      else {
        [sh.min, sh.max] = [5, 10];
        suit(b.strain as Suit, b.level === 2 ? 6 : 7);
      }
      continue;
    }
    if (!myBids.length && !partnerBids.length && sideOf(firstBid.seat) !== sideOf(seat)) {
      // an overcall of their opening
      if (b.strain === 'NT') {
        sh.nt = true;
        [sh.min, sh.max] = [15, 18];
      } else {
        [sh.min, sh.max] = b.level === 1 ? [8, 16] : [11, 16];
        suit(b.strain, 5);
      }
      continue;
    }
    if (!myBids.length && pFirst && partnerBids[0].i === firstBid.i) {
      // first response to partner's opening
      if (pFirst.level === 1 && pFirst.strain === 'NT') {
        if (b.level === 2 && b.strain === 'C') atLeast(8);
        else if (b.level === 2 && (b.strain === 'D' || b.strain === 'H')) suit(b.strain === 'D' ? 'H' : 'S', 5);
        else if (b.strain === 'NT') {
          sh.nt = true;
          atLeast(b.level === 2 ? 8 : b.level === 3 ? 10 : 16);
        } else atLeast(10);
        continue;
      }
      if (pFirst.level === 2 && pFirst.strain === 'C') continue; // 2D waiting
      if (b.strain === pFirst.strain) {
        atLeast(b.level - pFirst.level === 1 ? 6 : 10);
        suit(b.strain as Suit, b.level - pFirst.level === 1 ? 3 : 4);
      } else if (b.strain === 'NT') {
        sh.nt = true;
        if (b.level === 2 && MAJOR(pFirst.strain)) {
          atLeast(13);
          suit(pFirst.strain as Suit, 4); // Jacoby 2NT
        } else atLeast(b.level === 1 ? 6 : 13);
      } else {
        atLeast(b.level === 1 ? 6 : 10);
        suit(b.strain, 4);
      }
      continue;
    }
    // transfer completions and Stayman replies after our own 1NT
    const pLast = partnerBids[partnerBids.length - 1];
    const myFirst = myBids[0] ? parseBid(myBids[0].call) : null;
    if (myFirst?.level === 1 && myFirst.strain === 'NT' && myBids.length === 1 && pLast) {
      const pc = parseBid(pLast.call)!;
      if (pc.level === 2 && (pc.strain === 'D' || pc.strain === 'H')) continue; // completing a transfer
      if (pc.level === 2 && pc.strain === 'C') {
        if (b.strain === 'H' || b.strain === 'S') suit(b.strain, 4);
        continue;
      }
    }
    if (b.strain === 'NT') sh.nt = true;
    else suit(b.strain, sh.len[b.strain] >= 4 ? sh.len[b.strain] + 1 : 4);
  }
  if (sh.nt) SUITS.forEach((s) => suit(s, 2));
  return sh;
}

// ---------------------------------------------------------------- robots

function respondToMinor(hand: Hand, minor: 'C' | 'D'): Call {
  const p = hcp(hand);
  const L = lengths(hand);
  if (p < 6) return 'P';
  if (L.H >= 4 || L.S >= 4) return L.S > L.H ? '1S' : '1H';
  if (minor === 'C' && L.D >= 4) return '1D';
  if (L[minor] >= 5 && !isBalanced(hand)) return p <= 10 ? '2' + minor : '3' + minor;
  if (p <= 10) return '1NT';
  return p <= 12 ? '2NT' : '3NT';
}

function rebidAfter2C(hand: Hand): Call {
  const L = lengths(hand);
  if (isBalanced(hand)) return hcp(hand) >= 25 ? '3NT' : '2NT';
  const s = [...SUITS].sort((x, y) => L[y] - L[x])[0];
  return s === 'H' || s === 'S' ? '2' + s : '3' + s;
}

/** Game level for a strain. */
const GAME: Record<Strain, number> = { NT: 3, S: 4, H: 4, D: 5, C: 5 };

/** Decide where to play from what partner has shown, then bid towards it. */
function place(hand: Hand, a: Auction, seat: Seat, legal: Call[]): Call {
  const mine = hcp(hand);
  const L = lengths(hand);
  const ps = shownBy(a, partnerOf(seat));
  const myFirstCall = !entries(a).some((e) => e.seat === seat && e.call !== 'P');
  // a free bid needs some values (passing partner's bid is always fine)
  if (myFirstCall && mine < 6) return 'P';
  // suits the opponents have bid are theirs, not ours (unless partner has bid it too)
  const theirs = new Set(entries(a).filter((e) => sideOf(e.seat) !== sideOf(seat) && parseBid(e.call)).map((e) => parseBid(e.call)!.strain));
  const fit = (s: Suit) => L[s] + ps.len[s];
  let total = mine + ps.min + (ps.min ? 1 : 0);

  const majors = (['S', 'H'] as Suit[]).filter((s) => fit(s) >= 8).sort((x, y) => fit(y) - fit(x));
  const minors = (['D', 'C'] as Suit[]).filter((s) => fit(s) >= 8).sort((x, y) => fit(y) - fit(x));
  const myLong = [...SUITS].filter((x) => !theirs.has(x) || ps.len[x] >= 4).sort((x, y) => L[y] - L[x])[0];
  let strain: Strain;
  if (majors.length) strain = majors[0];
  else if (minors.length && !(total >= 25 && (isBalanced(hand) || ps.nt))) strain = minors[0];
  else if (L[myLong] >= 6 && !ps.nt) strain = myLong;
  else if (ps.min > 0 || isBalanced(hand)) strain = 'NT';
  else if (L[myLong] >= 5) strain = myLong;
  else return 'P';
  if (strain !== 'NT' && L[strain] <= ps.len[strain]) total += supportPoints(hand, strain) - mine; // dummy's shortness

  const game = GAME[strain];
  const target = total >= 33 ? 6 : total >= (strain === 'C' || strain === 'D' ? 29 : 25) ? game : total >= 23 ? Math.min(3, game - 1) : strain === 'NT' ? 1 : 2;

  const lb = lastBid(a);
  const ours = !!lb && sideOf(lb.seat) === sideOf(seat);
  // once we're in game, only go on with slam values
  if (ours && lb!.level >= GAME[lb!.strain] && (target < 6 || lb!.level >= 6)) return 'P';
  if (ours && lb!.strain === strain && lb!.level >= target) return 'P';
  let cheapest = 1;
  while (cheapest <= 7 && lb && rank({ level: cheapest, strain }) <= rank(lb)) cheapest++;
  if (cheapest > target) {
    // they've outbid us: double them if we clearly hold the balance of points
    if (!ours && lb && lb.level >= 3 && total >= 25 && mine >= 10 && legal.includes('X')) return 'X';
    return 'P';
  }
  const call = bidOf(target >= game ? target : cheapest, strain);
  return legal.includes(call) ? call : 'P';
}

/** A robot's call: standard SAYC openings and responses, then sensible placement. */
export function robotCall(hand: Hand, a: Auction): Call {
  const seat = toCall(a);
  const legal = legalCalls(a);
  const take = (c: Call) => (legal.includes(c) ? c : null);
  const all = entries(a);
  const bids = all.filter((e) => parseBid(e.call));
  const opening = bids[0];
  const partner = partnerOf(seat);
  const myActions = all.filter((e) => e.seat === seat && e.call !== 'P');
  const ourActions = all.filter((e) => sideOf(e.seat) === sideOf(seat) && e.call !== 'P');
  if (myActions.length >= 4) return 'P';

  // nobody has bid: open (or pass)
  if (!opening) return take(openingBid(hand).call) ?? 'P';
  const open = parseBid(opening.call)!;

  // they opened and our side is silent: overcall, double or pass
  if (sideOf(opening.seat) !== sideOf(seat) && !ourActions.length) {
    const quiet = bids.length === 1;
    if (quiet && open.level === 1 && open.strain !== 'NT') return take(directAction(hand, open.strain).call) ?? 'P';
    return 'P';
  }

  // partner opened and this is my first chance to answer
  if (opening.seat === partner && !myActions.length) {
    const quiet = bids.length === 1 && !all.some((e) => e.i > opening.i && e.call === 'X');
    if (quiet) {
      let c: Call = 'P';
      if (open.level === 1 && open.strain === 'NT') c = respondTo1NT(hand).call;
      else if (open.level === 1 && MAJOR(open.strain)) c = respondToMajor(hand, open.strain).call;
      else if (open.level === 1) c = respondToMinor(hand, open.strain as 'C' | 'D');
      else if (open.level === 2 && open.strain === 'C') c = '2D';
      else if (open.level === 2 && open.strain === 'NT') c = hcp(hand) >= 5 ? '3NT' : 'P';
      else c = place(hand, a, seat, legal);
      return take(c) ?? 'P';
    }
    return place(hand, a, seat, legal);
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
      if (pc.strain === 'C') return take(L.H >= 4 ? '2H' : L.S >= 4 ? '2S' : '2D') ?? 'P';
    }
    if (pc && quiet && open.level === 2 && open.strain === 'C' && pc.level === 2 && pc.strain === 'D') return take(rebidAfter2C(hand)) ?? 'P';
  }

  return place(hand, a, seat, legal);
}

/** Run the robots until it's a human's turn or the auction ends. */
export function robotsBid(a: Auction, hands: Record<Seat, Hand>, humans: Seat[]): Auction {
  let cur = a;
  while (!auctionOver(cur) && !humans.includes(toCall(cur))) cur = { ...cur, calls: [...cur.calls, robotCall(hands[toCall(cur)], cur)] };
  return cur;
}
