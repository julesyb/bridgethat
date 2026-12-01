/** Turns engine rules into fresh practice questions. Output uses the same Step shapes as authored content. */
import type { AuctionDisplay, DrillId, Step } from '../content/types';
import {
  type Hand, type Suit, type Rng, SUITS, SUIT_SYMBOL, SUIT_NAME, handToString, handUntil, hcp, isBalanced, shapeString, lengths,
  pick, randInt, suitCards, cardId, rankLabel, dealUntil, shuffle, sortHand,
} from './cards';
import { openingBid, respondTo1NT, respondToMajor, directAction } from './bidding';
import { leadCardFromHolding } from './leads';
import { duplicateScore, contractLabel, type ContractSpec } from './scoring';

export type Question = Exclude<Step, { kind: 'teach' } | { kind: 'drill' }>;

const S = (s: Suit) => SUIT_SYMBOL[s];

function hcpBreakdown(h: Hand): string {
  const parts: string[] = [];
  for (const s of SUITS) {
    const pts = suitCards(h, s).filter((c) => c.rank > 10);
    if (pts.length) parts.push(`${S(s)} ${pts.map((c) => rankLabel(c.rank)).join('')} = ${pts.reduce((t, c) => t + c.rank - 10, 0)}`);
  }
  return parts.length ? parts.join(', ') : 'no honors at all';
}

function genHcp(rng: Rng): Question {
  const h = handUntil(rng, (x) => hcp(x) >= 4 && hcp(x) <= 22)!;
  return {
    kind: 'number',
    prompt: 'How many high-card points?',
    hand: handToString(h),
    answer: hcp(h),
    explain: `A=4, K=3, Q=2, J=1. Here: ${hcpBreakdown(h)}. Total ${hcp(h)}.`,
  };
}

function genBalanced(rng: Rng): Question {
  const want = rng() < 0.5;
  const h = handUntil(rng, (x) => isBalanced(x) === want)!;
  const sh = shapeString(h);
  return {
    kind: 'truefalse',
    statement: 'This hand is balanced.',
    hand: handToString(h),
    answer: want,
    explain: want
      ? `Shape ${sh}. Balanced shapes are 4-3-3-3, 4-4-3-2 and 5-3-3-2: no void, no singleton, at most one doubleton.`
      : `Shape ${sh}. ${sh.includes('0') ? 'A void' : sh.endsWith('1') ? 'A singleton' : 'Two doubletons or a long suit'} makes it unbalanced. Balanced is only 4-3-3-3, 4-4-3-2, 5-3-3-2.`,
  };
}

function genTricksNeeded(rng: Rng): Question {
  const level = 1 + randInt(rng, 7);
  const strain = pick(rng, ['C', 'D', 'H', 'S', 'NT'] as const);
  const lbl = `${level}${strain === 'NT' ? 'NT' : S(strain)}`;
  return {
    kind: 'number',
    prompt: `Your side plays ${lbl}. How many tricks must declarer take?`,
    answer: level + 6,
    explain: `Add the level to the "book" of 6: ${level} + 6 = ${level + 6} tricks out of 13.`,
  };
}

function bidQ(rng: Rng, gen: (rng: Rng) => { hand: Hand; adv: ReturnType<typeof openingBid> } | null, prompt: string, auction?: AuctionDisplay): Question {
  for (let i = 0; i < 400; i++) {
    const r = gen(rng);
    if (!r || r.adv.ambiguous || !r.adv.reason) continue;
    return { kind: 'bid', prompt, hand: handToString(r.hand), auction, answer: r.adv.call, accept: r.adv.accept, explain: r.adv.reason };
  }
  throw new Error('could not generate');
}

function genOpening(rng: Rng): Question {
  return bidQ(
    rng,
    (r) => {
      const roll = r();
      const h = handUntil(r, (x) => {
        const p = hcp(x);
        if (roll < 0.15) return p >= 5 && p <= 10 && Math.max(...Object.values(lengths(x))) >= 6;
        if (roll < 0.25) return p >= 20;
        if (roll < 0.4) return p >= 15 && p <= 17 && isBalanced(x);
        if (roll < 0.5) return p <= 10;
        return p >= 11 && p <= 19;
      })!;
      return { hand: h, adv: openingBid(h) };
    },
    "You're the dealer. What's your opening call?",
    { dealer: 'S', calls: ['?'] },
  );
}

function genRespond1NT(rng: Rng): Question {
  return bidQ(
    rng,
    (r) => {
      const roll = r();
      const h = handUntil(r, (x) => {
        const L = lengths(x);
        if (hcp(x) > 15) return false;
        if (roll < 0.35) return L.S >= 5 || L.H >= 5;
        if (roll < 0.65) return (L.S === 4 || L.H === 4) && hcp(x) >= 8;
        return true;
      })!;
      return { hand: h, adv: respondTo1NT(h) };
    },
    'Partner opened 1NT (15-17). Your call?',
    { dealer: 'N', calls: ['1NT', 'P', '?'] },
  );
}

function genRespondMajor(rng: Rng): Question {
  const major = pick(rng, ['H', 'S'] as const);
  return bidQ(
    rng,
    (r) => {
      const roll = r();
      const h = handUntil(r, (x) => {
        const L = lengths(x);
        if (x.some((c) => c.suit === major) && L[major] > 5) return false;
        if (roll < 0.5) return L[major] >= 3 && hcp(x) >= 5;
        return hcp(x) >= 4;
      })!;
      return { hand: h, adv: respondToMajor(h, major) };
    },
    `Partner opened 1${S(major)}. Your call?`,
    { dealer: 'N', calls: ['1' + major, 'P', '?'] },
  );
}

function genOvercall(rng: Rng): Question {
  const opened = pick(rng, SUITS);
  return bidQ(
    rng,
    (r) => {
      const roll = r();
      const h = handUntil(r, (x) => {
        const L = lengths(x);
        const p = hcp(x);
        if (L[opened] >= 4) return false;
        if (roll < 0.3) return p >= 12 && L[opened] <= 1;
        if (roll < 0.45) return p >= 15 && p <= 18 && isBalanced(x);
        if (roll < 0.85) return p >= 8 && SUITS.some((s) => s !== opened && L[s] >= 5);
        return p <= 9;
      })!;
      return { hand: h, adv: directAction(h, opened) };
    },
    `Your right-hand opponent opened 1${S(opened)}. Your call?`,
    { dealer: 'E', calls: ['1' + opened, '?'] },
  );
}

function sureWinnersInSuit(n: Hand, s: Hand, suit: Suit): number {
  const ours = [...suitCards(n, suit), ...suitCards(s, suit)].map((c) => c.rank).sort((a, b) => b - a);
  let top = 0;
  for (let r = 14; r >= 2; r--) {
    if (ours.includes(r)) top++;
    else break;
  }
  const maxLen = Math.max(suitCards(n, suit).length, suitCards(s, suit).length);
  return Math.min(top, maxLen);
}

function genWinners(rng: Rng): Question {
  const d = dealUntil(rng, (x) => hcp(x.N) + hcp(x.S) >= 23)!;
  const per = SUITS.map((s) => sureWinnersInSuit(d.N, d.S, s));
  const total = per.reduce((a, b) => a + b, 0);
  return {
    kind: 'number',
    prompt: 'You are declarer in 3NT. How many sure winners (tricks you can take right now without giving up the lead)?',
    diagram: { N: handToString(d.N), S: handToString(d.S), contract: '3NT by South' },
    answer: total,
    explain:
      'Count the unbroken top cards in each suit, never more than the longer hand holds: ' +
      SUITS.map((s, i) => `${S(s)} ${per[i]}`).join(', ') +
      `. Total ${total}.${total < 9 ? ` You'd need ${9 - total} more from developing a suit.` : ''}`,
  };
}

function genLeadCard(rng: Rng): Question {
  const vsNT = rng() < 0.5;
  const suit = pick(rng, SUITS);
  const patterns: number[][] = [
    [14, 13, -1, -1], // AK + small
    [13, 12, 11, -1], // KQJ x
    [12, 11, 10, -1],
    [11, 10, 9, -1],
    [13, 12, 10, -1], // broken
    [12, 11, 9, -1],
    [-1, -1], // doubleton small
    [-1, -1, -1], // three small
    [13, 11, -1, -1, -1], // K J x x x
    [12, -1, -1, -1], // Q x x x
    [13, -1, -1, -1, -1],
    [11, -1, -1, -1],
  ];
  for (let tries = 0; tries < 200; tries++) {
    const pat = pick(rng, patterns);
    const fixed = pat.filter((x) => x > 0);
    const smallCount = pat.length - fixed.length;
    const smallPool = shuffle(rng, [2, 3, 4, 5, 6, 7, 8]).filter((x) => !fixed.includes(x));
    const extra = randInt(rng, 2); // sometimes one more small card
    const ranks = [...fixed, ...smallPool.slice(0, smallCount + (pat.length >= 4 && pat[0] !== 14 ? extra : 0))];
    const cards = ranks.map((r) => ({ suit, rank: r }));
    if (!vsNT && cards.some((c) => c.rank === 14) && !cards.some((c) => c.rank === 13)) continue;
    const adv = leadCardFromHolding(cards, vsNT);
    const handStr = SUITS.map((s) => (s === suit ? sortHand(cards).map((c) => (c.rank === 10 ? 'T' : rankLabel(c.rank))).join('') : '-')).join('.');
    const contract = vsNT ? '3NT' : pick(rng, ['4♠', '4♥', '5♦', '3♣'].filter((c) => !c.includes(S(suit))));
    return {
      kind: 'pickcard',
      prompt: `You're on lead against ${contract} and you've decided to lead ${SUIT_NAME[suit]}. Which card?`,
      hand: handStr,
      answer: cardId(adv.card),
      accept: adv.accept.map(cardId),
      explain: adv.reason,
    };
  }
  throw new Error('lead gen failed');
}

function genScore(rng: Rng): Question {
  const level = pick(rng, [1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 6, 7]);
  const strain = pick(rng, ['C', 'D', 'H', 'S', 'NT'] as const);
  const doubled = (rng() < 0.75 ? 0 : rng() < 0.85 ? 1 : 2) as 0 | 1 | 2;
  const vul = rng() < 0.5;
  const c: ContractSpec = { level, strain, doubled };
  const need = level + 6;
  const delta = pick(rng, [-3, -2, -1, -1, 0, 0, 0, 1, 1, 2]);
  const tricks = Math.min(13, Math.max(0, need + delta));
  const right = duplicateScore(c, tricks, vul);
  const wrong = new Set<number>();
  wrong.add(duplicateScore(c, tricks, !vul));
  wrong.add(duplicateScore({ ...c, doubled: c.doubled ? 0 : 1 }, tricks, vul));
  if (tricks >= need) wrong.add(right - (vul ? 200 : 0) - (level >= 6 ? 0 : 250)).add(right + 50).add(right - 50);
  else wrong.add(right * 2).add(Math.round(right / 2)).add(right - 50);
  wrong.delete(right);
  const choices = shuffle(rng, [right, ...shuffle(rng, [...wrong].filter((x) => x !== 0)).slice(0, 3)]);
  const res = tricks === need ? 'makes exactly' : tricks > need ? `makes ${tricks - need} overtrick${tricks - need > 1 ? 's' : ''}` : `goes down ${need - tricks}`;
  return {
    kind: 'mcq',
    prompt: `${contractLabel(c)} ${vul ? 'vulnerable' : 'not vulnerable'}, declarer ${res}. What's the duplicate score for declarer's side?`,
    choices: choices.map((x) => (x > 0 ? `+${x}` : `${x}`)),
    answer: choices.indexOf(right),
    explain: explainScore(c, tricks, vul),
  };
}

function explainScore(c: ContractSpec, tricks: number, vul: boolean): string {
  const need = c.level + 6;
  const total = duplicateScore(c, tricks, vul);
  if (tricks < need) {
    const down = need - tricks;
    if (!c.doubled) return `Undoubled undertricks cost ${vul ? 100 : 50} each ${vul ? 'vulnerable' : 'not vulnerable'}: ${down} x ${vul ? 100 : 50} = ${-total}.`;
    return `Down ${down} ${c.doubled === 2 ? 'redoubled' : 'doubled'} ${vul ? 'vulnerable' : 'not vulnerable'}. Doubled: ${vul ? '200, then 300 each' : '100, then 200, 200, then 300 each'}${c.doubled === 2 ? ', and redoubled is twice that' : ''}. Total ${-total}.`;
  }
  const per = c.strain === 'C' || c.strain === 'D' ? 20 : 30;
  const ts = c.strain === 'NT' ? 40 + 30 * (c.level - 1) : per * c.level;
  const mult = c.doubled === 2 ? 4 : c.doubled === 1 ? 2 : 1;
  const parts = [`trick score ${ts}${mult > 1 ? ` x ${mult} = ${ts * mult}` : ''}`];
  parts.push(ts * mult >= 100 ? `game bonus ${vul ? 500 : 300}` : 'partscore bonus 50');
  if (c.level === 6) parts.push(`small slam ${vul ? 750 : 500}`);
  if (c.level === 7) parts.push(`grand slam ${vul ? 1500 : 1000}`);
  if (c.doubled) parts.push(`insult ${c.doubled === 2 ? 100 : 50}`);
  const over = tricks - need;
  if (over) parts.push(`${over} overtrick${over > 1 ? 's' : ''} x ${c.doubled ? (vul ? 200 : 100) * c.doubled : per} = ${over * (c.doubled ? (vul ? 200 : 100) * c.doubled : per)}`);
  return `${parts.join(' + ')}. Total +${total}.`;
}

const GEN: Record<DrillId, (rng: Rng) => Question> = {
  hcp: genHcp,
  balanced: genBalanced,
  tricksNeeded: genTricksNeeded,
  opening: genOpening,
  respond1NT: genRespond1NT,
  respondMajor: genRespondMajor,
  overcall: genOvercall,
  winners: genWinners,
  leadcard: genLeadCard,
  score: genScore,
};

export function generate(drill: DrillId, rng: Rng = Math.random): Question {
  return GEN[drill](rng);
}

export const DRILL_INFO: Record<DrillId, { title: string; blurb: string; unlockLesson?: string }> = {
  hcp: { title: 'Point Count', blurb: 'Count high-card points fast.' },
  balanced: { title: 'Shape Spotter', blurb: 'Balanced or not? Decide at a glance.' },
  tricksNeeded: { title: 'Book Keeper', blurb: 'Contract to tricks needed.' },
  opening: { title: 'Open It', blurb: 'Pick the opening bid for a fresh hand.' },
  respond1NT: { title: 'Over 1NT', blurb: 'Stayman, transfers or a notrump raise?' },
  respondMajor: { title: 'Raise or Not', blurb: 'Partner opened a major. Your response?' },
  overcall: { title: 'Their Opening', blurb: 'Overcall, double, 1NT or pass?' },
  winners: { title: 'Count Winners', blurb: 'Sure tricks in notrump, North and South shown.' },
  leadcard: { title: 'Lead Card', blurb: 'Which card from this suit?' },
  score: { title: 'Score It', blurb: 'Duplicate scores, doubles and all.' },
};

