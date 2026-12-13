/**
 * Where the points went in a played hand.
 *
 * With all four hands visible (double dummy), the solver works out the most tricks declarer could still take at
 * the start of each trick. Turned into points, that is the score best play would still reach. Where it moves
 * between two tricks, a card in that trick changed the score; the card is found by checking each one in turn.
 *
 * A whole 52-card deal is too slow to solve on a phone, so the study starts at trick 3 (11 cards each).
 */
import { sameCard, sideOf, type Card, type Seat } from './cards';
import { newPlay, playCard, legalCards, type PlayState } from './play';
import { ddTricks } from './dds';
import type { PlaySetup } from './setup';

/** The first trick (0-based) the solver studies: trick 3. */
export const STUDY_FROM = 2;
/** Node budget for one position. Positions from trick 3 on solve well inside it (typically a few hundredths of a second). */
export const PATH_BUDGET = 3_000_000;

/** The play state at the start of trick `k` (0-based), replayed from the deal. */
export function stateAtTrick(setup: PlaySetup, final: PlayState, k: number): PlayState {
  let st = newPlay(setup.deal, setup.strain, setup.declarer ?? 'S');
  for (const tr of final.tricks.slice(0, k)) for (const pc of tr.cards) st = playCard(st, pc.card);
  return st;
}

/** Declarer's total tricks with best play by everyone from the start of trick `k`, or null when too slow to solve. */
export function bestFrom(setup: PlaySetup, final: PlayState, k: number, budget = PATH_BUDGET): number | null {
  if (k >= final.tricks.length) return final.declarerTricks;
  const st = stateAtTrick(setup, final, k);
  const v = ddTricks(st, budget);
  return v === null ? null : st.declarerTricks + v;
}

/** A card that changed what best play would reach. */
export interface ScoreChange {
  /** 0-based trick */
  trick: number;
  seat: Seat;
  card: Card;
  /** declarer's best total before and after this card */
  before: number;
  after: number;
  /** a card that would have kept `before`, when the card was a mistake by that seat */
  better?: Card;
}

/**
 * The cards in trick `k` that moved declarer's best total, in the order they were played.
 * `before` is the best total at the start of the trick (from bestFrom).
 */
export function changesInTrick(setup: PlaySetup, final: PlayState, k: number, before: number, budget = PATH_BUDGET): ScoreChange[] | null {
  const out: ScoreChange[] = [];
  let st = stateAtTrick(setup, final, k);
  let cur = before;
  for (const pc of final.tricks[k].cards) {
    const next = playCard(st, pc.card);
    const left = next.tricks.length >= 13 ? 0 : ddTricks(next, budget);
    if (left === null) return null;
    const after = next.declarerTricks + left;
    if (after !== cur) {
      const ch: ScoreChange = { trick: k, seat: pc.seat, card: pc.card, before: cur, after };
      // a worse card for its own side: find one that would have kept the old total
      const declSide = sideOf(pc.seat) === sideOf(st.declarer);
      if (declSide ? after < cur : after > cur) {
        for (const alt of legalCards(st.hands[pc.seat], st.trick)) {
          if (sameCard(alt, pc.card)) continue;
          const n2 = playCard(st, alt);
          const l2 = n2.tricks.length >= 13 ? 0 : ddTricks(n2, budget);
          if (l2 !== null && n2.declarerTricks + l2 === cur) {
            ch.better = alt;
            break;
          }
        }
      }
      out.push(ch);
      cur = after;
    }
    st = next;
  }
  return out;
}
