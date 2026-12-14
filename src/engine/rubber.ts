/**
 * Rubber bridge: the first side to win two games wins the rubber.
 * Trick points for a made contract go below the line and count towards game (100); a game by either side wipes
 * both part-scores. Everything else (overtricks, slam and doubling bonuses, penalties) goes above the line.
 * A side that has won a game is vulnerable. The rubber bonus is 700 when won two games to none, 500 at two to one.
 * The deal passes round the table from North. No honors.
 */
import { sideOf, type Seat } from './cards';
import { duplicateScore, trickScore, type ContractSpec } from './scoring';
import { noPartscores, type Partscores, type Vul } from './chicago';
import { freshDeal, type FreshDeal } from './setup';

export interface RubberState {
  /** games won by each side */
  games: Partscores;
  /** part-scores towards the next game */
  parts: Partscores;
}
export const newRubber = (): RubberState => ({ games: { NS: 0, EW: 0 }, parts: noPartscores() });

const DEALERS: Seat[] = ['N', 'E', 'S', 'W'];
const other = (side: 'NS' | 'EW') => (side === 'NS' ? 'EW' : 'NS');

export const rubberWon = (games: Partscores) => games.NS >= 2 || games.EW >= 2;
export const rubberVul = (games: Partscores): Vul => (games.NS && games.EW ? 'Both' : games.NS ? 'NS' : games.EW ? 'EW' : 'None');

/** A new deal: `dealt` hands have been dealt so far in the rubber (passed-out ones included), `n` is its number on the pad. */
export function rubberFresh(dealt: number, n: number, games: Partscores): FreshDeal {
  return { ...freshDeal(n), dealer: DEALERS[((dealt % 4) + 4) % 4], vul: rubberVul(games) };
}

/**
 * Points for one played deal, from the declaring side's view (negative when the defenders score), and the rubber after it.
 * `bonus` is the rubber bonus, already inside `points`, when this deal ended the rubber.
 */
export function rubberScore(c: ContractSpec, tricks: number, declarer: Seat, r: RubberState): { points: number; state: RubberState; bonus: number } {
  const side = sideOf(declarer);
  const vulnerable = r.games[side] > 0;
  const dup = duplicateScore(c, tricks, vulnerable);
  if (tricks < c.level + 6) return { points: dup, state: r, bonus: 0 };
  const ts = trickScore(c);
  // duplicate gives every made contract its own game or part-score bonus; rubber has neither, only games and the rubber
  const base = dup - (ts >= 100 ? (vulnerable ? 500 : 300) : 50);
  const total = r.parts[side] + ts;
  if (total < 100) return { points: base, state: { ...r, parts: { ...r.parts, [side]: total } }, bonus: 0 };
  const games = { ...r.games, [side]: r.games[side] + 1 };
  const bonus = games[side] >= 2 ? (games[other(side)] === 0 ? 700 : 500) : 0;
  return { points: base + bonus, state: { games, parts: noPartscores() }, bonus };
}
