/**
 * The score pad for a sitting, the way a bridge score sheet is kept: one row per board with the contract,
 * the result, and the points in the We or They column, plus the running totals.
 */
import { sideOf, tricksNeeded, type Seat, type Strain } from './cards';
import { duplicateScore } from './scoring';

export interface ScoreRow {
  board: number;
  /** null when all four passed */
  contract: { level: number; strain: Strain; doubled: 0 | 1 | 2; declarer: Seat } | null;
  /** tricks over (+) or under (-) the contract; 0 when made exactly */
  result: number;
  we: number;
  they: number;
}

export interface Session {
  we: number;
  they: number;
  hands: number;
  rows?: ScoreRow[];
}

export const newSession = (): Session => ({ we: 0, they: 0, hands: 0, rows: [] });

/** Add a played board to the pad. Points for North-South go to We, for East-West to They. */
export function addPlayed(s: Session, board: number, c: { level: number; strain: Strain; doubled?: 0 | 1 | 2; declarer?: Seat; vul: boolean }, declarerTricks: number): Session {
  const declarer = c.declarer ?? 'S';
  const doubled = c.doubled ?? 0;
  const pts = duplicateScore({ level: c.level, strain: c.strain, doubled }, declarerTricks, c.vul);
  const ns = sideOf(declarer) === 'NS' ? pts : -pts;
  const row: ScoreRow = { board, contract: { level: c.level, strain: c.strain, doubled, declarer }, result: declarerTricks - tricksNeeded(c.level), we: Math.max(0, ns), they: Math.max(0, -ns) };
  return { we: s.we + row.we, they: s.they + row.they, hands: s.hands + 1, rows: [...(s.rows ?? []), row] };
}

/** Add a board that all four passed: no score, but it is still a row on the sheet. */
export function addPassedOut(s: Session, board: number): Session {
  return { ...s, hands: s.hands + 1, rows: [...(s.rows ?? []), { board, contract: null, result: 0, we: 0, they: 0 }] };
}
