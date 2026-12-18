/**
 * The coach for Play the computer: live counts, in-play tips, and the after-hand debrief.
 */
import { type Card, type Seat, type Suit, SUITS, SUIT_SYMBOL, nextSeat, partnerOf, sideOf, suitCards, sameCard, tricksNeeded, JACK } from './cards';
import { type PlayState, beats, currentWinner, legalCards, playCard, playedCards, isMaster, isOver } from './play';
import { solveSliced } from './dds';
import { runToEnd } from './slice';
import { t, cardText, seatName } from '../i18n';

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
  const ours = [...s.hands[s.declarer], ...s.hands[partnerOf(s.declarer)]];
  const gone = playedCards(s);
  const outBySuit = Object.fromEntries(SUITS.map((x) => [x, 13 - gone.filter((c) => c.suit === x).length - ours.filter((c) => c.suit === x).length])) as Record<Suit, number>;
  return { won: s.declarerTricks, lost: s.defenderTricks, need: tricksNeeded(level), trumpsOut: s.trump ? outBySuit[s.trump] : null, outBySuit };
}

/** One short, relevant tip for declarer's decision, or null. Fires only where the advice is sound. */
export function tipFor(s: PlayState): string | null {
  const seat = s.turn;
  const hand = s.hands[seat];
  // declarer's two hands, whichever side declares
  const ours = [...s.hands[s.declarer], ...s.hands[partnerOf(s.declarer)]];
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
      // (only while dummy still has trumps to ruff with)
      const ruffsNeeded = suitCards(s.hands[dum], s.trump).length > 0 && SUITS.some((x) => x !== s.trump && suitCards(s.hands[dum], x).length <= 1 && suitCards(s.hands[decl], x).filter((c) => !isMaster(s, c, ours)).length >= 2);
      // drawing trumps needs a trump in the hand on lead
      const canDraw = suitCards(hand, s.trump).length > 0;
      if (!onlyTheirMasterLeft && !ruffsNeeded && canDraw && ourTrumps.length > trumpsOut)
        return t(trumpsOut > 1 ? 'coach.tip.drawMany' : 'coach.tip.drawOne', { n: trumpsOut });
      if (ruffsNeeded) return t('coach.tip.ruffFirst');
    }
    const masters = legal.filter((c) => c.suit !== s.trump && isMaster(s, c, ours));
    if (masters.length)
      return t('coach.tip.master', { card: cardText(masters[0]), sym: sym(masters[0].suit), when: t(s.trump && trumpsOut ? 'coach.tip.masterTrumps' : 'coach.tip.masterAny') });
    return t('coach.tip.lead');
  }
  const led = s.trick[0].card.suit;
  const win = currentWinner(s.trick, s.trump);
  const position = s.trick.length + 1;
  const sideWinning = sideOf(win.seat) === sideOf(seat);
  const safe = sideWinning && (position === 4 || isMaster(s, win.card, [...ours, win.card]));
  const following = hand.some((c) => c.suit === led);
  if (!following) {
    if (safe) return t('coach.tip.throwSafe');
    if (s.trump && hand.some((c) => c.suit === s.trump && beats(c, win.card, led, s.trump))) return t('coach.tip.ruffWin', { sym: sym(led) });
    if (s.trump && hand.some((c) => c.suit === s.trump)) return t('coach.tip.cantRuff');
    return t('coach.tip.discard', { sym: sym(led) });
  }
  if (safe) return t('coach.tip.playLow');
  if (position === 4) return t('coach.tip.fourth');
  if (position === 2) return t('coach.tip.second');
  if (position === 3 && partnerOf(seat) !== win.seat) {
    // leading toward an honor: when second hand plays low, the honor goes up now
    const partnerLed = s.trick[0].seat === partnerOf(seat);
    const unsupportedHonor = hand.some((c) => c.suit === led && c.rank >= JACK && !hand.some((d) => d.suit === led && d.rank === c.rank - 1));
    if (partnerLed && unsupportedHonor) return t('coach.tip.toward');
    return t('coach.tip.third');
  }
  return null;
}

/**
 * The plan before trick one, for declarer in any seat: count sure winners in notrump, losers in a suit contract.
 * Text with **bold** markers.
 */
export function planText(strain: Suit | 'NT', declarer: Seat, need: number, winners: Record<Suit, number>, losers: Record<Suit, number>): string {
  // the opening leader sits on declarer's left
  const seat = seatName(nextSeat(declarer));
  if (strain === 'NT') {
    const total = SUITS.reduce((n, x) => n + winners[x], 0);
    const list = SUITS.map((x) => `${SUIT_SYMBOL[x]} ${winners[x]}`).join(', ');
    const verdict = total >= need ? t('coach.plan.ntEnough') : t('coach.plan.ntShort', { n: need - total });
    return t('coach.plan.nt', { seat, need, total, list, verdict });
  }
  const canLose = 13 - need;
  const count = SUITS.reduce((n, x) => n + losers[x], 0);
  const list = SUITS.map((x) => `${SUIT_SYMBOL[x]} ${losers[x]}`).join(', ');
  const verdict = count <= canLose ? t('coach.plan.suitOk') : t('coach.plan.suitOver', { n: count - canLose });
  return t('coach.plan.suit', { seat, canLose, losers: count, list, verdict });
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
function* valueAfter(s: PlayState, card: Card, budget: number): Generator<void, number | null, void> {
  const next = playCard(s, card);
  const v = yield* solveSliced(next, budget);
  return v === null ? null : TOTAL(next, v);
}

/** Positions bigger than this (cards left in the hand on turn) are too slow to solve on a phone. */
export const MAX_STUDY_CARDS = 11;

/**
 * Analyse one decision double-dummy. Returns null if the position is too big to study:
 * the debrief covers trick 3 onward.
 */
export function reviewDecision(d: Decision, budget = 400_000): DecisionReview | null {
  return runToEnd(reviewThink(d, budget));
}

/** reviewDecision as a generator that stops often, so a screen can study a hand without freezing (see slice.ts). */
export function* reviewThink(d: Decision, budget = 400_000): Generator<void, DecisionReview | null, void> {
  const s = d.before;
  if (s.hands[s.turn].length > MAX_STUDY_CARDS) return null;
  const best = yield* solveSliced(s, budget);
  if (best === null) return null;
  const after = yield* valueAfter(s, d.card, budget);
  if (after === null) return null;
  const defending = sideOf(s.turn) !== sideOf(s.declarer);
  const review: DecisionReview = { trickIndex: s.tricks.length, seat: s.turn, card: d.card, bestTotal: TOTAL(s, best), afterTotal: after };
  if (defending) review.defending = true;
  if (tricksCost(review) > 0) {
    for (const c of legalCards(s.hands[s.turn], s.trick)) {
      if (sameCard(c, d.card)) continue;
      if ((yield* valueAfter(s, c, budget)) === review.bestTotal) {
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
    const beat = r.bestTotal < need && r.afterTotal >= need ? t('coach.rev.defBeat') : '';
    const held = r.better ? t('coach.rev.defHeld', { better: cardText(r.better), n: r.bestTotal }) : t('coach.rev.defHeldAny', { n: r.bestTotal });
    return t('coach.rev.def', { n: r.trickIndex + 1, card: cardText(r.card), held, after: r.afterTotal, beat });
  }
  const lost = r.bestTotal - r.afterTotal;
  const note = r.bestTotal >= need && r.afterTotal < need ? t('coach.rev.declNote') : '';
  const kept = r.better ? t('coach.rev.kept', { better: cardText(r.better), n: r.bestTotal }) : t('coach.rev.keptAny', { n: r.bestTotal });
  const cost = lost === 1 ? t('coach.rev.costOne') : t('coach.rev.costMany', { n: lost });
  return t('coach.rev.decl', { n: r.trickIndex + 1, card: cardText(r.card), seat: seatName(r.seat), kept, cost, note });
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
      const v = runToEnd(valueAfter(st, c, CLAIM_BUDGET)) ?? 0;
      if (declSide ? v > bestV : v < bestV) {
        bestV = v;
        best = c;
      }
    }
    st = playCard(st, best);
  }
  return st;
}
