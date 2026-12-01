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

/**
 * Choose a discard: keep length in suits that can win tricks; throw from the weakest side suit,
 * never a master and never a trump if anything else will do.
 */
function discard(s: PlayState, hand: Hand): Card {
  const nonTrump = hand.filter((c) => c.suit !== s.trump);
  const pool = nonTrump.length ? nonTrump : hand;
  const nonMasters = pool.filter((c) => !isMaster(s, c, hand));
  const p2 = nonMasters.length ? nonMasters : pool;
  const L = lengths(hand);
  // weakest suit first: no honors, then shortest
  const strength = (suit: Suit) => suitCards(hand, suit).reduce((t, c) => t + (c.rank >= 11 ? c.rank - 10 : 0), 0);
  const bySuit = [...new Set(p2.map((c) => c.suit))].sort((a, b) => strength(a) - strength(b) || L[a] - L[b]);
  return lowest(p2.filter((c) => c.suit === bySuit[0]));
}

/** Standard attitude signal when following partner's lead without trying to win: high spot encourages. */
function attitudeCard(follow: Card[]): Card {
  const likeIt = follow.some((c) => c.rank >= 12);
  const spots = follow.filter((c) => c.rank <= 9);
  if (likeIt && spots.length) return highest(spots);
  return lowest(follow);
}

/** Bot choice for whoever is on turn. Plays sound standard bridge without peeking at hidden hands. */
export function botCard(s: PlayState): Card {
  const seat = s.turn;
  const hand = s.hands[seat];
  const legal = legalCards(hand, s.trick);
  if (legal.length === 1) return legal[0];

  if (s.trick.length === 0) return botLead(s, seat, hand);

  const led = s.trick[0].card.suit;
  const win = currentWinner(s.trick, s.trump);
  const partner = partnerOf(seat);
  const partnerWinning = win.seat === partner;
  const following = legal[0].suit === led;
  const winners = legal.filter((c) => beats(c, win.card, led, s.trump));
  const position = s.trick.length + 1; // 2nd, 3rd or 4th to play
  const defending = sideOf(seat) !== sideOf(s.declarer);
  const partnerLed = s.trick[0].seat === partner;

  if (following) {
    if (partnerWinning) {
      // 4th hand, or partner's card can't be beaten: play low (signal if partner led)
      if (position === 4 || isMaster(s, win.card, [...hand, win.card])) return defending && partnerLed ? attitudeCard(legal) : lowest(legal);
      // third hand high: partner's low card can still be beaten by 4th hand, so put up our best (cheapest of equals)
      const above = legal.filter((c) => c.rank > win.card.rank);
      if (position === 3 && above.length && win.card.rank < 11) return cheapestOfTop(above);
      return defending && partnerLed ? attitudeCard(legal) : lowest(legal);
    }
    if (winners.length === 0) return defending && partnerLed ? attitudeCard(legal) : lowest(legal);
    if (position === 2) {
      // second hand low, but cover an honor with an honor, and take a sure trick when it's a master
      if (win.card.rank >= 11) return lowest(winners);
      const master = winners.find((c) => isMaster(s, c, hand));
      if (master && (led === s.trump || s.tricks.length > 0)) return lowest(winners.filter((c) => isMaster(s, c, hand)));
      return lowest(legal);
    }
    if (position === 3) return cheapestOfTop(winners); // third hand high, only as high as needed
    return lowest(winners); // fourth hand: win as cheaply as possible
  }
  // void in the led suit
  if (partnerWinning && (position === 4 || isMaster(s, win.card, [...hand, win.card]))) return discard(s, hand);
  const trumps = s.trump ? legal.filter((c) => c.suit === s.trump) : [];
  const ruffWinners = trumps.filter((c) => beats(c, win.card, led, s.trump));
  if (ruffWinners.length && !(partnerWinning && position === 2)) return lowest(ruffWinners);
  return discard(s, hand);
}

/** From cards that can win, play the lowest of the top sequence (the K from KQ, the ace from A-x). */
function cheapestOfTop(cards: Card[]): Card {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  let pick = sorted[0];
  for (let i = 1; i < sorted.length && sorted[i].rank === pick.rank - 1; i++) pick = sorted[i];
  return pick;
}

function botLead(s: PlayState, seat: Seat, hand: Hand): Card {
  const defending = sideOf(seat) !== sideOf(s.declarer);
  const L = lengths(hand);
  if (s.tricks.length === 0 && defending) return openingLead(s, hand);

  if (defending) {
    // return partner's suit first: the suit partner led most recently
    const p = partnerOf(seat);
    for (let i = s.tricks.length - 1; i >= 0; i--) {
      const t = s.tricks[i];
      if (t.cards[0].seat !== p || t.cards[0].card.suit === s.trump) continue;
      const mine = suitCards(hand, t.cards[0].card.suit);
      if (mine.length) return mine.length === 2 || mine[0].rank >= 12 ? mine[0] : mine[mine.length - 1];
      break;
    }
    // cash a side master from a short suit (it can't set up declarer's honors), or any master near the end
    const sideMasters = hand.filter((c) => c.suit !== s.trump && isMaster(s, c, hand));
    const shortMaster = sideMasters.find((c) => L[c.suit] <= 2);
    if (shortMaster) return shortMaster;
    if (sideMasters.length && s.tricks.length >= 8) return highest(sideMasters);
  } else {
    // declarer side: draw trumps with masters, then cash side masters
    const masters = hand.filter((c) => isMaster(s, c, hand));
    const tm = masters.filter((c) => c.suit === s.trump);
    if (tm.length) return tm[0];
    if (masters.length) return highest(masters);
  }
  // otherwise lead from the longest non-trump suit: top of a sequence, else low
  const pool = hand.filter((c) => c.suit !== s.trump);
  const src = pool.length ? pool : hand;
  const byLen = [...new Set(src.map((c) => c.suit))].sort((a, b) => L[b] - L[a]);
  return leadCardFromHolding(suitCards(hand, byLen[0]), s.trump === null).card;
}

/** Opening lead: longest-and-strongest against notrump; safe or sequence leads against a suit. */
function openingLead(s: PlayState, hand: Hand): Card {
  const L = lengths(hand);
  const hcpIn = (x: Suit) => suitCards(hand, x).reduce((t, c) => t + (c.rank >= 11 ? c.rank - 10 : 0), 0);
  const suits = SUITS.filter((x) => L[x] > 0 && x !== s.trump);
  if (!suits.length) return leadCardFromHolding(suitCards(hand, s.trump!), s.trump === null).card;
  if (s.trump === null) {
    const best = [...suits].sort((a, b) => L[b] - L[a] || hcpIn(b) - hcpIn(a))[0];
    return leadCardFromHolding(suitCards(hand, best), true).card;
  }
  const scored = suits.map((x) => {
    const r = suitCards(hand, x).map((c) => c.rank);
    let score = 0;
    if (r[0] === 14 && r[1] === 13) score += 10; // AK
    else if (r.length >= 2 && r[0] >= 11 && r[1] === r[0] - 1) score += 8; // KQ, QJ, JT: touching honors
    if (r.length === 1 && L[s.trump!] > 0) score += 6; // singleton, hoping to ruff
    if (r[0] === 14 && r[1] !== 13) score -= 6; // don't lead away from an ace
    if (r[0] === 13 && r[1] !== 12) score -= 4; // or from an unsupported king
    if (r[0] === 12 && r[1] !== 11) score -= 2;
    if (r[0] <= 10) score += 2; // safe, passive
    return { x, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return leadCardFromHolding(suitCards(hand, scored[0].x), false).card;
}

export function playAllBots(s: PlayState, humanSeats: Seat[]): PlayState {
  let st = s;
  while (!isOver(st) && !humanSeats.includes(st.turn)) st = playCard(st, botCard(st));
  return st;
}
