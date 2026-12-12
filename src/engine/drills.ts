/** Turns engine rules into fresh practice questions. Output uses the same Step shapes as authored content. */
import type { AuctionDisplay, DrillId, Step } from '../content/types';
import {
  type Hand, type Suit, type Rng, SUITS, SUIT_SYMBOL, handToString, handUntil, hcp, isBalanced, shapeString, lengths,
  pick, randInt, suitCards, cardId, rankLabel, dealUntil, shuffle, sortHand, sureWinners,
} from './cards';
import { openingBid, respondTo1NT, respondToMajor, directAction } from './bidding';
import { leadCardFromHolding } from './leads';
import { OPENING_FOCUS } from './openingDrills';
import { COUNTING_GEN } from './countingDrills';
import { duplicateScore, type ContractSpec } from './scoring';
import { t, rankText, strainText, callText, seatName, suitWord, type Key } from '../i18n';

export type Question = Exclude<Step, { kind: 'teach' } | { kind: 'drill' }>;

const S = (s: Suit) => SUIT_SYMBOL[s];

function hcpBreakdown(h: Hand): string {
  const parts: string[] = [];
  for (const s of SUITS) {
    const pts = suitCards(h, s).filter((c) => c.rank > 10);
    if (pts.length) parts.push(`${S(s)} ${pts.map((c) => rankText(c.rank)).join('')} = ${pts.reduce((n, c) => n + c.rank - 10, 0)}`);
  }
  return parts.length ? parts.join(', ') : t('coach.drill.noHonors');
}

function genHcp(rng: Rng): Question {
  const h = handUntil(rng, (x) => hcp(x) >= 4 && hcp(x) <= 22)!;
  return {
    kind: 'number',
    prompt: t('coach.drill.hcpPrompt'),
    hand: handToString(h),
    answer: hcp(h),
    explain: t('coach.drill.hcpExplain', { parts: hcpBreakdown(h), n: hcp(h) }),
  };
}

function genBalanced(rng: Rng): Question {
  const want = rng() < 0.5;
  const h = handUntil(rng, (x) => isBalanced(x) === want)!;
  const sh = shapeString(h);
  return {
    kind: 'truefalse',
    statement: t('coach.drill.balStatement'),
    hand: handToString(h),
    answer: want,
    explain: want
      ? t('coach.drill.balYes', { shape: sh })
      : t('coach.drill.balNo', { shape: sh, why: t(sh.includes('0') ? 'coach.drill.void' : sh.endsWith('1') ? 'coach.drill.singleton' : 'coach.drill.twoDoubletons') }),
  };
}

function genTricksNeeded(rng: Rng): Question {
  const level = 1 + randInt(rng, 7);
  const strain = pick(rng, ['C', 'D', 'H', 'S', 'NT'] as const);
  const lbl = `${level}${strainText(strain)}`;
  return {
    kind: 'number',
    prompt: t('coach.drill.tricksPrompt', { contract: lbl }),
    answer: level + 6,
    explain: t('coach.drill.tricksExplain', { level, n: level + 6 }),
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
    t('coach.drill.openPrompt'),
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
    t('coach.drill.1ntPrompt'),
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
    t('coach.drill.majorPrompt', { sym: S(major) }),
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
    t('coach.drill.overcallPrompt', { sym: S(opened) }),
    { dealer: 'E', calls: ['1' + opened, '?'] },
  );
}


function genWinners(rng: Rng): Question {
  const d = dealUntil(rng, (x) => hcp(x.N) + hcp(x.S) >= 23)!;
  const sw = sureWinners(d.N, d.S);
  const per = SUITS.map((s) => sw[s]);
  const total = per.reduce((a, b) => a + b, 0);
  return {
    kind: 'number',
    prompt: t('coach.drill.winnersPrompt'),
    diagram: { N: handToString(d.N), S: handToString(d.S), contract: `${callText('3NT')} ${t('bid.by', { seat: seatName('S') })}` },
    answer: total,
    explain: t('coach.drill.winnersExplain', {
      list: SUITS.map((s, i) => `${S(s)} ${per[i]}`).join(', '),
      n: total,
      more: total < 9 ? t('coach.drill.winnersMore', { n: 9 - total }) : '',
    }),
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
    const contract = vsNT ? callText('3NT') : pick(rng, ['4♠', '4♥', '5♦', '3♣'].filter((c) => !c.includes(S(suit))));
    return {
      kind: 'pickcard',
      prompt: t('coach.drill.leadPrompt', { contract, suit: suitWord(suit, true) }),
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
  const res = tricks === need ? t('coach.drill.makesExactly') : tricks > need ? t(tricks - need > 1 ? 'coach.drill.makesMany' : 'coach.drill.makesOne', { n: tricks - need }) : t('coach.drill.goesDown', { n: need - tricks });
  return {
    kind: 'mcq',
    prompt: t('coach.drill.scorePrompt', { contract: contractText(c), vul: vulWord(vul), result: res }),
    choices: choices.map((x) => (x > 0 ? `+${x}` : `${x}`)),
    answer: choices.indexOf(right),
    explain: explainScore(c, tricks, vul),
  };
}

/** A contract as written in a question: 4♠, 3NT (3SA in French), with X or XX when doubled. */
const contractText = (c: ContractSpec) => `${c.level}${strainText(c.strain)}${c.doubled === 2 ? 'XX' : c.doubled === 1 ? 'X' : ''}`;
const vulWord = (vul: boolean) => t(vul ? 'coach.drill.vul' : 'coach.drill.notVul');

function explainScore(c: ContractSpec, tricks: number, vul: boolean): string {
  const need = c.level + 6;
  const total = duplicateScore(c, tricks, vul);
  if (tricks < need) {
    const down = need - tricks;
    if (!c.doubled) return t('coach.score.undoubled', { each: vul ? 100 : 50, vul: vulWord(vul), down, total: -total });
    return t('coach.score.doubled', {
      down,
      dbl: t(c.doubled === 2 ? 'coach.score.rdbl' : 'coach.score.dbl'),
      vul: vulWord(vul),
      scale: t(vul ? 'coach.score.scaleVul' : 'coach.score.scaleNonVul'),
      twice: c.doubled === 2 ? t('coach.score.twice') : '',
      total: -total,
    });
  }
  const per = c.strain === 'C' || c.strain === 'D' ? 20 : 30;
  const ts = c.strain === 'NT' ? 40 + 30 * (c.level - 1) : per * c.level;
  const mult = c.doubled === 2 ? 4 : c.doubled === 1 ? 2 : 1;
  const parts = [mult > 1 ? t('coach.score.trickTimes', { ts, mult, n: ts * mult }) : t('coach.score.trick', { ts })];
  parts.push(ts * mult >= 100 ? t('coach.score.game', { n: vul ? 500 : 300 }) : t('coach.score.part'));
  if (c.level === 6) parts.push(t('coach.score.small', { n: vul ? 750 : 500 }));
  if (c.level === 7) parts.push(t('coach.score.grand', { n: vul ? 1500 : 1000 }));
  if (c.doubled) parts.push(t('coach.score.insult', { n: c.doubled === 2 ? 100 : 50 }));
  const over = tricks - need;
  const each = c.doubled ? (vul ? 200 : 100) * c.doubled : per;
  if (over) parts.push(t(over > 1 ? 'coach.score.overMany' : 'coach.score.overOne', { over, each, n: over * each }));
  return t('coach.score.total', { parts: parts.join(' + '), n: total });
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
  ...COUNTING_GEN,
};

/** A fresh question. `focus` narrows the deal to one skill (DRILL_FOCUS); unknown focuses fall back to the whole drill. */
export function generate(drill: DrillId, rng: Rng = Math.random, focus?: string): Question {
  if (focus && drill === 'opening' && OPENING_FOCUS[focus]) return OPENING_FOCUS[focus](rng);
  return GEN[drill](rng);
}

/** A drill's name and one-line description, in the player's language. */
export function drillInfo(d: DrillId): { title: string; blurb: string } {
  return { title: t(`coach.drillName.${d}` as Key), blurb: t(`coach.drillBlurb.${d}` as Key) };
}
