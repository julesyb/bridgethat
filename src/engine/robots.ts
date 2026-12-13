/**
 * Robot strength for Play the computer.
 * - beginner: friendly robots that sometimes play loosely
 * - intermediate: sound standard defense (botCard)
 * - advanced: standard defense, plus near-perfect play once the hand is down to its last few tricks
 * - expert: as advanced, but starts solving earlier and weighs more layouts
 *
 * No robot looks at hidden cards. In the ending, advanced robots deal out a handful of random layouts
 * of the cards they cannot see (consistent with every void shown so far), solve each one double-dummy,
 * and play the card that does best on average.
 */
import { type Card, type Deal, type Seat, type Suit, SEATS, SUITS, partnerOf, sideOf } from './cards';
import { type PlayState, botCard, legalCards, playCard, knownVoids } from './play';
import { ddTricks } from './dds';

export type Level = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export const LEVELS: { id: Level; title: string; blurb: string }[] = [
  { id: 'beginner', title: 'Easy', blurb: 'Relaxed robots who make the odd slip.' },
  { id: 'intermediate', title: 'Medium', blurb: 'Solid club-level defenders.' },
  { id: 'advanced', title: 'Hard', blurb: 'Sharp defenders who rarely slip.' },
  { id: 'expert', title: 'Expert', blurb: 'Sharpest defenders.' },
];

/** Cards left in a hand at which advanced robots switch to solving the ending. */
const PERFECT_ENDING = 7;
/** Random layouts of the hidden cards solved per decision. */
const SAMPLES = 8;
/** Expert robots start solving with more cards left, over more layouts. */
const EXPERT_ENDING = 8;
const EXPERT_SAMPLES = 10;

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

export function robotCard(s: PlayState, level: Level, rng: () => number = Math.random): Card {
  const legal = legalCards(s.hands[s.turn], s.trick);
  if (legal.length === 1) return legal[0];
  if (level === 'beginner' && rng() < 0.3) return legal[Math.floor(rng() * legal.length)];
  const ending = level === 'expert' ? EXPERT_ENDING : PERFECT_ENDING;
  const samples = level === 'expert' ? EXPERT_SAMPLES : SAMPLES;
  if ((level === 'advanced' || level === 'expert') && s.hands[s.turn].length <= ending) {
    const declarerSide = sideOf(s.turn) === sideOf(s.declarer);
    const score = new Map<Card, number>(legal.map((c) => [c, 0]));
    for (let k = 0; k < samples; k++) {
      const hands = sampleHidden(s, rng);
      if (!hands) return botCard(s);
      for (const c of legal) {
        const next = playCard({ ...s, hands }, c);
        const v = ddTricks(next, 150_000);
        if (v === null) return botCard(s);
        score.set(c, score.get(c)! + next.declarerTricks + v);
      }
    }
    let best = legal[0];
    for (const c of legal) if (declarerSide ? score.get(c)! > score.get(best)! : score.get(c)! < score.get(best)!) best = c;
    // among equally good cards, play the natural one (it carries the usual signals)
    const usual = botCard(s);
    const same = legal.find((c) => c.suit === usual.suit && c.rank === usual.rank);
    return same && score.get(same) === score.get(best) ? same : best;
  }
  return botCard(s);
}
