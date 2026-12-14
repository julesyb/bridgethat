/**
 * The score pad for a sitting, the way a bridge score sheet is kept: one row per board with the contract,
 * the result, and the points in the We or They column, plus the running totals.
 */
import { sideOf, tricksNeeded, type Deal, type Seat, type Strain } from './cards';
import { duplicateScore } from './scoring';
import { CHICAGO_DEALS, chicagoDeal, chicagoScore, noPartscores, type Partscores, type Vul } from './chicago';
import { honorsIn, newRubber, rubberScore, rubberVul, rubberWon, type Honors } from './rubber';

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
  /** rubber: honors held on this deal, already inside we or they */
  honors?: Honors;
  /** rubber: the bonus for winning the rubber on this deal, already inside we or they */
  bonus?: number;
  /** points for your side (we minus they) had everyone played perfectly from trick 3, all four hands seen; set once solved */
  best?: number;
}

export type GameMode = 'chicago' | 'rubber' | 'single';

export interface Session {
  we: number;
  they: number;
  hands: number;
  rows?: ScoreRow[];
  /** Chicago: rounds of four deals with carried part-scores; single (or missing): a running total */
  mode?: GameMode;
  parts?: Partscores;
  /** rubber: games won by each side */
  games?: Partscores;
}

export const newSession = (mode: GameMode = 'single'): Session => ({ we: 0, they: 0, hands: 0, rows: [], mode, ...(mode === 'chicago' ? { parts: noPartscores() } : mode === 'rubber' ? newRubber() : {}) });

/** Chicago: how many deals of the round are played. */
export const dealsPlayed = (s: Session) => (s.rows ?? []).length;
/** The game is over: Chicago after its four deals, a rubber once a side has two games. Single hands never end. */
export const roundOver = (s: Session) => (s.mode === 'chicago' ? dealsPlayed(s) >= CHICAGO_DEALS : s.mode === 'rubber' ? rubberWon(s.games ?? { NS: 0, EW: 0 }) : false);

/** Add a played board to the pad. Points for North-South go to We, for East-West to They. */
export function addPlayed(s: Session, board: number, c: { level: number; strain: Strain; doubled?: 0 | 1 | 2; declarer?: Seat; vul: boolean; deal?: Deal }, declarerTricks: number): Session {
  const declarer = c.declarer ?? 'S';
  const doubled = c.doubled ?? 0;
  const k = dealsPlayed(s);
  const chicago = s.mode === 'chicago' ? chicagoScore({ level: c.level, strain: c.strain, doubled }, declarerTricks, c.vul, declarer, s.parts ?? noPartscores(), k === CHICAGO_DEALS - 1) : null;
  const rub = s.mode === 'rubber' ? { games: s.games ?? { NS: 0, EW: 0 }, parts: s.parts ?? noPartscores() } : null;
  const rubber = rub ? rubberScore({ level: c.level, strain: c.strain, doubled }, declarerTricks, declarer, rub) : null;
  const pts = rubber ? rubber.points : chicago ? chicago.points : duplicateScore({ level: c.level, strain: c.strain, doubled }, declarerTricks, c.vul);
  const ns = sideOf(declarer) === 'NS' ? pts : -pts;
  // honors only exist at rubber, and only when the dealt cards are known
  const honors = rub && c.deal ? honorsIn(c.deal, c.strain) : null;
  const row: ScoreRow = {
    board,
    contract: { level: c.level, strain: c.strain, doubled, declarer },
    result: declarerTricks - tricksNeeded(c.level),
    we: Math.max(0, ns) + (honors?.side === 'NS' ? honors.points : 0),
    they: Math.max(0, -ns) + (honors?.side === 'EW' ? honors.points : 0),
    ...(honors ? { honors } : {}),
    ...(rubber?.bonus ? { bonus: rubber.bonus } : {}),
    ...(chicago ? { vul: chicagoDeal(k).vul } : rub ? { vul: rubberVul(rub.games) } : {}),
  };
  return { ...s, we: s.we + row.we, they: s.they + row.they, hands: s.hands + 1, rows: [...(s.rows ?? []), row], ...(chicago ? { parts: chicago.parts } : rubber ? rubber.state : {}) };
}

/** Add a board that all four passed: no score, but it is still a row on the sheet. In Chicago the same dealer redeals, so nothing is added. */
export function addPassedOut(s: Session, board: number): Session {
  if (s.mode === 'chicago') return s;
  // rubber: nothing is written down, and the deal passes to the next player
  if (s.mode === 'rubber') return { ...s, hands: s.hands + 1 };
  return { ...s, hands: s.hands + 1, rows: [...(s.rows ?? []), { board, contract: null, result: 0, we: 0, they: 0 }] };
}

/** The points best play would have scored on a board already on the pad, scored exactly as the pad scored it. */
export function bestPoints(before: Session, board: number, c: { level: number; strain: Strain; doubled?: 0 | 1 | 2; declarer?: Seat; vul: boolean; deal?: Deal }, declarerTricks: number): number {
  const rows = addPlayed(before, board, c, declarerTricks).rows!;
  const r = rows[rows.length - 1];
  return r.we - r.they;
}
