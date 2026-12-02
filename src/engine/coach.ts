/**
 * The coach for Play the computer: live counts, in-play tips, and the after-hand debrief.
 */
import { type Card, type Seat, type Suit, SUITS, SUIT_SYMBOL, partnerOf, sideOf, suitCards, sameCard, cardLabel, tricksNeeded, JACK, SEAT_NAME } from './cards';
import { type PlayState, beats, currentWinner, legalCards, playCard, playedCards, isMaster, isOver } from './play';
import { ddTricks } from './dds';

const sym = (s: Suit) => SUIT_SYMBOL[s];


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
  const gone = playedCards(s);
  const outBySuit = Object.fromEntries(SUITS.map((x) => [x, 13 - gone.filter((c) => c.suit === x).length - ours.filter((c) => c.suit === x).length])) as Record<Suit, number>;
  return { won: s.declarerTricks, lost: s.defenderTricks, need: tricksNeeded(level), trumpsOut: s.trump ? outBySuit[s.trump] : null, outBySuit };
}

/** One short, relevant tip for declarer's decision, or null. Fires only where the advice is sound. */
export function tipFor(s: PlayState): string | null {
  const seat = s.turn;
  const hand = s.hands[seat];
  const ours = [...s.hands.N, ...s.hands.S];
  const legal = legalCards(hand, s.trick);
  const count = liveCount(s, 0);
  const trumpsOut = count.trumpsOut ?? 0;

  if (s.trick.length === 0) {
    if (s.trump && trumpsOut > 0) {
      const ourTrumps = suitCards(ours, s.trump);
      const onlyTheirMasterLeft = trumpsOut === 1 && !ourTrumps.some((c) => isMaster(s, c, ours));
      // dummy short in a side suit where declarer has losers: those ruffs need dummy's trumps
      // declarer may be North or South; dummy is declarer's partner
      const decl = s.declarer;
      const dum = partnerOf(decl);
      const ruffsNeeded = SUITS.some((x) => x !== s.trump && suitCards(s.hands[dum], x).length <= 1 && suitCards(s.hands[decl], x).filter((c) => !isMaster(s, c, ours)).length >= 2);
      if (!onlyTheirMasterLeft && !ruffsNeeded && ourTrumps.length > trumpsOut)
        return `The defenders still hold ${trumpsOut} trump${trumpsOut > 1 ? 's' : ''}. Drawing them now stops them ruffing your winners later.`;
      if (ruffsNeeded) return 'Dummy is short in a suit where you have losers. Ruff those losers in dummy before you draw all the trumps.';
    }
    const masters = legal.filter((c) => c.suit !== s.trump && isMaster(s, c, ours));
    if (masters.length)
      return `Your ${cardLabel(masters[0])} is the highest ${sym(masters[0].suit)} left${s.trump && trumpsOut ? ', a sure trick once trumps are drawn' : ': a sure trick whenever you need it'}. Count before you cash.`;
    return 'You are on lead. Which suit can give you the extra tricks you need? Leading toward your high cards usually works best.';
  }
  const led = s.trick[0].card.suit;
  const win = currentWinner(s.trick, s.trump);
  const position = s.trick.length + 1;
  const sideWinning = sideOf(win.seat) === sideOf(seat);
  const safe = sideWinning && (position === 4 || isMaster(s, win.card, [...ours, win.card]));
  const following = hand.some((c) => c.suit === led);
  if (!following) {
    if (safe) return 'Your side has this trick won. Throw away a card you won\u2019t need.';
    if (s.trump && hand.some((c) => c.suit === s.trump && beats(c, win.card, led, s.trump))) return `You have no ${sym(led)} left, so you can ruff with a trump and win the trick.`;
    if (s.trump && hand.some((c) => c.suit === s.trump)) return 'You can\u2019t win this trick even by ruffing. Discard a loser instead of wasting a trump.';
    return `You have no ${sym(led)}. Discard from a suit where your cards can\u2019t win tricks.`;
  }
  if (safe) return 'Your side has this trick won. Play low and save your high cards.';
  if (position === 4) return 'You play last: win as cheaply as you can, or play your lowest card if you can\u2019t win.';
  if (position === 2) return 'Playing second, low is usually right: the last player still has to commit. Exceptions: cover an honor with an honor, or win when it costs nothing.';
  if (position === 3 && partnerOf(seat) !== win.seat) {
    // leading toward an honor: when second hand plays low, the honor goes up now
    const partnerLed = s.trick[0].seat === partnerOf(seat);
    const unsupportedHonor = hand.some((c) => c.suit === led && c.rank >= JACK && !hand.some((d) => d.suit === led && d.rank === c.rank - 1));
    if (partnerLed && unsupportedHonor) return 'You led toward this hand so the honor here could score. If it can win now, play it.';
    return 'Third to play: play high enough to beat what\u2019s showing, but no higher than you need.';
  }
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
  /** true when the card was played by a defender: then fewer declarer tricks is better */
  defending?: boolean;
}

/** Tricks this card cost the player's side, with all four hands visible (0 when it kept the best result). */
export function tricksCost(r: DecisionReview): number {
  return Math.max(0, r.defending ? r.afterTotal - r.bestTotal : r.bestTotal - r.afterTotal);
}

const TOTAL = (s: PlayState, fromHere: number) => s.declarerTricks + fromHere;

/** Node budget for instant checks (claims). Endings this small solve in milliseconds. */
const CLAIM_BUDGET = 200_000;

/** Declarer's final trick total if `card` is played now and everyone plays perfectly afterwards. */
function valueAfter(s: PlayState, card: Card, budget: number): number | null {
  const next = playCard(s, card);
  const v = ddTricks(next, budget);
  return v === null ? null : TOTAL(next, v);
}

/** Positions bigger than this (cards left in the hand on turn) are too slow to solve on a phone. */
export const MAX_STUDY_CARDS = 9;

/**
 * Analyse one decision double-dummy. Returns null if the position is too big to study:
 * endings are fast, so the debrief covers roughly trick 5 onward.
 */
export function reviewDecision(d: Decision, budget = 400_000): DecisionReview | null {
  const s = d.before;
  if (s.hands[s.turn].length > MAX_STUDY_CARDS) return null;
  const best = ddTricks(s, budget);
  if (best === null) return null;
  const after = valueAfter(s, d.card, budget);
  if (after === null) return null;
  const defending = sideOf(s.turn) !== sideOf(s.declarer);
  const review: DecisionReview = { trickIndex: s.tricks.length, seat: s.turn, card: d.card, bestTotal: TOTAL(s, best), afterTotal: after };
  if (defending) review.defending = true;
  if (tricksCost(review) > 0) {
    for (const c of legalCards(s.hands[s.turn], s.trick)) {
      if (sameCard(c, d.card)) continue;
      if (valueAfter(s, c, budget) === review.bestTotal) {
        review.better = c;
        break;
      }
    }
  }
  return review;
}

/** Plain-English coaching for a mistake. */
export function explainReview(r: DecisionReview, need: number): string {
  if (r.defending) {
    // "Trick 7: you played ♥7. The ♥A would have held declarer to 8 tricks; the ♥7 let them take 9."
    const beat = r.bestTotal < need && r.afterTotal >= need ? ' That was the difference between beating the contract and letting it make.' : '';
    const held = r.better ? `The ${cardLabel(r.better)} would have held declarer to ${r.bestTotal} tricks` : `A different card would have held declarer to ${r.bestTotal} tricks`;
    return `Trick ${r.trickIndex + 1}: you played ${cardLabel(r.card)}. ${held}; the ${cardLabel(r.card)} let them take ${r.afterTotal}.${beat}`;
  }
  const who = `from ${SEAT_NAME[r.seat]}`;
  const lost = r.bestTotal - r.afterTotal;
  const contractNote = r.bestTotal >= need && r.afterTotal < need ? ' That was the difference between making and going down.' : '';
  return `Trick ${r.trickIndex + 1}: you played ${cardLabel(r.card)} ${who}.${r.better ? ` ${cardLabel(r.better)} would have kept ${r.bestTotal} tricks within reach` : ` A different card would have kept ${r.bestTotal} tricks within reach`}, and this one cost ${lost === 1 ? 'a trick' : `${lost} tricks`} with all four hands visible.${contractNote}`;
}

/**
 * Can declarer claim every remaining trick? True when, with all cards visible, the rest are declarer's
 * whatever the defenders do. Only checked for endings small enough to solve instantly.
 */
export function canClaimAll(s: PlayState): boolean {
  // Uses only what declarer can see: their two hands and the cards already played.
  // Claimable when every card in the leading hand is a top winner and the defenders hold no trumps.
  if (s.trick.length || sideOf(s.turn) !== sideOf(s.declarer)) return false;
  const lead = s.hands[s.turn];
  if (!lead.length) return false;
  const ours = [...s.hands[s.declarer], ...s.hands[partnerOf(s.declarer)]];
  const gone = playedCards(s);
  const known = (c: Card) => ours.some((o) => sameCard(o, c)) || gone.some((g) => sameCard(g, c));
  const out = (suit: Suit): number[] => {
    const r: number[] = [];
    for (let rank = 2; rank <= 14; rank++) if (!known({ suit, rank })) r.push(rank);
    return r;
  };
  if (s.trump && out(s.trump).length) return false;
  return lead.every((c) => out(c.suit).every((rank) => rank < c.rank));
}

/** Play out a claim quickly: the leader cashes winners, everyone else follows low. Falls back to perfect play if that drops a trick. */
export function playOutClaim(s: PlayState): PlayState {
  const need = s.hands[s.turn].length;
  const start = s.declarerTricks;
  let st = s;
  while (!isOver(st)) {
    const legal = legalCards(st.hands[st.turn], st.trick);
    const pickHigh = st.trick.length === 0;
    const sorted = [...legal].sort((a, b) => a.rank - b.rank);
    st = playCard(st, pickHigh ? sorted[sorted.length - 1] : sorted[0]);
  }
  return st.declarerTricks - start === need ? st : playOutPerfectly(s);
}

/** Finish the hand with perfect play by everyone (used when declarer claims). */
export function playOutPerfectly(s: PlayState): PlayState {
  let st = s;
  while (!isOver(st)) {
    const legal = legalCards(st.hands[st.turn], st.trick);
    const declSide = sideOf(st.turn) === sideOf(st.declarer);
    let best = legal[0];
    let bestV = declSide ? -1 : 99;
    for (const c of legal) {
      const v = valueAfter(st, c, CLAIM_BUDGET) ?? 0;
      if (declSide ? v > bestV : v < bestV) {
        bestV = v;
        best = c;
      }
    }
    st = playCard(st, best);
  }
  return st;
}
