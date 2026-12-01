/**
 * The coach for Play the computer: live counts, in-play tips, and the after-hand debrief.
 */
import { type Card, type Seat, type Suit, SUITS, SUIT_SYMBOL, partnerOf, sideOf, suitCards, sameCard, cardLabel } from './cards';
import { type PlayState, currentWinner, legalCards, playCard } from './play';
import { ddTricks } from './dds';

const sym = (s: Suit) => SUIT_SYMBOL[s];

function played(s: PlayState): Card[] {
  return [...s.tricks.flatMap((t) => t.cards.map((p) => p.card)), ...s.trick.map((p) => p.card)];
}

/** Is this the highest card of its suit still in play (ignoring the holder's own cards)? */
function isMaster(s: PlayState, card: Card, ownSide: Card[]): boolean {
  const gone = played(s);
  for (let r = card.rank + 1; r <= 14; r++) {
    const c = { suit: card.suit, rank: r };
    if (!gone.some((g) => sameCard(g, c)) && !ownSide.some((o) => sameCard(o, c))) return false;
  }
  return true;
}

export interface LiveCount {
  won: number;
  lost: number;
  need: number;
  /** trumps the defenders still hold (null in notrump) */
  trumpsOut: number | null;
  /** cards the defenders still hold in each suit */
  outBySuit: Record<Suit, number>;
}

/** What a good declarer keeps track of, updated every card. Defenders' cards are counted, not peeked at: unseen = 13 - played - ours. */
export function liveCount(s: PlayState, level: number): LiveCount {
  const ours = [...s.hands.N, ...s.hands.S];
  const gone = played(s);
  const outBySuit = Object.fromEntries(SUITS.map((x) => [x, 13 - gone.filter((c) => c.suit === x).length - ours.filter((c) => c.suit === x).length])) as Record<Suit, number>;
  return { won: s.declarerTricks, lost: s.defenderTricks, need: level + 6, trumpsOut: s.trump ? outBySuit[s.trump] : null, outBySuit };
}

/** One short, relevant tip for the human's decision, or null. */
export function tipFor(s: PlayState): string | null {
  const seat = s.turn;
  const hand = s.hands[seat];
  const ours = [...s.hands.N, ...s.hands.S];
  const legal = legalCards(hand, s.trick);
  const count = liveCount(s, 0);

  if (s.trick.length === 0) {
    if (s.trump && count.trumpsOut && count.trumpsOut > 0 && suitCards(ours, s.trump).length > count.trumpsOut)
      return `The defenders still hold ${count.trumpsOut} trump${count.trumpsOut > 1 ? 's' : ''}. Drawing them first stops them ruffing your winners, unless you still need dummy's trumps for ruffing.`;
    const masters = legal.filter((c) => c.suit !== s.trump && isMaster(s, c, ours));
    if (masters.length) return `Your ${cardLabel(masters[0])} is the highest ${sym(masters[0].suit)} left: a sure trick whenever you need it. Count before you cash.`;
    return 'You are on lead. Which suit can give you the extra tricks you need? Leading toward your high cards usually works best.';
  }
  const led = s.trick[0].card.suit;
  const win = currentWinner(s.trick, s.trump);
  const sideWinning = sideOf(win.seat) === sideOf(seat);
  const following = hand.some((c) => c.suit === led);
  if (!following) {
    if (sideWinning) return 'Your side is already winning this trick. Throw away a card you won’t need.';
    if (s.trump && hand.some((c) => c.suit === s.trump)) return `You have no ${sym(led)} left, so you can ruff with a trump and win the trick.`;
    return `You have no ${sym(led)}. Discard from a suit where your cards can’t win tricks.`;
  }
  if (sideWinning) return 'Your side is already winning. Play low and save your high cards.';
  if (s.trick.length === 3) return 'You play last: win as cheaply as you can, or play your lowest card if you can’t win.';
  if (s.trick.length === 1 && win.card.rank < 11) return 'Second hand low: with the last player still to come on your side, there’s usually no need to rush your high card.';
  if (s.trick.length === 2 && partnerOf(seat) !== win.seat) return 'Third to play: play high enough to beat what’s showing, but no higher than you need.';
  return null;
}

/** A decision the human made during the hand. */
export interface Decision {
  /** position just before the card was played */
  before: PlayState;
  card: Card;
}

export interface DecisionReview {
  trickIndex: number;
  seat: Seat;
  card: Card;
  /** declarer tricks achievable before this card / after it, best play from here (including tricks already won) */
  bestTotal: number;
  afterTotal: number;
  /** a card that would have kept the best result */
  better?: Card;
}

const TOTAL = (s: PlayState, fromHere: number) => s.declarerTricks + fromHere;

/**
 * Analyse one decision double-dummy. Returns null if the position is too big to solve within the budget.
 * Cheap for endings (under ~9 cards each); early-hand positions usually return null.
 */
export function reviewDecision(d: Decision, budget = 400_000): DecisionReview | null {
  const s = d.before;
  const pos = { hands: s.hands, trump: s.trump, declarer: s.declarer, turn: s.turn, trick: s.trick };
  const best = ddTricks(pos, budget);
  if (best === null) return null;
  const valueAfter = (card: Card): number | null => {
    const next = playCard(s, card);
    const v = ddTricks({ hands: next.hands, trump: next.trump, declarer: next.declarer, turn: next.turn, trick: next.trick }, budget);
    return v === null ? null : TOTAL(next, v);
  };
  const after = valueAfter(d.card);
  if (after === null) return null;
  const review: DecisionReview = { trickIndex: s.tricks.length, seat: s.turn, card: d.card, bestTotal: TOTAL(s, best), afterTotal: after };
  if (after < review.bestTotal) {
    for (const c of legalCards(s.hands[s.turn], s.trick)) {
      if (sameCard(c, d.card)) continue;
      if (valueAfter(c) === review.bestTotal) {
        review.better = c;
        break;
      }
    }
  }
  return review;
}

/** Plain-English coaching for a mistake. */
export function explainReview(r: DecisionReview, need: number): string {
  const who = r.seat === 'N' ? 'from dummy' : 'from your hand';
  const lost = r.bestTotal - r.afterTotal;
  const contractNote = r.bestTotal >= need && r.afterTotal < need ? ' That was the difference between making and going down.' : '';
  return `Trick ${r.trickIndex + 1}: you played ${cardLabel(r.card)} ${who}.${r.better ? ` ${cardLabel(r.better)} would have kept ${r.bestTotal} tricks within reach` : ` A different card would have kept ${r.bestTotal} tricks within reach`}, and this one cost ${lost === 1 ? 'a trick' : `${lost} tricks`} against best defense.${contractNote}`;
}
