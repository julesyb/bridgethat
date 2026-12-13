/**
 * The score pad for a sitting, the way a bridge score sheet is kept: one row per board with the contract,
 * the result, and the points in the We or They column, plus the running totals.
 */
import { sideOf, tricksNeeded, type Seat, type Strain } from './cards';
import { duplicateScore } from './scoring';
import { CHICAGO_DEALS, chicagoDeal, chicagoScore, noPartscores, type Partscores, type Vul } from './chicago';

export interface ScoreRow {
  board: number;
  /** null when all four passed */
  contract: { level: number; strain: Strain; doubled: 0 | 1 | 2; declarer: Seat } | null;
  /** tricks over (+) or under (-) the contract; 0 when made exactly */
  result: number;
  we: number;
  they: number;
  /** Chicago: who was vulnerable on this deal */
  vul?: Vul;
  /** points for your side (we minus they) had everyone played perfectly from trick 3, all four hands seen; set once solved */
  best?: number;
}

export type GameMode = 'chicago' | 'single';

export interface Session {
  we: number;
  they: number;
  hands: number;
  rows?: ScoreRow[];
  /** Chicago: rounds of four deals with carried part-scores; single (or missing): a running total */
  mode?: GameMode;
  parts?: Partscores;
}

export const newSession = (mode: GameMode = 'single'): Session => ({ we: 0, they: 0, hands: 0, rows: [], mode, ...(mode === 'chicago' ? { parts: noPartscores() } : {}) });

/** Chicago: how many deals of the round are played, and whether the round is over. */
export const dealsPlayed = (s: Session) => (s.rows ?? []).length;
export const roundOver = (s: Session) => s.mode === 'chicago' && dealsPlayed(s) >= CHICAGO_DEALS;

/** Add a played board to the pad. Points for North-South go to We, for East-West to They. */
export function addPlayed(s: Session, board: number, c: { level: number; strain: Strain; doubled?: 0 | 1 | 2; declarer?: Seat; vul: boolean }, declarerTricks: number): Session {
  const declarer = c.declarer ?? 'S';
  const doubled = c.doubled ?? 0;
  const k = dealsPlayed(s);
  const chicago = s.mode === 'chicago' ? chicagoScore({ level: c.level, strain: c.strain, doubled }, declarerTricks, c.vul, declarer, s.parts ?? noPartscores(), k === CHICAGO_DEALS - 1) : null;
  const pts = chicago ? chicago.points : duplicateScore({ level: c.level, strain: c.strain, doubled }, declarerTricks, c.vul);
  const ns = sideOf(declarer) === 'NS' ? pts : -pts;
  const row: ScoreRow = {
    board,
    contract: { level: c.level, strain: c.strain, doubled, declarer },
    result: declarerTricks - tricksNeeded(c.level),
    we: Math.max(0, ns),
    they: Math.max(0, -ns),
    ...(chicago ? { vul: chicagoDeal(k).vul } : {}),
  };
  return { ...s, we: s.we + row.we, they: s.they + row.they, hands: s.hands + 1, rows: [...(s.rows ?? []), row], ...(chicago ? { parts: chicago.parts } : {}) };
}

/** Add a board that all four passed: no score, but it is still a row on the sheet. In Chicago the same dealer redeals, so nothing is added. */
export function addPassedOut(s: Session, board: number): Session {
  if (s.mode === 'chicago') return s;
  return { ...s, hands: s.hands + 1, rows: [...(s.rows ?? []), { board, contract: null, result: 0, we: 0, they: 0 }] };
}

/** The points best play would have scored on a board already on the pad, scored exactly as the pad scored it. */
export function bestPoints(before: Session, board: number, c: { level: number; strain: Strain; doubled?: 0 | 1 | 2; declarer?: Seat; vul: boolean }, declarerTricks: number): number {
  const rows = addPlayed(before, board, c, declarerTricks).rows!;
  const r = rows[rows.length - 1];
  return r.we - r.they;
}

/** Note best play's score on row `index`, if that row is still the board it was worked out for. */
export function setBest(s: Session, index: number, board: number, best: number): Session {
  const rows = s.rows ?? [];
  if (!rows[index] || rows[index].board !== board) return s;
  return { ...s, rows: rows.map((r, i) => (i === index ? { ...r, best } : r)) };
}
