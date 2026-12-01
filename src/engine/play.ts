/** Card-play engine: tricks, legality, and simple but sensible defender/declarer bots. */
import { type Card, type Hand, type Seat, type Suit, type Strain, type Deal, nextSeat, partnerOf, sideOf, suitCards, sameCard, SUITS, lengths } from './cards';
import { leadCardFromHolding } from './leads';

export interface PlayedCard {
  seat: Seat;
  card: Card;
}

export interface PlayState {
  hands: Deal;
  trump: Suit | null;
  declarer: Seat;
  leader: Seat;
  turn: Seat;
  trick: PlayedCard[];
  tricks: { cards: PlayedCard[]; winner: Seat }[];
  declarerTricks: number;
  defenderTricks: number;
}

export function newPlay(deal: Deal, strain: Strain, declarer: Seat): PlayState {
  const leader = nextSeat(declarer);
  return {
    hands: { N: [...deal.N], E: [...deal.E], S: [...deal.S], W: [...deal.W] },
    trump: strain === 'NT' ? null : strain,
    declarer,
    leader,
    turn: leader,
    trick: [],
    tricks: [],
    declarerTricks: 0,
    defenderTricks: 0,
  };
}

export function legalCards(hand: Hand, trick: PlayedCard[]): Card[] {
  if (trick.length === 0) return hand;
  const led = trick[0].card.suit;
  const follow = hand.filter((c) => c.suit === led);
  return follow.length ? follow : hand;
}

export function beats(a: Card, b: Card, led: Suit, trump: Suit | null): boolean {
  // does a beat b?
  if (a.suit === b.suit) return a.rank > b.rank;
  if (trump && a.suit === trump) return true;
  if (trump && b.suit === trump) return false;
  return a.suit === led && b.suit !== led;
}

export function currentWinner(trick: PlayedCard[], trump: Suit | null): PlayedCard {
  const led = trick[0].card.suit;
  return trick.reduce((best, p) => (beats(p.card, best.card, led, trump) ? p : best));
}

export function playCard(s: PlayState, card: Card): PlayState {
  const seat = s.turn;
  const hand = s.hands[seat];
  if (!legalCards(hand, s.trick).some((c) => sameCard(c, card))) throw new Error('Illegal card');
  const hands = { ...s.hands, [seat]: hand.filter((c) => !sameCard(c, card)) };
  const trick = [...s.trick, { seat, card }];
  if (trick.length < 4) return { ...s, hands, trick, turn: nextSeat(seat) };
  const w = currentWinner(trick, s.trump);
  const declSide = sideOf(s.declarer);
  const decl = sideOf(w.seat) === declSide;
  return {
    ...s,
    hands,
    trick: [],
    tricks: [...s.tricks, { cards: trick, winner: w.seat }],
    leader: w.seat,
    turn: w.seat,
    declarerTricks: s.declarerTricks + (decl ? 1 : 0),
    defenderTricks: s.defenderTricks + (decl ? 0 : 1),
  };
}

export function isOver(s: PlayState): boolean {
  return s.tricks.length === 13;
}

/** Cards already played (for bots that "remember"). */
export function playedCards(s: PlayState): Card[] {
  return [...s.tricks.flatMap((t) => t.cards.map((p) => p.card)), ...s.trick.map((p) => p.card)];
}

/** Is `card` the highest unplayed card of its suit, excluding cards in `own`? */
export function isMaster(s: PlayState, card: Card, own: Hand): boolean {
  const gone = playedCards(s);
  for (let r = card.rank + 1; r <= 14; r++) {
    const higher = { suit: card.suit, rank: r };
    if (!gone.some((g) => sameCard(g, higher)) && !own.some((o) => sameCard(o, higher))) return false;
  }
  return true;
}

const lowest = (cs: Card[]) => cs.reduce((a, b) => (b.rank < a.rank ? b : a));
const highest = (cs: Card[]) => cs.reduce((a, b) => (b.rank > a.rank ? b : a));

/** Choose a discard: lowest card from the longest side suit that isn't trumps, avoiding masters. */
function discard(s: PlayState, hand: Hand): Card {
  const nonTrump = hand.filter((c) => c.suit !== s.trump);
  const pool = nonTrump.length ? nonTrump : hand;
  const nonMasters = pool.filter((c) => !isMaster(s, c, hand));
  const p2 = nonMasters.length ? nonMasters : pool;
  const L = lengths(hand);
  const bySuit = [...new Set(p2.map((c) => c.suit))].sort((a, b) => L[b] - L[a]);
  return lowest(p2.filter((c) => c.suit === bySuit[0]));
}

/** Bot choice for whoever is on turn. */
export function botCard(s: PlayState): Card {
  const seat = s.turn;
  const hand = s.hands[seat];
  const legal = legalCards(hand, s.trick);
  if (legal.length === 1) return legal[0];

  if (s.trick.length === 0) return botLead(s, seat, hand);

  const led = s.trick[0].card.suit;
  const win = currentWinner(s.trick, s.trump);
  const partnerWinning = win.seat === partnerOf(seat);
  const following = legal[0].suit === led;
  const winners = legal.filter((c) => beats(c, win.card, led, s.trump));
  const last = s.trick.length === 3;

  if (following) {
    if (partnerWinning) {
      // partner's card wins already: play low unless 4th seat and it doesn't matter
      return lowest(legal);
    }
    if (winners.length === 0) return lowest(legal);
    if (s.trick.length === 1) {
      // second hand low, unless we hold a master or can split... keep it simple
      const master = winners.find((c) => isMaster(s, c, hand));
      if (master && (led === s.trump || s.tricks.length > 0 || win.card.rank >= 11)) return lowestWinnerAbove(winners);
      if (win.card.rank >= 11) return lowestWinnerAbove(winners); // cover an honor with an honor
      return lowest(legal);
    }
    // third or fourth hand: win as cheaply as possible
    if (last) return lowestWinnerAbove(winners);
    // third hand high (but only as high as needed)
    return lowestWinnerAbove(winners);
  }
  // void in led suit
  if (partnerWinning) return discard(s, hand);
  const trumps = s.trump ? legal.filter((c) => c.suit === s.trump) : [];
  const ruffWinners = trumps.filter((c) => beats(c, win.card, led, s.trump));
  if (ruffWinners.length) return lowest(ruffWinners);
  return discard(s, hand);
}

function lowestWinnerAbove(ws: Card[]): Card {
  return lowest(ws);
}

function botLead(s: PlayState, seat: Seat, hand: Hand): Card {
  const defending = sideOf(seat) !== sideOf(s.declarer);
  const L = lengths(hand);
  // cash a master in a side suit (not trumps when defending, to avoid helping declarer)
  const masters = hand.filter((c) => isMaster(s, c, hand) && (c.suit !== s.trump || !defending));
  if (s.tricks.length === 0 && defending) {
    // opening lead
    const suits = SUITS.filter((x) => L[x] > 0 && x !== s.trump);
    if (s.trump === null) {
      const longest = suits.sort((a, b) => L[b] - L[a])[0];
      return leadCardFromHolding(suitCards(hand, longest), true).card;
    }
    // vs suit: prefer sequences/AK, then singleton, then partner-safe suits, avoid underleading an ace
    const scored = suits.map((x) => {
      const cs = suitCards(hand, x);
      const r = cs.map((c) => c.rank);
      let score = 0;
      if (r[0] === 14 && r[1] === 13) score += 10;
      else if (r.length >= 2 && r[0] >= 12 && r[1] === r[0] - 1) score += 8;
      if (cs.length === 1 && s.trump && L[s.trump] > 0) score += 6;
      if (r[0] === 14 && r[1] !== 13) score -= 6;
      if (r[0] === 13 && r[1] !== 12) score -= 3;
      if (r[0] <= 10) score += 2;
      return { x, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const x = scored.length ? scored[0].x : (s.trump as Suit);
    return leadCardFromHolding(suitCards(hand, x), false).card;
  }
  if (masters.length) {
    // declarer side: draw trumps first if holding trump masters
    const tm = masters.filter((c) => c.suit === s.trump);
    if (!defending && tm.length) return tm[0];
    const side = masters.filter((c) => c.suit !== s.trump);
    if (side.length) return highest(side);
  }
  // continue partner's suit if known: the suit partner led most recently
  if (defending) {
    const p = partnerOf(seat);
    for (let i = s.tricks.length - 1; i >= 0; i--) {
      const t = s.tricks[i];
      if (t.cards[0].seat === p) {
        const ps = t.cards[0].card.suit;
        const mine = suitCards(hand, ps);
        if (mine.length && ps !== s.trump) return mine.length >= 3 ? mine[0].rank >= 12 ? mine[0] : mine[mine.length - 1] : mine[0];
      }
    }
  }
  // otherwise lead low from the longest non-trump suit
  const pool = hand.filter((c) => c.suit !== s.trump);
  const src = pool.length ? pool : hand;
  const byLen = [...new Set(src.map((c) => c.suit))].sort((a, b) => L[b] - L[a]);
  return lowest(src.filter((c) => c.suit === byLen[0]));
}

export function playAllBots(s: PlayState, humanSeats: Seat[]): PlayState {
  let st = s;
  while (!isOver(st) && !humanSeats.includes(st.turn)) st = playCard(st, botCard(st));
  return st;
}
