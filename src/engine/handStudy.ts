/**
 * The study behind Review this hand: where the points went in a played hand, from the opening lead.
 *
 * With all four hands visible (double dummy), the solver works out the most tricks declarer could still take at
 * the start of each trick. Turned into points, that is the score best play would still reach. Where it moves
 * during a trick, a card in that trick changed it; each card is checked in turn, and for a card that cost its own
 * side, a card that would have kept the score is found.
 *
 * Seeing all four hands, the solver sometimes finds a card nobody at the table could have known to play. So each
 * of your own costly cards is checked again on a handful of layouts of the cards you could not see (keeping what
 * the play had shown, such as a player who could not follow suit). If the better card only wins on the real
 * layout, it is marked as a guess.
 *
 * The work runs in small slices (see `run`), so it can go on in the background while the screen stays smooth.
 * One solver serves the whole hand: what it learns on one position speeds up the next.
 * Easy positions come first (the last tricks), so most of the story is ready quickly; the opening lead,
 * a full 52-card deal, comes last.
 */
import { makeRng, sameCard, shuffle, sideOf, SUITS, type Card, type Seat, type Suit } from './cards';
import { newPlay, playCard, legalCards, type PlayState } from './play';
import { DDSession } from './dds';
import type { PlaySetup } from './setup';

/** Positions per slice of solver work: a few milliseconds. */
const SLICE = 20_000;
/** Most work spent on one position before it is given up as too slow (from trick 3 on, then for tricks 1 and 2). */
const CAP_LATE = 4_000_000;
const CAP_EARLY = 60_000_000;
/** Layouts tried when checking whether a better card could have been found without seeing all four hands. */
const SAMPLES = 8;
const CAP_SAMPLE = 1_500_000;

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
  /** for your own cards: true when `better` only wins with the cards where they lay (it could not have been known), false when it was the better card on most layouts too */
  guess?: boolean;
}

/** The play state at the start of trick `k` (0-based), replayed from the deal. */
export function stateAtTrick(setup: PlaySetup, final: PlayState, k: number): PlayState {
  let st = newPlay(setup.deal, setup.strain, setup.declarer ?? 'S');
  for (const tr of final.tricks.slice(0, k)) for (const pc of tr.cards) st = playCard(st, pc.card);
  return st;
}

/** The seats `you` plays: your own, and dummy's or declarer's when your side declares (the person plays both hands). */
export function seatsOf(you: Seat, declarer: Seat): (s: Seat) => boolean {
  const ours = sideOf(you) === sideOf(declarer);
  return (s) => s === you || (ours && sideOf(s) === sideOf(you));
}

export class HandStudy {
  /** declarer's best total at the start of trick k (index 0..12); index 13 is the real result. undefined: not yet; null: too slow */
  readonly best: (number | null | undefined)[] = new Array(14).fill(undefined);
  /** the cards that moved it, per trick */
  readonly changes: (ScoreChange[] | null | undefined)[] = new Array(13).fill(undefined);
  done = false;
  /** bumped whenever something new is known */
  version = 0;
  private dd: DDSession | null;
  private gen: Generator<void, void, void>;
  private starts: PlayState[] = [];
  private listeners = new Set<() => void>();

  constructor(
    readonly setup: PlaySetup,
    readonly final: PlayState,
    readonly you: Seat = 'S',
  ) {
    this.dd = new DDSession(final.trump, final.declarer);
    this.best[13] = final.declarerTricks;
    let st = newPlay(setup.deal, setup.strain, setup.declarer ?? 'S');
    for (const tr of final.tricks) {
      this.starts.push(st);
      for (const pc of tr.cards) st = playCard(st, pc.card);
    }
    this.gen = this.work();
    if (final.tricks.length < 13) this.finish();
  }

  /** How much of the work is done, 0 to 1 (by steps, not by time). */
  get progress(): number {
    const b = this.best.slice(0, 13).filter((x) => x !== undefined).length;
    const c = this.changes.filter((x) => x !== undefined).length;
    return this.done ? 1 : (b + c) / 26;
  }

  /** Work for about `ms` milliseconds. True when everything is done. */
  run(ms: number): boolean {
    const t0 = Date.now();
    const v = this.version;
    while (!this.done && Date.now() - t0 < ms) if (this.gen.next().done) this.finish();
    if (this.version !== v) this.listeners.forEach((f) => f());
    return this.done;
  }

  /** Work to the end, however long it takes (tests). */
  runAll(): this {
    while (!this.run(1e9));
    return this;
  }

  /** Watch for news. The study only runs in the background while someone is watching it. */
  subscribe(f: () => void): () => void {
    this.listeners.add(f);
    if (!this.done) wanted(this);
    return () => {
      this.listeners.delete(f);
      // nobody is looking: the study waits where it stopped, without holding on to the solver's tables
      if (!this.listeners.size) this.dd?.forget();
    };
  }

  /** someone is watching */
  get watched(): boolean {
    return this.listeners.size > 0;
  }

  private finish() {
    this.done = true;
    this.dd = null; // the solver's tables can be large: let them go
    this.version++;
  }

  private set<T>(arr: T[], i: number, v: T) {
    arr[i] = v;
    this.version++;
  }

  private *work(): Generator<void, void, void> {
    // the last tricks first: quick to solve, and each answer is a good first guess for the trick before
    for (let k = 12; k >= 2; k--) this.set(this.best, k, yield* this.bestAt(k, CAP_LATE));
    for (let k = 2; k < 13; k++) this.set(this.changes, k, yield* this.trickChanges(k, CAP_LATE));
    // whether your costly cards could have been found without seeing every hand
    yield* this.checkGuesses();
    // then the opening lead and trick 2: a full deal, much slower
    for (let k = 1; k >= 0; k--) this.set(this.best, k, yield* this.bestAt(k, CAP_EARLY));
    for (let k = 0; k < 2; k++) this.set(this.changes, k, yield* this.trickChanges(k, CAP_EARLY));
  }

  private *checkGuesses(): Generator<void, void, void> {
    const mine = seatsOf(this.you, this.final.declarer);
    for (let k = 2; k < 13; k++)
      for (const ch of this.changes[k] ?? []) {
        if (!ch.better || !mine(ch.seat)) continue;
        const g = yield* this.isGuess(ch);
        if (g !== null) ch.guess = g;
        this.version++;
      }
  }

  /** Solve one position (tricks still to come for declarer's side), slice by slice; null when it takes more than `cap`. */
  private *solve(pos: PlayState, guess: number | undefined, cap: number): Generator<void, number | null, void> {
    if (pos.tricks.length >= 13) return 0;
    const dd = this.dd!;
    const from = dd.nodes;
    for (;;) {
      const v = dd.tricks(pos, SLICE, guess);
      if (v !== undefined) return v;
      if (dd.nodes - from > cap) return null;
      yield;
    }
  }

  private *bestAt(k: number, cap: number): Generator<void, number | null, void> {
    const st = this.starts[k];
    const next = this.best[k + 1];
    const v = yield* this.solve(st, typeof next === 'number' ? next - st.declarerTricks : undefined, cap);
    return v === null ? null : st.declarerTricks + v;
  }

  /** The cards in trick `k` that moved declarer's best total, in the order they were played. */
  private *trickChanges(k: number, cap: number): Generator<void, ScoreChange[] | null, void> {
    const a = this.best[k];
    const b = this.best[k + 1];
    if (typeof a !== 'number' || typeof b !== 'number') return null;
    const out: ScoreChange[] = [];
    let st = this.starts[k];
    let cur = a;
    const cards = this.final.tricks[k].cards;
    for (let i = 0; i < cards.length; i++) {
      const pc = cards[i];
      const next = playCard(st, pc.card);
      // the last card of a trick lands on the next trick's start, already solved
      let after: number;
      if (i === cards.length - 1) after = b;
      else {
        const left = yield* this.solve(next, cur - next.declarerTricks, cap);
        if (left === null) return null;
        after = next.declarerTricks + left;
      }
      if (after !== cur) {
        const ch: ScoreChange = {
          trick: k,
          seat: pc.seat,
          card: pc.card,
          before: cur,
          after,
        };
        // a worse card for its own side: find one that would have kept the old total
        const declSide = sideOf(pc.seat) === sideOf(st.declarer);
        if (declSide ? after < cur : after > cur) {
          for (const alt of legalCards(st.hands[pc.seat], st.trick)) {
            if (sameCard(alt, pc.card)) continue;
            const n2 = playCard(st, alt);
            const l2 = yield* this.solve(n2, cur - n2.declarerTricks, cap);
            if (l2 !== null && n2.declarerTricks + l2 === cur) {
              ch.better = alt;
              this.before.set(ch, st);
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

  /** the position each costly card was played from */
  private before = new WeakMap<ScoreChange, PlayState>();

  /**
   * Was the better card a guess? Deal the cards the player could not see in a few other ways (keeping each
   * hidden hand's size and the suits it has shown out of) and compare the two cards on each layout.
   * null when it can't be told (the opening tricks are too slow to sample).
   */
  private *isGuess(ch: ScoreChange): Generator<void, boolean | null, void> {
    const st = this.before.get(ch);
    if (!st || !ch.better || st.tricks.length < 2) return null;
    const declarer = st.declarer;
    const dummy = partner(declarer);
    const declSide = sideOf(ch.seat) === sideOf(declarer);
    // declarer sees dummy and their own hand; a defender sees their own hand and dummy (face up after the lead)
    const seen = new Set<Seat>(declSide ? [declarer, dummy] : [ch.seat, dummy]);
    const hidden = (['N', 'E', 'S', 'W'] as Seat[]).filter((s) => !seen.has(s));
    const voids = shownOut(st);
    const pool = hidden.flatMap((s) => st.hands[s]);
    const rng = makeRng(ch.trick * 131 + ch.card.rank * 7 + SUITS.indexOf(ch.card.suit));
    let gain = 0;
    let n = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const hands = layout(
        rng,
        pool,
        hidden.map((s) => ({
          seat: s,
          size: st.hands[s].length,
          voids: voids[s],
        })),
      );
      if (!hands) continue;
      const pos: PlayState = { ...st, hands: { ...st.hands, ...hands } };
      const p1 = playCard(pos, ch.card);
      const p2 = playCard(pos, ch.better);
      const a = yield* this.solve(p1, undefined, CAP_SAMPLE);
      if (a === null) continue;
      const b = yield* this.solve(p2, undefined, CAP_SAMPLE);
      if (b === null) continue;
      const d = p2.declarerTricks + b - (p1.declarerTricks + a);
      gain += declSide ? d : -d;
      n++;
    }
    if (n < SAMPLES / 2) return null;
    return gain / n < 0.5;
  }
}

const partner = (s: Seat): Seat => ({ N: 'S', S: 'N', E: 'W', W: 'E' })[s] as Seat;

/** The suits each seat has shown out of: it did not follow when that suit was led. */
function shownOut(st: PlayState): Record<Seat, Set<Suit>> {
  const out: Record<Seat, Set<Suit>> = {
    N: new Set(),
    E: new Set(),
    S: new Set(),
    W: new Set(),
  };
  for (const tr of [...st.tricks.map((t) => t.cards), st.trick]) {
    const led = tr[0]?.card.suit;
    for (const pc of tr.slice(1)) if (pc.card.suit !== led) out[pc.seat].add(led);
  }
  return out;
}

/** Deal `pool` to the given seats at random, each getting `size` cards and none of the suits it is void in. */
function layout(rng: () => number, pool: Card[], seats: { seat: Seat; size: number; voids: Set<Suit> }[]): Partial<Record<Seat, Card[]>> | null {
  for (let tries = 0; tries < 60; tries++) {
    const cards = shuffle(rng, pool);
    const out: Partial<Record<Seat, Card[]>> = {};
    let ok = true;
    // the cards only one seat can hold go there first, the rest fill in
    const free: Card[] = [];
    const [a, b] = seats;
    const ha: Card[] = [];
    const hb: Card[] = [];
    for (const c of cards) {
      if (a.voids.has(c.suit) && b.voids.has(c.suit)) ok = false;
      else if (a.voids.has(c.suit)) hb.push(c);
      else if (b.voids.has(c.suit)) ha.push(c);
      else free.push(c);
    }
    if (!ok || ha.length > a.size || hb.length > b.size) continue;
    while (ha.length < a.size) ha.push(free.pop()!);
    hb.push(...free);
    if (hb.length !== b.size) continue;
    out[a.seat] = ha;
    out[b.seat] = hb;
    return out;
  }
  return null;
}

/** Best play's total for the hand: from the opening lead when known, else from trick 3 while the first tricks are worked out. */
export function bestTotal(s: HandStudy): number | null {
  if (typeof s.best[0] === 'number') return s.best[0];
  return typeof s.best[2] === 'number' ? s.best[2] : null;
}

// ---------- running studies in the background ----------

const studies = new WeakMap<PlayState, HandStudy>();
/** unfinished studies someone is watching, the most recently asked for first */
const queue: HandStudy[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

/** Milliseconds of work per slice, and the rest between slices so the screen keeps moving. */
const WORK_MS = 12;
const REST_MS = 12;

function pump() {
  timer = null;
  // a study nobody watches any more waits where it stopped, so it does not slow down the next hand
  while (queue.length && (queue[0].done || !queue[0].watched)) queue.shift();
  const s = queue[0];
  if (!s) return;
  if (s.run(WORK_MS)) queue.shift();
  if (queue.length) timer = setTimeout(pump, REST_MS);
}

/** Put a study at the front of the queue and make sure the queue is running. */
function wanted(s: HandStudy) {
  const i = queue.indexOf(s);
  if (i > 0) queue.splice(i, 1);
  if (i !== 0) queue.unshift(s);
  if (!timer) timer = setTimeout(pump, REST_MS);
}

/**
 * The study of a finished hand. It runs in the background while it is subscribed to, and picks up where it
 * stopped when it is watched again. The same hand always gets the same study, so leaving and coming back does
 * not start it again.
 */
export function studyHand(setup: PlaySetup, final: PlayState, you: Seat = 'S'): HandStudy {
  let s = studies.get(final);
  if (!s) {
    s = new HandStudy(setup, final, you);
    studies.set(final, s);
  }
  return s;
}
