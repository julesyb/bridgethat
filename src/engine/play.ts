/** Card-play engine: tricks, legality, and simple but sensible defender/declarer bots. */
import { type Card, type Hand, type Seat, type Suit, type Strain, type Deal, nextSeat, partnerOf, sideOf, suitCards, sameCard, SUITS, SEATS, lengths, suitHcp, JACK, QUEEN, KING, ACE } from './cards';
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
  /** suits each player showed in the auction (four or more cards), when the hand was bid: the opening lead reads them */
  shown?: Partial<Record<Seat, Suit[]>>;
  /** the contract's level, when known: a robot declarer counts its tricks against it */
  level?: number;
}

/** What else the robots may know about the hand: the suits shown in the bidding and the contract's level. */
export interface PlayInfo {
  shown?: Partial<Record<Seat, Suit[]>>;
  level?: number;
}

export function newPlay(deal: Deal, strain: Strain, declarer: Seat, info: PlayInfo = {}): PlayState {
  const leader = nextSeat(declarer);
  return {
    ...(info.shown ? { shown: info.shown } : {}),
    ...(info.level ? { level: info.level } : {}),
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
  const bySuit = [...new Set(p2.map((c) => c.suit))].sort((a, b) => suitHcp(hand, a) - suitHcp(hand, b) || L[a] - L[b]);
  return lowest(p2.filter((c) => c.suit === bySuit[0]));
}

/** Standard attitude signal when following partner's lead without trying to win: high spot encourages. */
function attitudeCard(follow: Card[]): Card {
  const likeIt = follow.some((c) => c.rank >= QUEEN);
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
  // partner's card can't be beaten: we are last to play, or it's the highest card left
  const trickSafe = partnerWinning && (position === 4 || isMaster(s, win.card, [...hand, win.card]));
  // following without trying to win: signal attitude to partner's lead, otherwise just play low
  const followLow = () => (defending && partnerLed ? attitudeCard(legal) : lowest(legal));

  if (following) {
    if (trickSafe) return followLow();
    if (partnerWinning) {
      // third hand high: partner's low card can still be beaten by 4th hand, so put up our best (cheapest of equals)
      const above = legal.filter((c) => c.rank > win.card.rank);
      if (position === 3 && above.length && win.card.rank < JACK) return cheapestOfTop(above);
      return followLow();
    }
    if (winners.length === 0) return followLow();
    const dummy = partnerOf(s.declarer);
    const dummyHolds = (rank: number) => s.hands[dummy].some((c) => c.suit === led && c.rank === rank);
    if (position === 2) {
      // second hand low, but cover an honor with an honor (only the last of touching honors from dummy),
      // and take a sure trick when it's a master
      const fromDummySequence = s.trick[0].seat === dummy && dummyHolds(win.card.rank - 1);
      if (win.card.rank >= JACK && !fromDummySequence) return lowest(winners);
      const master = winners.find((c) => isMaster(s, c, hand));
      if (holdUp(s, seat, legal)) return lowest(legal);
      if (master && (led === s.trump || s.tricks.length > 0)) return lowest(winners.filter((c) => isMaster(s, c, hand)));
      return lowest(legal);
    }
    if (position === 3) return defending ? cheapestOfTop(winners) : cheapestOfTop(winners); // third hand high, only as high as needed
    if (holdUp(s, seat, legal)) return lowest(legal);
    // fourth hand in notrump: hold up the ace once against dummy's long running suit, to cut declarer off from it
    const dummyLength = s.hands[dummy].filter((c) => c.suit === led).length;
    const firstRound = !s.tricks.some((t) => t.cards[0].card.suit === led);
    if (defending && !s.trump && firstRound && win.seat === dummy && dummyLength >= 3 && winners.length === 1 && winners[0].rank === ACE && legal.length >= 2)
      return lowest(legal);
    return lowest(winners); // fourth hand: win as cheaply as possible
  }
  // void in the led suit
  if (trickSafe) return discard(s, hand);
  const trumps = s.trump ? legal.filter((c) => c.suit === s.trump) : [];
  const ruffWinners = trumps.filter((c) => beats(c, win.card, led, s.trump));
  if (ruffWinners.length && !(partnerWinning && position === 3)) return lowest(ruffWinners);
  return discard(s, hand);
}

/** From cards that can win, play the lowest of the top sequence (the K from KQ, the ace from A-x). */
function cheapestOfTop(cards: Card[]): Card {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  let pick = sorted[0];
  for (let i = 1; i < sorted.length && sorted[i].rank === pick.rank - 1; i++) pick = sorted[i];
  return pick;
}

/**
 * Declarer's sure tricks in a suit: cards of ours with no unplayed higher card outside our two hands,
 * capped by the longer holding (we can't cash more rounds than that).
 */
function topTricks(s: PlayState, x: Suit, a: Hand, b: Hand): number {
  const both = [...a, ...b].filter((c) => c.suit === x);
  const tops = both.filter((c) => isMaster(s, c, both)).length;
  return Math.min(tops, Math.max(suitCards(a, x).length, suitCards(b, x).length));
}

/** Declarer's sure tricks in all suits, from what declarer can see: their own hand and dummy. */
function sureTricks(s: PlayState, a: Hand, b: Hand): number {
  return SUITS.reduce((n, x) => n + topTricks(s, x, a, b), 0);
}

/**
 * Can declarer's side make the contract by cashing its sure tricks? With no level known
 * (a hand played without a contract), treat it as yes, which keeps the simple cash-out play.
 */
function enoughTricks(s: PlayState, seat: Seat): boolean {
  if (!s.level) return true;
  const sure = sureTricks(s, s.hands[seat], s.hands[partnerOf(seat)]);
  return s.declarerTricks + sure >= s.level + 6;
}

/**
 * Notrump hold-up: with a single stopper in the defenders' suit, duck until the hand that may hold
 * the rest of their suit is likely out of it (the Rule of 7: hold up 7 minus our combined length times).
 */
function holdUp(s: PlayState, seat: Seat, legal: Card[]): boolean {
  if (s.trump || sideOf(seat) !== sideOf(s.declarer) || !s.level) return false;
  const led = s.trick[0].card.suit;
  if (sideOf(s.trick[0].seat) === sideOf(seat)) return false;
  const mine = s.hands[seat], other = s.hands[partnerOf(seat)];
  const both = [...mine, ...other].filter((c) => c.suit === led);
  if (both.filter((c) => isMaster(s, c, both)).length !== 1) return false;
  if (legal.filter((c) => c.suit === led).length < 2) return false;
  if (enoughTricks(s, seat)) return false;
  const playedOurs = s.tricks.flatMap((t) => t.cards).filter((p) => sideOf(p.seat) === sideOf(seat) && p.card.suit === led).length;
  const rounds = s.tricks.filter((t) => t.cards[0].card.suit === led).length + 1;
  return rounds <= 7 - (both.length + playedOurs);
}

/**
 * A suit for notrump declarer to set up when cashing out won't make: the longest combined holding
 * that isn't all sure tricks already. Leads toward the hand with the honors, or the top of a sequence.
 */
function developLead(s: PlayState, seat: Seat): Card | null {
  const hand = s.hands[seat], other = s.hands[partnerOf(seat)];
  const options = SUITS.filter((x) => suitCards(hand, x).length > 0).map((x) => {
    const len = suitCards(hand, x).length + suitCards(other, x).length;
    return { x, len, spare: len - topTricks(s, x, hand, other), hcp: suitHcp(hand, x) + suitHcp(other, x) };
  }).filter((o) => o.spare > 0 && o.len >= 5);
  if (!options.length) return null;
  options.sort((a, b) => b.len - a.len || b.hcp - a.hcp);
  const x = options[0].x;
  const mine = suitCards(hand, x).sort((a, b) => b.rank - a.rank);
  const theirs = suitCards(other, x).sort((a, b) => b.rank - a.rank);
  const both = [...mine, ...theirs];
  // the honors are opposite: lead low toward them
  if (theirs.length && theirs[0].rank > mine[0].rank && theirs[0].rank >= 10) return mine[mine.length - 1];
  // cash a master from the long hand first
  if (isMaster(s, mine[0], both) && mine.length >= theirs.length) return mine[0];
  // knock out their stopper with the top of a sequence
  if (mine.length >= 2 && mine[0].rank >= 10 && mine[1].rank === mine[0].rank - 1) return mine[0];
  return mine[mine.length - 1];
}

/**
 * A suit contract where the short-trump hand has ruffs to take: lead a loser from the long hand
 * in a suit the short hand is void in, so it ruffs before trumps are drawn. (Leading into a singleton
 * as well lost tricks in testing: it gives the defenders a trick first.)
 */
function ruffLead(s: PlayState, seat: Seat): Card | null {
  const trump = s.trump!;
  const hand = s.hands[seat], other = s.hands[partnerOf(seat)];
  if (suitCards(other, trump).length === 0 || suitCards(other, trump).length > suitCards(hand, trump).length) return null;
  const both = [...hand, ...other];
  for (const x of SUITS) {
    if (x === trump || suitCards(other, x).length) continue;
    const losers = suitCards(hand, x).filter((c) => !isMaster(s, c, both));
    if (losers.length) return lowest(losers);
  }
  return null;
}

/** Trumps the defenders may still hold: all trumps not yet played and not in declarer's or dummy's hand. */
function trumpsOutstanding(s: PlayState, ours: Hand): number {
  if (!s.trump) return 0;
  const gone = playedCards(s).filter((c) => c.suit === s.trump).length;
  return 13 - gone - ours.filter((c) => c.suit === s.trump).length;
}

/**
 * The hand with fewer trumps still has ruffs to take: it is short (0-1 cards) in a side suit
 * where the other hand has more losers than that.
 */
function ruffsNeeded(s: PlayState, a: Hand, b: Hand): boolean {
  const trump = s.trump!;
  const [short, long] = suitCards(a, trump).length <= suitCards(b, trump).length ? [a, b] : [b, a];
  if (!suitCards(short, trump).length) return false;
  const both = [...a, ...b];
  return SUITS.some((x) => {
    if (x === trump) return false;
    const n = suitCards(short, x).length;
    const losers = suitCards(long, x).filter((c) => !isMaster(s, c, both)).length;
    return n <= 1 && losers > n;
  });
}

/** Seats that have shown out of a suit (failed to follow to it). */
export function knownVoids(s: PlayState): Record<Seat, Set<Suit>> {
  const v: Record<Seat, Set<Suit>> = { N: new Set(), E: new Set(), S: new Set(), W: new Set() };
  for (const t of [...s.tricks.map((x) => x.cards), s.trick]) {
    if (!t.length) continue;
    const led = t[0].card.suit;
    for (const p of t) if (p.card.suit !== led) v[p.seat].add(led);
  }
  return v;
}

/**
 * Suits that would give a ruff-sluff if led: both opponents are known to be void in them
 * and at least one of them may still hold a trump. Uses only what `seat` can see.
 */
export function ruffSluffSuits(s: PlayState, seat: Seat): Set<Suit> {
  const bad = new Set<Suit>();
  const trump = s.trump;
  if (!trump) return bad;
  const dummy = partnerOf(s.declarer);
  const dummyShown = s.tricks.length > 0 || s.trick.length > 0;
  // whose cards this player sees: their own, dummy once it is down, and declarer's when playing dummy's cards
  const sees = (o: Seat) => o === seat || (o === dummy && dummyShown) || (seat === dummy && o === s.declarer) || (seat === s.declarer && o === dummy);
  const voids = knownVoids(s);
  const seen = SEATS.filter(sees).flatMap((o) => s.hands[o]);
  const unseenTrumps = 13 - playedCards(s).filter((c) => c.suit === trump).length - seen.filter((c) => c.suit === trump).length;
  const opps = [nextSeat(seat), partnerOf(nextSeat(seat))];
  const isVoid = (o: Seat, x: Suit) => (sees(o) ? !s.hands[o].some((c) => c.suit === x) : voids[o].has(x));
  const mayRuff = (o: Seat) => (sees(o) ? s.hands[o].some((c) => c.suit === trump) : !voids[o].has(trump) && unseenTrumps > 0);
  if (!opps.some(mayRuff)) return bad;
  for (const x of SUITS) if (x !== trump && opps.every((o) => isVoid(o, x))) bad.add(x);
  return bad;
}

function botLead(s: PlayState, seat: Seat, hand: Hand): Card {
  const pick = chooseLead(s, seat, hand);
  const bad = ruffSluffSuits(s, seat);
  if (!bad.has(pick.suit)) return pick;
  // don't give a ruff-sluff when anything else will do: lead from the longest other side suit, else a trump
  const L = lengths(hand);
  const others = [...new Set(hand.map((c) => c.suit))].filter((x) => !bad.has(x) && x !== s.trump).sort((a, b) => L[b] - L[a]);
  if (others.length) {
    const masters = hand.filter((c) => others.includes(c.suit) && isMaster(s, c, hand));
    if (masters.length) return highest(masters);
    return leadCardFromHolding(suitCards(hand, others[0]), false).card;
  }
  const trumps = s.trump ? suitCards(hand, s.trump) : [];
  return trumps.length ? trumps[trumps.length - 1] : pick;
}

function chooseLead(s: PlayState, seat: Seat, hand: Hand): Card {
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
      if (mine.length) return mine.length === 2 || mine[0].rank >= QUEEN ? mine[0] : mine[mine.length - 1];
      break;
    }
    // cash a side master from a short suit (it can't set up declarer's honors), or any master near the end
    const sideMasters = hand.filter((c) => c.suit !== s.trump && isMaster(s, c, hand));
    const shortMaster = sideMasters.find((c) => L[c.suit] <= 2);
    if (shortMaster) return shortMaster;
    if (sideMasters.length && s.tricks.length >= 8) return highest(sideMasters);
  } else if (s.trump) {
    // declarer side: draw trumps while the defenders still have any, then cash side masters
    const trump = s.trump;
    const other = s.hands[partnerOf(seat)];
    const masters = hand.filter((c) => isMaster(s, c, hand));
    const out = trumpsOutstanding(s, [...hand, ...other]);
    if (out > 0 && ruffsNeeded(s, hand, other)) {
      const r = ruffLead(s, seat);
      if (r) return r;
    }
    if (out > 0) {
      const tm = masters.filter((c) => c.suit === trump);
      if (tm.length) return tm[0];
      // no top trump, but the length is ours: draw anyway, unless the short hand still has ruffs to take
      const mine = suitCards(hand, trump);
      const ourLength = mine.length + suitCards(other, trump).length;
      if (mine.length && ourLength > out && !ruffsNeeded(s, hand, other)) {
        return mine.length >= 2 && mine[0].rank >= 10 && mine[1].rank === mine[0].rank - 1 ? mine[0] : mine[mine.length - 1];
      }
    }
    const side = masters.filter((c) => c.suit !== trump);
    if (side.length) return highest(side);
  } else {
    // notrump: cash out when that makes the contract, otherwise set up a long suit first
    if (!enoughTricks(s, seat)) {
      const dev = developLead(s, seat);
      if (dev) return dev;
    }
    const masters = hand.filter((c) => isMaster(s, c, hand));
    if (masters.length) return highest(masters);
  }
  // otherwise lead from the longest non-trump suit: top of a sequence, else low
  const pool = hand.filter((c) => c.suit !== s.trump);
  const src = pool.length ? pool : hand;
  const byLen = [...new Set(src.map((c) => c.suit))].sort((a, b) => L[b] - L[a]);
  return leadCardFromHolding(suitCards(hand, byLen[0]), s.trump === null).card;
}

/**
 * Opening lead: partner's suit when partner bid one; otherwise longest-and-strongest against notrump,
 * and safe or sequence leads against a suit. Suits declarer's side bid are poor leads.
 */
function openingLead(s: PlayState, hand: Hand): Card {
  const L = lengths(hand);
  const me = s.turn;
  const partnerSuits = s.shown?.[partnerOf(me)] ?? [];
  const theirSuits = [...(s.shown?.[s.declarer] ?? []), ...(s.shown?.[partnerOf(s.declarer)] ?? [])];
  const suits = SUITS.filter((x) => L[x] > 0 && x !== s.trump);
  if (!suits.length) return leadCardFromHolding(suitCards(hand, s.trump!), s.trump === null).card;
  if (s.trump === null) {
    // partner's suit (the one they bid first), unless they bid one declarer's side also bid
    const pSuit = partnerSuits.find((x) => L[x] > 0 && !theirSuits.includes(x));
    if (pSuit) return leadCardFromHolding(suitCards(hand, pSuit), true).card;
    const len = (x: Suit) => L[x] - (theirSuits.includes(x) ? 2 : 0);
    const best = [...suits].sort((a, b) => len(b) - len(a) || suitHcp(hand, b) - suitHcp(hand, a))[0];
    return leadCardFromHolding(suitCards(hand, best), true).card;
  }
  const scored = suits.map((x) => {
    const r = suitCards(hand, x).map((c) => c.rank);
    let score = 0;
    if (r[0] === ACE && r[1] === KING) score += 10; // AK
    else if (r.length >= 2 && r[0] >= JACK && r[1] === r[0] - 1) score += 8; // KQ, QJ, JT: touching honors
    if (r.length === 1 && r[0] < JACK && L[s.trump!] > 0) score += 6; // low singleton, hoping to ruff
    if (r.length === 1 && r[0] === ACE) score -= 3; // a singleton ace is better kept as an entry
    if (r.length === 2 && r[0] === QUEEN) score -= 4; // Qx: likely to cost the queen
    if (r[0] === ACE && r[1] !== KING) score -= 6; // don't lead away from an ace
    if (r[0] === KING && r[1] !== QUEEN) score -= 4; // or from an unsupported king
    if (r[0] === QUEEN && r[1] !== JACK) score -= 2;
    if (r[0] <= 10) score += 2; // safe, passive
    if (partnerSuits.includes(x) && !theirSuits.includes(x)) score += 9; // partner's suit
    else if (theirSuits.includes(x)) score -= 3; // declarer's side bid it: their tricks, not ours
    return { x, score };
  });
  scored.sort((a, b) => b.score - a.score);
  // when every side suit is unattractive, a trump lead is the quiet choice
  const trumps = suitCards(hand, s.trump!);
  if (scored[0].score < 0 && trumps.length >= 2 && trumps.length <= 3 && trumps[0].rank < QUEEN) return trumps[trumps.length - 1];
  return leadCardFromHolding(suitCards(hand, scored[0].x), false).card;
}

export function playAllBots(s: PlayState, humanSeats: Seat[]): PlayState {
  let st = s;
  while (!isOver(st) && !humanSeats.includes(st.turn)) st = playCard(st, botCard(st));
  return st;
}
