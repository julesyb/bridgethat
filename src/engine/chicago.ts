/**
 * Chicago (four-deal bridge), as Bridge That plays it (docs/BRIDGE_RULES.md 8.5): four deals a round, the dealer
 * moving round the table from North, vulnerability none, dealer's side, dealer's side, both. Part-scores carry
 * within the round; a game by either side wipes them. A part-score on deal 4 that makes no game scores 100.
 * No honors, no rubber bonus.
 */
import { sideOf, type Seat } from './cards';
import { duplicateScore, trickScore, type ContractSpec } from './scoring';
import type { FreshDeal } from './setup';
import { freshDeal } from './setup';

export const CHICAGO_DEALS = 4;
export type Vul = 'None' | 'NS' | 'EW' | 'Both';
export interface Partscores {
  NS: number;
  EW: number;
}
export const noPartscores = (): Partscores => ({ NS: 0, EW: 0 });

const DEALERS: Seat[] = ['N', 'E', 'S', 'W'];

/** Dealer and vulnerability for deal k of a round (0-based). */
export function chicagoDeal(k: number): { dealer: Seat; vul: Vul } {
  const i = ((k % CHICAGO_DEALS) + CHICAGO_DEALS) % CHICAGO_DEALS;
  const dealer = DEALERS[i];
  const vul: Vul = i === 0 ? 'None' : i === 3 ? 'Both' : sideOf(dealer);
  return { dealer, vul };
}

/** A new deal for position k of a round: the cards, and the round's dealer and vulnerability. Board = k + 1. */
export function chicagoFresh(k: number): FreshDeal {
  const { dealer, vul } = chicagoDeal(k);
  return { ...freshDeal(k + 1), dealer, vul };
}

/**
 * Points for one played deal, from the declaring side's view (negative when the defenders score),
 * and the part-scores carried to the next deal.
 */
export function chicagoScore(c: ContractSpec, tricks: number, vulnerable: boolean, declarer: Seat, parts: Partscores, lastDeal: boolean): { points: number; parts: Partscores } {
  const dup = duplicateScore(c, tricks, vulnerable);
  if (tricks < c.level + 6) return { points: dup, parts };
  const ts = trickScore(c);
  // duplicate gives every made contract its own game or part-score bonus; Chicago adds up part-scores instead
  const base = dup - (ts >= 100 ? (vulnerable ? 500 : 300) : 50);
  const side = sideOf(declarer);
  const total = parts[side] + ts;
  if (total >= 100) return { points: base + (vulnerable ? 500 : 300), parts: noPartscores() };
  return { points: base + (lastDeal ? 100 : 0), parts: { ...parts, [side]: total } };
}
