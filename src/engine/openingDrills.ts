/**
 * Fresh hands for one opening skill at a time (DRILL_FOCUS.opening). Each focus deals only hands that practise
 * its own decision, and the answer and the reason come from the bidding engine, so lessons and robots agree.
 */
import type { AuctionDisplay } from '../content/types';
import { type Hand, type Rng, handToString, handUntil, hcp, isBalanced, lengths, shape } from './cards';
import { openingBid, oneLevelSuit, type Advice } from './bidding';
import { t } from '../i18n';
import type { Question } from './drills';

const DEALER: AuctionDisplay = { dealer: 'S', calls: ['?'] };
const FOURTH: AuctionDisplay = { dealer: 'W', calls: ['P', 'P', 'P', '?'] };

const longest = (h: Hand) => Math.max(...Object.values(lengths(h)));
const fiveMajor = (h: Hand) => lengths(h).S >= 5 || lengths(h).H >= 5;
/** Hands a weak two or preempt would take: kept out of lessons about one-level openings. */
const weakLong = (h: Hand) => hcp(h) <= 10 && longest(h) >= 6;

/** A bid at the table from a dealt hand. Skips hands the engine marks as a matter of style. */
function bidFrom(rng: Rng, pred: (h: Hand) => boolean, advise: (h: Hand) => Advice = openingBid, auction = DEALER, prompt = t('coach.drill.openPrompt')): Question {
  for (let i = 0; i < 400; i++) {
    const h = handUntil(rng, pred);
    if (!h) continue;
    const adv = advise(h);
    if (adv.ambiguous || !adv.reason) continue;
    return { kind: 'bid', prompt, hand: handToString(h), auction, answer: adv.call, accept: adv.accept, explain: adv.reason };
  }
  throw new Error('could not generate');
}

/** Open or Pass, as two choices, for 8-14 HCP. The reason shows the count, and the Rule of 20 sum for 10s and 11s. */
function openOrPass(rng: Rng): Question {
  const wantOpen = rng() < 0.5;
  const borderline = rng() < 0.5; // half the hands are the 10s and 11s, where the Rule of 20 decides
  const h = handUntil(rng, (x) => {
    const p = hcp(x);
    if (p < 8 || p > 14 || weakLong(x) || (isBalanced(x) && p >= 15)) return false;
    if (borderline !== (p === 10 || p === 11)) return false;
    return (openingBid(x).call !== 'P') === wantOpen;
  })!;
  const p = hcp(h);
  const [a, b] = shape(h);
  const sum = p + a + b;
  const explain =
    p >= 12 ? t('coach.drill.open12', { p })
    : p >= 10 ? t(sum >= 20 ? 'coach.drill.openR20' : 'coach.drill.passR20', { p, a, b, sum })
    : t('coach.drill.passLow', { p });
  return {
    kind: 'mcq',
    prompt: t('coach.drill.openOrPassPrompt'),
    hand: handToString(h),
    auction: DEALER,
    choices: [t('coach.drill.choiceOpen'), t('coach.drill.choicePass')],
    answer: wantOpen ? 0 : 1,
    explain,
  };
}

/** Rule of 15 after three passes: HCP + spades. Open the usual one-level suit, or pass the deal out. */
function fourthSeat(rng: Rng): Question {
  const wantOpen = rng() < 0.5;
  const r15 = (x: Hand) => hcp(x) + lengths(x).S >= 15;
  return bidFrom(
    rng,
    (x) => hcp(x) >= 10 && hcp(x) <= 13 && longest(x) <= 6 && !(isBalanced(x) && hcp(x) >= 15) && r15(x) === wantOpen,
    (x) => {
      const p = hcp(x);
      const s = lengths(x).S;
      if (!r15(x)) return { call: 'P', accept: [], reason: t('coach.drill.r15Pass', { p, s, sum: p + s }) };
      const r = oneLevelSuit(x);
      return { ...r, reason: t('coach.drill.r15Open', { p, s, sum: p + s, reason: r.reason }) };
    },
    FOURTH,
    t('coach.drill.fourthPrompt'),
  );
}

const between = (x: Hand, lo: number, hi: number) => hcp(x) >= lo && hcp(x) <= hi;
const oneLevel = (x: Hand) => between(x, 12, 19) && !(isBalanced(x) && hcp(x) >= 15 && hcp(x) <= 17) && !weakLong(x);

export const OPENING_FOCUS: Record<string, (rng: Rng) => Question> = {
  openOrPass,
  fourthSeat,
  // a five-card major opens it; two five-card suits open the higher
  major: (rng) => {
    const twoSuits = rng() < 0.35;
    return bidFrom(rng, (x) => oneLevel(x) && fiveMajor(x) && (twoSuits ? shape(x)[0] === 5 && shape(x)[1] === 5 : shape(x)[1] <= 4));
  },
  // no five-card major: the longer minor, 1♦ with 4-4, 1♣ with 3-3
  minor: (rng) => {
    const roll = rng();
    return bidFrom(rng, (x) => {
      if (!oneLevel(x) || fiveMajor(x)) return false;
      const L = lengths(x);
      if (roll < 0.25) return L.D === 4 && L.C === 4;
      if (roll < 0.45) return L.D === 3 && L.C === 3;
      return L.D !== L.C;
    });
  },
  // 15-17 balanced opens 1NT; near misses open a suit
  oneNT: (rng) => {
    const yes = rng() < 0.5;
    return bidFrom(rng, (x) => {
      const bal = isBalanced(x);
      if (yes) return bal && between(x, 15, 17);
      return (bal && (between(x, 13, 14) || between(x, 18, 19))) || (!bal && between(x, 15, 17) && !weakLong(x));
    });
  },
  // 20-21 balanced opens 2NT, 22+ opens 2♣
  big: (rng) => {
    const roll = rng();
    return bidFrom(rng, (x) => (roll < 0.5 ? isBalanced(x) && between(x, 20, 21) : hcp(x) >= 22));
  },
  // a good six-card suit and 5-10 HCP opens at the two level; with 12+ the same suit opens at the one level.
  // (Passing a poor six-card suit is a matter of style, so those hands aren't dealt.)
  weakTwo: (rng) => {
    const weak = rng() < 0.6;
    return bidFrom(rng, (x) => longest(x) === 6 && (weak ? between(x, 5, 10) && openingBid(x).call[0] === '2' : between(x, 12, 15) && !isBalanced(x)));
  },
  // seven cards open at the three level, six at the two level
  preempt: (rng) => {
    const seven = rng() < 0.6;
    return bidFrom(rng, (x) => between(x, 5, 10) && longest(x) === (seven ? 7 : 6) && openingBid(x).call[0] === (seven ? '3' : '2'));
  },
};

