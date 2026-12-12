/**
 * Card counting drills: fresh deals, answers worked out from the deal itself.
 *
 *   trumpsOut   rounds of trumps are played; how many trumps do East-West still hold?
 *   suitLeft    a defender shows out; how many cards in the suit did the other one start with?
 *   shape       a defender has shown three suits; how many cards in the fourth?
 *   pointsLeft  an opening bid shows a range and honours have appeared; how many points can be left?
 */
import type { Question } from './drills';
import { type Card, type Deal, type Hand, type Rng, type Suit, SUITS, SUIT_SYMBOL, dealUntil, handToString, lengths, pick, randInt, suitCards, shuffle } from './cards';
import { t, cardText, callText, seatName, suitWord } from '../i18n';

type Defender = 'W' | 'E';
const other = (s: Defender): Defender => (s === 'W' ? 'E' : 'W');
const lowFirst = (h: Hand, s: Suit) => suitCards(h, s).reverse();

/** Each round of a suit as the defenders played it: a card, or a show-out. */
function roundLines(d: Deal, suit: Suit, rounds: number): { lines: string; played: number } {
  const w = lowFirst(d.W, suit);
  const e = lowFirst(d.E, suit);
  const play = (cs: Card[], i: number) => (cs[i] ? cardText(cs[i]) : t('coach.drill.showsOut'));
  const lines: string[] = [];
  let played = 0;
  for (let i = 0; i < rounds; i++) {
    lines.push(t('coach.drill.round', { n: i + 1, w: play(w, i), e: play(e, i) }));
    played += (w[i] ? 1 : 0) + (e[i] ? 1 : 0);
  }
  return { lines: lines.join('\n'), played };
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const byS = (contract: string) => `${contract} ${t('bid.by', { seat: seatName('S') })}`;

function genTrumpsOut(rng: Rng): Question {
  const trump = pick(rng, SUITS);
  const d = dealUntil(rng, (x) => {
    const ours = lengths(x.N)[trump] + lengths(x.S)[trump];
    return ours >= 7 && ours <= 9 && lengths(x.S)[trump] >= 4;
  })!;
  const ours = lengths(d.N)[trump] + lengths(d.S)[trump];
  const theirs = 13 - ours;
  const most = Math.max(lengths(d.W)[trump], lengths(d.E)[trump]);
  const rounds = Math.max(1, Math.min(most, 1 + randInt(rng, 3)));
  const { lines, played } = roundLines(d, trump, rounds);
  const left = theirs - played;
  const level = pick(rng, trump === 'S' || trump === 'H' ? [4, 4, 3] : [5, 3]);
  return {
    kind: 'number',
    prompt: t('coach.drill.trumpsPrompt', { lines }),
    diagram: { N: handToString(d.N), S: handToString(d.S), contract: byS(`${level}${SUIT_SYMBOL[trump]}`) },
    answer: left,
    explain: t('coach.drill.trumpsExplain', { ours, theirs, played, n: left }),
  };
}

function genSuitLeft(rng: Rng): Question {
  for (let tries = 0; tries < 2000; tries++) {
    const suit = pick(rng, SUITS);
    const d = dealUntil(rng, (x) => {
      const ours = lengths(x.N)[suit] + lengths(x.S)[suit];
      const w = lengths(x.W)[suit];
      const e = lengths(x.E)[suit];
      // one defender is short (0 to 2) and shows out while the other still follows
      return ours >= 5 && ours <= 8 && Math.min(w, e) <= 2 && Math.max(w, e) > Math.min(w, e) + 1;
    }, 4000);
    if (!d) continue;
    const short: Defender = lengths(d.W)[suit] < lengths(d.E)[suit] ? 'W' : 'E';
    const long = other(short);
    const k = lengths(d[short])[suit];
    const { lines } = roundLines(d, suit, k + 1);
    const ours = lengths(d.N)[suit] + lengths(d.S)[suit];
    const n = lengths(d[long])[suit];
    return {
      kind: 'number',
      prompt: cap(t('coach.drill.suitLeftPrompt', { suit: suitWord(suit), lines, seat: seatName(long) })),
      diagram: { N: handToString(d.N), S: handToString(d.S), contract: byS(callText('3NT')) },
      answer: n,
      explain: t('coach.drill.suitLeftExplain', { ours, theirs: 13 - ours, short: seatName(short), round: k + 1, k, long: seatName(long), n }),
    };
  }
  throw new Error('suitLeft: could not generate');
}

function genShape(rng: Rng): Question {
  const seat: Defender = pick(rng, ['W', 'E'] as const);
  // a realistic shape: deal a hand and read its lengths
  const d = dealUntil(rng, () => true)!;
  const len = lengths(d[seat]);
  const order = shuffle(rng, [...SUITS]);
  const ask = order[3];
  const facts = order.slice(0, 3).map((s) => {
    const n = len[s];
    const word = suitWord(s);
    if (n === 0) return t('coach.drill.factVoid', { seat: seatName(seat), suit: word });
    return t(n === 1 ? 'coach.drill.factOne' : 'coach.drill.factMany', { seat: seatName(seat), suit: word, n });
  });
  const shown = order.slice(0, 3).map((s) => len[s]);
  const sum = shown.reduce((a, b) => a + b, 0);
  return {
    kind: 'number',
    prompt: t('coach.drill.shapePrompt', { facts: facts.join('\n'), suit: suitWord(ask), seat: seatName(seat) }),
    answer: len[ask],
    explain: t('coach.drill.shapeExplain', { parts: shown.join(' + '), sum, n: len[ask], suit: suitWord(ask) }),
  };
}

const OPENINGS: { call: string; lo: number; hi: number }[] = [
  { call: '1NT', lo: 15, hi: 17 },
  { call: '2NT', lo: 20, hi: 21 },
  { call: '2S', lo: 5, hi: 10 },
  { call: '2H', lo: 5, hi: 10 },
];

function genPointsLeft(rng: Rng): Question {
  if (rng() < 0.5) {
    // the opening shows a range; honours already seen come off the top of it
    const o = pick(rng, OPENINGS);
    const pool = shuffle(rng, SUITS.flatMap((s) => [11, 12, 13, 14].map((rank) => ({ suit: s, rank }))));
    let shown: Card[] = [];
    for (const c of pool) {
      const sum = [...shown, c].reduce((n, x) => n + x.rank - 10, 0);
      if (sum <= o.hi - 1 && shown.length < 3) shown = [...shown, c];
      if (shown.length >= 2 && rng() < 0.5) break;
    }
    const s = shown.reduce((n, x) => n + x.rank - 10, 0);
    const n = o.hi - s;
    return {
      kind: 'number',
      prompt: t('coach.drill.ptsBidPrompt', { call: callText(o.call), lo: o.lo, hi: o.hi, cards: shown.map((c) => cardText(c)).join(' '), seat: seatName('W') }),
      answer: n,
      explain: t('coach.drill.ptsBidExplain', { parts: shown.map((c) => `${cardText(c)} ${c.rank - 10}`).join(', '), s, hi: o.hi, n }),
    };
  }
  // 40 in the pack: what you and dummy hold and the opener's minimum leave the rest for partner
  const ours = 20 + randInt(rng, 7);
  const min = 12; // a one-level opening: 12 or more
  const theirs = 40 - ours;
  const n = theirs - min;
  return {
    kind: 'number',
    prompt: t('coach.drill.pts40Prompt', { ours, min, opener: seatName('W'), seat: seatName('E') }),
    answer: n,
    explain: t('coach.drill.pts40Explain', { ours, theirs, min, n, opener: seatName('W'), seat: seatName('E') }),
  };
}

export const COUNTING_GEN = {
  trumpsOut: genTrumpsOut,
  suitLeft: genSuitLeft,
  shape: genShape,
  pointsLeft: genPointsLeft,
};
