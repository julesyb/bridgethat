/**
 * Rubber bridge: the first side to win two games wins the rubber.
 * Trick points for a made contract go below the line and count towards game (100); a game by either side wipes
 * both part-scores. Everything else (overtricks, slam and doubling bonuses, penalties) goes above the line.
 * A side that has won a game is vulnerable. The rubber bonus is 700 when won two games to none, 500 at two to one.
 * The deal passes round the table from North.
 * Honors: 100 for four of the five top trumps (A K Q J 10) in one hand, 150 for all five, 150 for all four aces
 * in one hand at notrump. They go above the line to the side that held them, declarer or defender, made or not.
 */
import { sideOf, type Deal, type Seat, type Strain } from './cards';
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

export interface Honors {
  side: 'NS' | 'EW';
  seat: Seat;
  points: 100 | 150;
}
/** Honors held in one hand on this deal, if any. `deal` is the thirteen cards each seat was dealt. */
export function honorsIn(deal: Deal, strain: Strain): Honors | null {
  for (const seat of DEALERS) {
    const n = deal[seat].filter((c) => (strain === 'NT' ? c.rank === 14 : c.suit === strain && c.rank >= 10)).length;
    if (strain === 'NT' ? n === 4 : n === 5) return { side: sideOf(seat), seat, points: 150 };
    if (strain !== 'NT' && n === 4) return { side: sideOf(seat), seat, points: 100 };
  }
  return null;
}

/** One figure on a rubber pad, in the We (NS) or They (EW) column. */
export interface PadEntry {
  side: 'NS' | 'EW';
  points: number;
  /** what it is for, so a learner can read the pad */
  kind: 'tricks' | 'over' | 'insult' | 'slam' | 'down' | 'honors' | 'rubber';
  /** the row of the sheet it came from */
  row: number;
}
export interface RubberPad {
  /** above the line, in the order written (the first sits just above the line) */
  above: PadEntry[];
  /** below the line: each game is its own block, ruled off once someone reaches 100; the last block may be unfinished */
  games: PadEntry[][];
}

/**
 * A rubber's sheet as it is written on paper: the trick score of each bid-and-made contract below the line,
 * everything else (overtricks, the double's bonus, slam bonuses, undertricks, honors, the rubber bonus) above it.
 * Worked out from the rows alone, so sheets saved before the split read the same way.
 */
export function rubberPad(rows: { contract: { level: number; strain: Strain; doubled: 0 | 1 | 2; declarer: Seat } | null; result: number; we: number; they: number; vul?: Vul; honors?: Honors; bonus?: number }[]): RubberPad {
  const above: PadEntry[] = [];
  const games: PadEntry[][] = [[]];
  let parts = { NS: 0, EW: 0 };
  rows.forEach((r, i) => {
    const k = r.contract;
    if (r.honors) above.push({ side: r.honors.side, points: r.honors.points, kind: 'honors', row: i });
    if (!k) return;
    const side = sideOf(k.declarer);
    const col = (s: 'NS' | 'EW') => (s === 'NS' ? r.we : r.they) - (r.honors?.side === s ? r.honors.points : 0);
    if (r.result < 0) {
      above.push({ side: other(side), points: col(other(side)), kind: 'down', row: i });
      return;
    }
    const vul = !!r.vul && (r.vul === 'Both' || r.vul === side);
    const below = trickScore(k);
    const insult = k.doubled === 1 ? 50 : k.doubled === 2 ? 100 : 0;
    const slam = k.level === 6 ? (vul ? 750 : 500) : k.level === 7 ? (vul ? 1500 : 1000) : 0;
    const bonus = r.bonus ?? 0;
    const over = col(side) - below - insult - slam - bonus;
    games[games.length - 1].push({ side, points: below, kind: 'tricks', row: i });
    if (over > 0) above.push({ side, points: over, kind: 'over', row: i });
    if (insult) above.push({ side, points: insult, kind: 'insult', row: i });
    if (slam) above.push({ side, points: slam, kind: 'slam', row: i });
    if (bonus) above.push({ side, points: bonus, kind: 'rubber', row: i });
    parts = { ...parts, [side]: parts[side] + below };
    if (parts[side] >= 100) {
      parts = { NS: 0, EW: 0 };
      games.push([]);
    }
  });
  if (!games[games.length - 1].length && games.length > 1) games.pop();
  return { above, games };
}
