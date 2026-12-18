/**
 * The bidding side of Review this hand: how many tricks declarer's side could take in each denomination,
 * with all four hands seen and best play by everyone. From that the review can say which contract was best.
 *
 * Each denomination is a whole deal to solve, so the work runs in the background in short slices.
 */
import type { Deal, Seat, Strain } from './cards';
import { newPlay, type PlayState } from './play';
import { DDSession } from './dds';

export const STRAINS: Strain[] = ['C', 'D', 'H', 'S', 'NT'];
/** Positions per slice of work, and the most spent on one denomination before it is given up as too slow. */
const SLICE = 20_000;
const CAP = 40_000_000;
const WORK_MS = 12;
const REST_MS = 12;

export class ContractStudy {
  /** tricks for declarer's side in each denomination. Missing: not yet known; null: too slow to work out */
  tricks: Partial<Record<Strain, number | null>> = {};
  done = false;
  private at = 0;
  private dd: DDSession | null = null;
  private pos: PlayState | null = null;
  private from = 0;
  private listeners = new Set<() => void>();

  constructor(private deal: Deal, private declarer: Seat, known: Partial<Record<Strain, number>> = {}) {
    this.tricks = { ...known };
  }

  /** Watch for news. The study only runs in the background while someone is watching it. */
  subscribe(fn: () => void) {
    this.listeners.add(fn);
    if (!this.done) wanted(this);
    return () => {
      this.listeners.delete(fn);
    };
  }

  /** someone is watching */
  get watched(): boolean {
    return this.listeners.size > 0;
  }

  /** Work for about `ms` milliseconds. True once every denomination is settled. */
  run(ms: number): boolean {
    const end = Date.now() + ms;
    while (!this.done && Date.now() < end) {
      const strain = STRAINS[this.at];
      if (strain === undefined) {
        this.done = true;
        break;
      }
      if (this.tricks[strain] !== undefined) {
        this.at++;
        continue;
      }
      if (!this.dd || !this.pos) {
        this.dd = new DDSession(strain === 'NT' ? null : strain, this.declarer);
        this.pos = newPlay(this.deal, strain, this.declarer);
        this.from = this.dd.nodes;
      }
      const v = this.dd.tricks(this.pos, SLICE);
      const slow = v === undefined && this.dd.nodes - this.from > CAP;
      if (v !== undefined || slow) {
        this.tricks = { ...this.tricks, [strain]: v ?? null };
        this.dd = null;
        this.pos = null;
        this.at++;
        this.listeners.forEach((fn) => fn());
      }
    }
    if (this.done) this.listeners.forEach((fn) => fn());
    return this.done;
  }
}

const studies = new WeakMap<Deal, ContractStudy>();
const queue: ContractStudy[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function pump() {
  timer = null;
  // a study nobody watches any more waits where it stopped, so it does not slow down the next hand
  while (queue.length && (queue[0].done || !queue[0].watched)) queue.shift();
  const s = queue[0];
  if (!s) return;
  if (s.run(WORK_MS)) queue.shift();
  if (queue.length) timer = setTimeout(pump, REST_MS);
}

function wanted(s: ContractStudy) {
  if (!queue.includes(s)) queue.push(s);
  if (!timer) timer = setTimeout(pump, REST_MS);
}

/**
 * The contract study of a deal. It runs in the background while it is subscribed to, and picks up where it
 * stopped when it is watched again. The same deal always gets the same study.
 */
export function studyContracts(deal: Deal, declarer: Seat, known: Partial<Record<Strain, number>> = {}): ContractStudy {
  let s = studies.get(deal);
  if (!s) {
    s = new ContractStudy(deal, declarer, known);
    studies.set(deal, s);
  }
  return s;
}

/**
 * The contract worth most to declarer's side: for each denomination every level that makes, scored by `points`.
 * On equal points the lower contract wins (4♥ rather than 5♥). Null when nothing makes or nothing is known.
 * `over`: only contracts that outbid this one count (the other side's contract, when they won the auction).
 * `prefer`: a contract that wins a tie for the most points (the one the bidding guideline points to).
 */
export function bestContract(
  tricks: Partial<Record<Strain, number | null>>,
  points: (tricks: number, level: number, strain: Strain) => number,
  over?: { level: number; strain: Strain },
  prefer?: { level: number; strain: Strain } | null,
): { level: number; strain: Strain; tricks: number; points: number } | null {
  let best: { level: number; strain: Strain; tricks: number; points: number } | null = null;
  for (const strain of STRAINS) {
    const n = tricks[strain];
    if (typeof n !== 'number') continue;
    const from = over ? (STRAINS.indexOf(strain) > STRAINS.indexOf(over.strain) ? over.level : over.level + 1) : 1;
    for (let level = from; level <= Math.min(7, n - 6); level++) {
      const pts = points(n, level, strain);
      const preferred = !!prefer && prefer.level === level && prefer.strain === strain;
      if (!best || pts > best.points || (pts === best.points && preferred)) best = { level, strain, tricks: n, points: pts };
    }
  }
  return best;
}
