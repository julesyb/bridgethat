/**
 * The bidding side of Review this hand: how many tricks declarer's side could take in each denomination,
 * with all four hands seen and best play by everyone. From that the review can say which contract was best.
 *
 * Each denomination is a whole deal to solve, so the work runs in the background in short slices.
 */
import { hcp, lengths, partnerOf, type Deal, type Seat, type Strain } from './cards';
import { newPlay, type PlayState } from './play';
import { DDSession } from './dds';

export const STRAINS: Strain[] = ['C', 'D', 'H', 'S', 'NT'];
/** Positions per slice of work, and the most spent on one denomination before it is given up as too slow. */
const SLICE = 20_000;
const CAP = 40_000_000;
const WORK_MS = 12;
const REST_MS = 12;

export class ContractStudy {
  /**
   * tricks for declarer's side in each denomination, with whichever partner declares it better (the opening
   * lead comes from a different seat, which often moves a trick). Missing: not yet known; null: too slow to work out.
   * Until `done` a denomination can still go up by a trick or two, once the other partner has been tried.
   */
  tricks: Partial<Record<Strain, number | null>> = {};
  /** which partner declares each denomination best so far (the seat the study was asked about wins a tie) */
  by: Partial<Record<Strain, Seat>> = {};
  /** every denomination is known from its natural declarer: a fair answer, though not yet checked from the other side */
  ready = false;
  done = false;
  private at = 0;
  private dd: DDSession | null = null;
  private pos: PlayState | null = null;
  private from = 0;
  private listeners = new Set<() => void>();
  /** each denomination solved from both seats: [the seat asked about, its partner] */
  private seats: [Seat, Seat];
  private got: Partial<Record<Strain, [number | null | undefined, number | null | undefined]>> = {};
  /**
   * the jobs in order: every denomination from its natural declarer first (longer trumps, or more points in
   * no trumps), then every denomination from the other partner
   */
  private jobs: [Strain, 0 | 1][];

  constructor(private deal: Deal, declarer: Seat, known: Partial<Record<Strain, number>> = {}) {
    this.seats = [declarer, partnerOf(declarer)];
    const natural = STRAINS.map((strain) => [strain, naturalSide(deal, this.seats, strain)] as [Strain, 0 | 1]);
    this.jobs = [...natural, ...natural.map(([strain, side]) => [strain, (1 - side) as 0 | 1] as [Strain, 0 | 1])];
    for (const [k, v] of Object.entries(known) as [Strain, number][]) {
      this.got[k] = [v, undefined];
      this.publish(k);
    }
  }

  /** Tricks in `strain` with `seat` (one of the two partners) as declarer: undefined until known, null if too slow. */
  tricksFor(strain: Strain, seat: Seat): number | null | undefined {
    const i = this.seats.indexOf(seat);
    return i < 0 ? undefined : this.got[strain]?.[i];
  }

  /** Watch for news. The study only runs in the background while someone is watching it. */
  subscribe(fn: () => void) {
    this.listeners.add(fn);
    if (!this.done) wanted(this);
    return () => {
      this.listeners.delete(fn);
      // nobody is looking: the study waits where it stopped, without holding on to the solver's tables
      if (!this.listeners.size) this.dd?.forget();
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
      const job = this.jobs[this.at];
      if (!job) {
        this.done = true;
        break;
      }
      const [strain, side] = job;
      const pair = (this.got[strain] ??= [undefined, undefined]);
      if (pair[side] !== undefined) {
        this.next(strain);
        continue;
      }
      const seat = this.seats[side];
      if (!this.dd || !this.pos) {
        this.dd = new DDSession(strain === 'NT' ? null : strain, seat);
        this.pos = newPlay(this.deal, strain, seat);
        this.from = this.dd.nodes;
      }
      // the other partner's answer, when known, is nearly always within a trick of this one: a good first guess
      const other = pair[1 - side];
      const v = this.dd.tricks(this.pos, SLICE, typeof other === 'number' ? other : undefined);
      // a check from the other partner gets half the time: if it runs out, the natural declarer's answer stands
      const check = this.at >= STRAINS.length;
      const slow = v === undefined && this.dd.nodes - this.from > (check ? CAP / 2 : CAP);
      if (v !== undefined || slow) {
        pair[side] = v ?? null;
        this.dd = null;
        this.pos = null;
        this.next(strain);
      }
    }
    if (this.done) this.listeners.forEach((fn) => fn());
    return this.done;
  }

  /** Move to the next job and publish what is known of this denomination. */
  private next(strain: Strain) {
    this.at++;
    const changed = this.publish(strain);
    const ready = this.at >= STRAINS.length;
    if (ready && !this.ready) this.ready = true;
    else if (!changed) return;
    this.listeners.forEach((fn) => fn());
  }

  /** The better of the two partners so far in `strain`. True when that changed what the study shows. */
  private publish(strain: Strain): boolean {
    const [a, b] = this.got[strain] ?? [];
    if (a === undefined && b === undefined) return false;
    const nums = [a, b].filter((x): x is number => typeof x === 'number');
    const best = nums.length ? Math.max(...nums) : null;
    const by = best === null ? undefined : a === best ? this.seats[0] : this.seats[1];
    if (this.tricks[strain] === best && this.by[strain] === by) return false;
    this.tricks = { ...this.tricks, [strain]: best };
    const { [strain]: _, ...rest } = this.by;
    this.by = by ? { ...rest, [strain]: by } : rest;
    return true;
  }
}

/** Which of the two partners would usually declare `strain`: longer trumps, or more points in no trumps. Ties go to the first. */
function naturalSide(deal: Deal, seats: [Seat, Seat], strain: Strain): 0 | 1 {
  const [a, b] = seats.map((s) => (strain === 'NT' ? hcp(deal[s]) : lengths(deal[s])[strain]));
  return b > a ? 1 : 0;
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
