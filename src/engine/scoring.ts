/** Duplicate bridge scoring (Laws of Duplicate Bridge, Law 77). */
import { STRAIN_SYMBOL, type Strain } from './cards';

export interface ContractSpec {
  level: number;
  strain: Strain;
  /** 0 = undoubled, 1 = doubled, 2 = redoubled */
  doubled: 0 | 1 | 2;
}

export function trickScore(c: ContractSpec, tricks = c.level): number {
  if (tricks <= 0) return 0;
  const per = c.strain === 'C' || c.strain === 'D' ? 20 : 30;
  const base = c.strain === 'NT' ? 40 + 30 * (tricks - 1) : per * tricks;
  return base * (c.doubled === 2 ? 4 : c.doubled === 1 ? 2 : 1);
}

/** Score from declarer's side. tricksTaken = total tricks declarer won (0-13). */
export function duplicateScore(c: ContractSpec, tricksTaken: number, vulnerable: boolean): number {
  const need = c.level + 6;
  if (tricksTaken >= need) {
    const over = tricksTaken - need;
    const ts = trickScore(c);
    let score = ts;
    score += ts >= 100 ? (vulnerable ? 500 : 300) : 50;
    if (c.level === 6) score += vulnerable ? 750 : 500;
    if (c.level === 7) score += vulnerable ? 1500 : 1000;
    if (c.doubled === 0) score += over * (c.strain === 'C' || c.strain === 'D' ? 20 : 30);
    else score += over * (vulnerable ? 200 : 100) * c.doubled;
    if (c.doubled === 1) score += 50;
    if (c.doubled === 2) score += 100;
    return score;
  }
  const down = need - tricksTaken;
  if (c.doubled === 0) return -down * (vulnerable ? 100 : 50);
  let pen = 0;
  for (let i = 1; i <= down; i++) {
    if (vulnerable) pen += i === 1 ? 200 : 300;
    else pen += i === 1 ? 100 : i <= 3 ? 200 : 300;
  }
  return -pen * c.doubled;
}

/** A made contract's score in parts: trick score, overtricks, the double's bonus, and the rest (part-score, game or slam bonus). */
export function madeParts(c: ContractSpec, tricksTaken: number, vulnerable: boolean, total: number): { tricks: number; over: number; insult: number; bonus: number } {
  const over = Math.max(0, tricksTaken - c.level - 6);
  const tricks = trickScore(c);
  const overPts = c.doubled === 0 ? over * (c.strain === 'C' || c.strain === 'D' ? 20 : 30) : over * (vulnerable ? 200 : 100) * c.doubled;
  const insult = c.doubled === 1 ? 50 : c.doubled === 2 ? 100 : 0;
  return { tricks, over: overPts, insult, bonus: total - tricks - overPts - insult };
}

export function contractLabel(c: ContractSpec): string {
  return `${c.level}${STRAIN_SYMBOL[c.strain]}${c.doubled === 2 ? 'XX' : c.doubled === 1 ? 'X' : ''}`;
}

/** Convert a duplicate score difference to IMPs. */
export function toImps(diff: number): number {
  const scale = [20, 50, 90, 130, 170, 220, 270, 320, 370, 430, 500, 600, 750, 900, 1100, 1300, 1500, 1750, 2000, 2250, 2500, 3000, 3500, 4000];
  const a = Math.abs(diff);
  let imps = 0;
  for (const s of scale) if (a >= s) imps++;
  return Math.sign(diff) * imps;
}
