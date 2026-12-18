/**
 * Robot strength for Play the computer.
 * - beginner: friendly robots that sometimes play loosely
 * - intermediate: sound standard defense (botCard)
 * - advanced: standard defense, plus near-perfect play once the hand is down to its last few tricks;
 *   as declarer, it plans every card from trick one by simulation
 * - expert: as advanced, but starts solving earlier and weighs more layouts
 *
 * No robot looks at hidden cards. In the ending, advanced robots deal out a handful of random layouts
 * of the cards they cannot see (consistent with every void shown so far), solve each one double-dummy,
 * and play the card that does best on average.
 *
 * Before the ending, an advanced declarer does the same with rollouts in place of the solver: on each
 * layout it tries every distinct card and plays the hand out with standard play for all four seats.
 * It plays the card that makes the contract on the most layouts, then the one that takes most tricks.
 * A full double-dummy solve from trick one is too slow for a phone (seconds per card), and the rollouts,
 * at a few milliseconds a card, take almost all of the gain: see docs/BIDDING_AUDIT.md, section 9.
 *
 * The thinking is a generator (robotThink) that stops after every solve and rollout, so a screen can run it
 * a few milliseconds at a time (runInSlices) and keep moving while a robot thinks. robotCard runs it straight through.
 */
import { type Card, type Deal, type Seat, type Suit, SEATS, SUITS, partnerOf, sideOf } from './cards';
import { type PlayState, botCard, legalCards, playCard, playedCards, knownVoids, isOver } from './play';
import { solveSliced } from './dds';
import { runToEnd } from './slice';

export type Level = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export const LEVELS: { id: Level; title: string; blurb: string }[] = [
  { id: 'beginner', title: 'Easy', blurb: 'Relaxed robots who make the odd slip.' },
  { id: 'intermediate', title: 'Medium', blurb: 'Solid club-level defenders.' },
  { id: 'advanced', title: 'Hard', blurb: 'Sharp defenders who rarely slip, and a declarer who plans the hand.' },
  { id: 'expert', title: 'Expert', blurb: 'Sharpest defenders and declarer.' },
];

/** Cards left in a hand at which advanced robots switch to solving the ending. */
const PERFECT_ENDING = 7;
/** Random layouts of the hidden cards solved per decision. */
const SAMPLES = 8;
/** In the ending, the time a robot may spend on one card once it has solved this many layouts. */
const MIN_SAMPLES = 3;
const ENDING_MS = 600;
/** Expert robots start solving with more cards left, over more layouts. */
const EXPERT_ENDING = 8;
const EXPERT_SAMPLES = 10;
/** Layouts a declaring robot plays out per card before the ending, and the time it may spend on one card. */
const ROLLOUTS = 12;
const EXPERT_ROLLOUTS = 16;
const ROLLOUT_MS = 300;
/** It completes this many layouts if it can, so its choice means something, but never past the hard limit. */
const MIN_ROLLOUTS = 3;
const HARD_MS = 800;

/** The seats whose cards the player on turn can see: their own (declarer's too when playing dummy) and dummy. */
export function visibleSeats(s: PlayState): Seat[] {
  const dummy = partnerOf(s.declarer);
  const me = s.turn === dummy ? s.declarer : s.turn;
  return [...new Set([me, dummy])];
}

/**
 * A random deal of the cards hidden from the player on turn, consistent with what they know:
 * each hidden hand keeps its size and gets nothing in a suit it has shown out of.
 * Returns null if no consistent layout turns up (it always exists, so this is only a safety net).
 */
export function sampleHidden(s: PlayState, rng: () => number): Deal | null {
  const seen = visibleSeats(s);
  const hidden = SEATS.filter((x) => !seen.includes(x));
  // sorted, so nothing about where the hidden cards really are leaks into the sample
  const pool = hidden.flatMap((x) => s.hands[x]).sort((a, b) => SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) || a.rank - b.rank);
  const voids = knownVoids(s);
  for (let attempt = 0; attempt < 20; attempt++) {
    const deal: Deal = { ...s.hands };
    const room: Record<string, number> = {};
    hidden.forEach((x) => {
      deal[x] = [];
      room[x] = s.hands[x].length;
    });
    const open = (x: Seat, suit: Suit) => !voids[x].has(suit) && room[x] > 0;
    // place the cards only one hidden hand can hold first, then the rest at random
    const forced: Card[] = [];
    const free: Card[] = [];
    for (const c of pool) (hidden.filter((x) => !voids[x].has(c.suit)).length === 1 ? forced : free).push(c);
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [free[i], free[j]] = [free[j], free[i]];
    }
    let ok = true;
    for (const c of [...forced, ...free]) {
      const choices = hidden.filter((x) => open(x, c.suit));
      if (!choices.length) {
        ok = false;
        break;
      }
      // with a choice, weight by room left so both hands fill evenly
      const x = choices.length === 1 || rng() * (room[choices[0]] + room[choices[1]]) < room[choices[0]] ? choices[0] : choices[1];
      deal[x] = [...deal[x], c];
      room[x]--;
    }
    if (ok) return deal;
  }
  return null;
}

/**
 * One card from each group of equivalent cards: touching cards in a suit (counting cards already
 * played as touching) do the same job, so only the lowest of each needs trying.
 */
export function distinctCards(s: PlayState, legal: Card[]): Card[] {
  const gone = playedCards(s);
  const held = s.hands[s.turn];
  const between = (a: Card, b: Card) => {
    for (let r = Math.min(a.rank, b.rank) + 1; r < Math.max(a.rank, b.rank); r++)
      if (!held.some((c) => c.suit === a.suit && c.rank === r) && !gone.some((c) => c.suit === a.suit && c.rank === r)) return false;
    return true;
  };
  const out: Card[] = [];
  for (const c of [...legal].sort((a, b) => a.rank - b.rank)) if (!out.some((o) => o.suit === c.suit && between(o, c))) out.push(c);
  return out;
}

/** A rollout hands over to the solver when this many cards are left: small endings solve in milliseconds. */
const ROLLOUT_ENDING = 7;

/**
 * Play the hand out from here with standard play in all four seats, then solve the last few tricks exactly
 * (standard play is weakest in the ending: discards and squeezes). Declarer's total tricks.
 */
function* rollout(s: PlayState): Generator<void, number, void> {
  let st = s;
  while (!isOver(st) && (st.trick.length > 0 || st.hands[st.turn].length > ROLLOUT_ENDING)) st = playCard(st, botCard(st));
  if (isOver(st)) return st.declarerTricks;
  const v = yield* solveSliced(st, 60_000);
  if (v !== null) return st.declarerTricks + v;
  while (!isOver(st)) st = playCard(st, botCard(st));
  return st.declarerTricks;
}

/**
 * Declarer's card by simulation: deal the hidden cards at random (consistent with the voids shown),
 * try each distinct card on each layout, play it out, and keep the card that makes the contract most
 * often, then takes most tricks. Among equals, the natural card. Stops early when out of time.
 */
function* plannedCard(s: PlayState, level: Level, rng: () => number, now: () => number): Generator<void, Card, void> {
  const legal = legalCards(s.hands[s.turn], s.trick);
  const options = distinctCards(s, legal);
  const usual = botCard(s);
  if (options.length === 1) return usual;
  const need = (s.level ?? 0) + 6;
  const made = new Map<Card, number>(options.map((c) => [c, 0]));
  const tricks = new Map<Card, number>(options.map((c) => [c, 0]));
  const layouts = level === 'expert' ? EXPERT_ROLLOUTS : ROLLOUTS;
  const start = now();
  let done = 0;
  layouts: for (let k = 0; k < layouts; k++) {
    if (k >= MIN_ROLLOUTS && now() - start > ROLLOUT_MS) break;
    const hands = sampleHidden(s, rng);
    if (!hands) break;
    // a layout counts only once every option has been tried on it
    const got: number[] = [];
    for (const c of options) {
      if (k > 0 && now() - start > HARD_MS) break layouts;
      got.push(yield* rollout(playCard({ ...s, hands }, c)));
      yield;
    }
    options.forEach((c, i) => {
      tricks.set(c, tricks.get(c)! + got[i]);
      if (s.level && got[i] >= need) made.set(c, made.get(c)! + 1);
    });
    done++;
  }
  if (done === 0) return usual;
  const better = (a: Card, b: Card) => made.get(a)! - made.get(b)! || tricks.get(a)! - tricks.get(b)!;
  // the natural card stands for its group of equals
  const natural = options.find((c) => c.suit === usual.suit && distinctCards(s, [c, usual]).length === 1);
  let best = options[0];
  for (const c of options) if (better(c, best) > 0) best = c;
  if (!natural || best === natural) return usual;
  // leave the natural card only for a clear gain, not for noise: two more layouts made,
  // or as many made and half a trick a layout more
  const dMade = made.get(best)! - made.get(natural)!;
  const dTricks = tricks.get(best)! - tricks.get(natural)!;
  return dMade >= 2 || (dMade === 0 && dTricks >= done / 2) ? best : usual;
}

/**
 * The robot's card. `now` is the clock its time limits read: pass () => 0 for no limit (tests), or the
 * time spent working when the thinking is run in slices.
 */
export function robotCard(s: PlayState, level: Level, rng: () => number = Math.random, now: () => number = Date.now): Card {
  return runToEnd(robotThink(s, level, rng, now));
}

/** robotCard as a generator: it stops after each solve and rollout, so the thinking can be spread out. */
export function* robotThink(s: PlayState, level: Level, rng: () => number = Math.random, now: () => number = Date.now): Generator<void, Card, void> {
  const legal = legalCards(s.hands[s.turn], s.trick);
  if (legal.length === 1) return legal[0];
  if (level === 'beginner' && rng() < 0.3) return legal[Math.floor(rng() * legal.length)];
  const ending = level === 'expert' ? EXPERT_ENDING : PERFECT_ENDING;
  const samples = level === 'expert' ? EXPERT_SAMPLES : SAMPLES;
  if ((level === 'advanced' || level === 'expert') && s.hands[s.turn].length <= ending) {
    const declarerSide = sideOf(s.turn) === sideOf(s.declarer);
    // touching cards take the same tricks with all cards seen: solve one of each group
    const options = distinctCards(s, legal);
    const score = new Map<Card, number>(options.map((c) => [c, 0]));
    const start = now();
    let done = 0;
    layouts: for (let k = 0; k < samples; k++) {
      if (k >= MIN_SAMPLES && now() - start > ENDING_MS) break;
      const hands = sampleHidden(s, rng);
      if (!hands) break;
      // a layout counts only once every option is solved on it; a solve too big to finish ends the search
      const got: number[] = [];
      for (const c of options) {
        const next = playCard({ ...s, hands }, c);
        const v = yield* solveSliced(next, 150_000);
        if (v === null) break layouts;
        got.push(next.declarerTricks + v);
        yield;
      }
      options.forEach((c, i) => score.set(c, score.get(c)! + got[i]));
      done++;
    }
    if (done === 0) return botCard(s);
    let best = options[0];
    for (const c of options) if (declarerSide ? score.get(c)! > score.get(best)! : score.get(c)! < score.get(best)!) best = c;
    // among equally good cards, play the natural one (it carries the usual signals)
    const usual = botCard(s);
    const natural = options.find((c) => c.suit === usual.suit && distinctCards(s, [c, usual]).length === 1);
    return natural && score.get(natural) === score.get(best) ? usual : best;
  }
  if ((level === 'advanced' || level === 'expert') && sideOf(s.turn) === sideOf(s.declarer)) return yield* plannedCard(s, level, rng, now);
  return botCard(s);
}
