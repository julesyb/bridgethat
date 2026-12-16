/**
 * Rule-based SAYC bidding advisor used by the drills and the play-a-hand bots.
 * Each function returns the recommended call, any acceptable alternatives, and a plain-English reason.
 * `ambiguous: true` means experts could reasonably disagree; drill generators skip those hands.
 */
import {
  type Hand, type Suit, SUIT_SYMBOL, hcp, lengths, isBalanced, ruleOf20, suitCards, hasStopper, honorsIn, SUITS, shortestOutside, JACK, QUEEN, ACE
} from './cards';
import { t, hcpWords, suitWord } from '../i18n';

export interface Advice {
  call: string;
  accept: string[];
  reason: string;
  ambiguous?: boolean;
}

const sym = (s: Suit) => SUIT_SYMBOL[s];

export function goodSuit(hand: Hand, s: Suit): boolean {
  // 2 of the top 3 honors, or 3 of the top 5
  return honorsIn(hand, s, 3) >= 2 || honorsIn(hand, s, 5) >= 3;
}

/**
 * The Suit Quality Test for an overcall: the suit's length plus its honours (A K Q J T) should be at least
 * the tricks the bid contracts for, 7 at the one level and 8 at the two. KJ8754 (6 + 2) overcalls at the one level.
 */
export function overcallQuality(hand: Hand, s: Suit, level: number): boolean {
  const n = lengths(hand)[s];
  return n >= 5 && n + honorsIn(hand, s, 5) >= level + 6;
}

/**
 * The system the robots bid and the coach explains: 'standard' (Standard American / 2-over-1, the app's default)
 * or 'acol' (as taught by the English Bridge Union: weak 1NT, four-card majors, weak twos). docs/BRIDGE_RULES.md.
 */
export type BiddingSystem = 'standard' | 'acol';

export function openingBid(hand: Hand, system: BiddingSystem = 'standard'): Advice {
  if (system === 'acol') return acolOpening(hand);
  const p = hcp(hand);
  const L = lengths(hand);
  const bal = isBalanced(hand);
  const longest = Math.max(...Object.values(L));

  if (bal && p >= 20 && p <= 21) return { call: '2NT', accept: [], reason: t('coach.open.2nt', { p }) };
  if (p >= 22) return { call: '2C', accept: [], reason: t('coach.open.2c', { p }) };
  if (p >= 19 && longest >= 7) {
    // nine-ish playing tricks: many experts open 2♣ even below 22 HCP
    const r = oneLevelSuit(hand);
    return { ...r, accept: ['2C'], reason: t('coach.open.then', { p, edge: '', reason: r.reason }), ambiguous: true };
  }
  if (bal && p >= 15 && p <= 17) {
    const fiveMajor = L.S === 5 ? 'S' : L.H === 5 ? 'H' : null;
    return {
      call: '1NT',
      accept: fiveMajor ? ['1' + fiveMajor] : [],
      reason: t('coach.open.1nt', { p }),
      ambiguous: !!fiveMajor,
    };
  }
  const opens = p >= 12 || (p >= 10 && ruleOf20(hand));
  if (opens) {
    const r = oneLevelSuit(hand);
    const edge = p < 12 ? t('coach.open.rule20') : '';
    return { ...r, reason: t('coach.open.then', { p, edge, reason: r.reason }) };
  }
  // weak hands (a 4-count preempt is a matter of style, so those aren't drilled)
  if (p === 4 && longest >= 7) return { call: 'P', accept: [], reason: '', ambiguous: true };
  if (p >= 5 && p <= 10) {
    for (const s of ['S', 'H', 'D'] as Suit[]) {
      if (L[s] === 6 && goodSuit(hand, s) && longest === 6 && !(s !== 'S' && L.S >= 4) && !(s !== 'H' && L.H >= 4))
        return { call: '2' + s, accept: [], reason: t('coach.open.weakTwo', { p, suit: suitWord(s, true), sym: sym(s) }) };
    }
    // eight or more cards: too good a suit to pass, so preempt at the four level
    for (const s of SUITS) if (L[s] >= 8) return { call: '4' + s, accept: ['3' + s], reason: '', ambiguous: true };
    for (const s of SUITS) {
      if (L[s] === 7 && goodSuit(hand, s))
        return { call: '3' + s, accept: [], reason: t('coach.open.preempt', { p, sym: sym(s) }) };
    }
    const anyLong = SUITS.some((s) => L[s] >= 6);
    return { call: 'P', accept: [], reason: t('coach.open.noLong', { p }), ambiguous: anyLong };
  }
  return { call: 'P', accept: [], reason: t('coach.open.pass', { p }) };
}

export function oneLevelSuit(hand: Hand): Advice {
  const L = lengths(hand);
  const max = Math.max(...Object.values(L));
  const longSuits = SUITS.filter((s) => L[s] === max); // S,H,D,C order = high to low
  if (max >= 5) {
    // longest suit; with equal 5+ suits open the higher-ranking
    const s = longSuits[0];
    const amb = max === 5 && longSuits.length === 1 && (s === 'D' || s === 'C') && (L.S === 5 || L.H === 5);
    if (s === 'S' || s === 'H') return { call: '1' + s, accept: [], reason: t('coach.open.major', { sym: sym(s) }), ambiguous: amb };
    // minor is longest
    const majorFive = L.S >= 5 ? 'S' : L.H >= 5 ? 'H' : null;
    return {
      call: '1' + s,
      accept: [],
      reason: t(longSuits.length > 1 ? 'coach.open.twoLong' : 'coach.open.longest', { sym: sym(s) }),
      ambiguous: !!majorFive && L[s] - (L[majorFive] ?? 0) < 1,
    };
  }
  // no 5-card suit
  if (L.D >= 4 && L.D >= L.C) {
    return { call: '1D', accept: [], reason: t(L.C === 4 ? 'coach.open.minors44' : 'coach.open.longerD') };
  }
  if (L.C > L.D) return { call: '1C', accept: [], reason: t('coach.open.longerC') };
  if (L.D > L.C) return { call: '1D', accept: [], reason: t('coach.open.longerD') };
  return { call: '1C', accept: [], reason: t('coach.open.minors33') };
}

export function respondTo1NT(hand: Hand, system: BiddingSystem = 'standard'): Advice {
  if (system === 'acol') return acolRespondTo1NT(hand);
  const p = hcp(hand);
  const L = lengths(hand);
  if (L.H >= 5 && L.S >= 5) return { call: '2D', accept: ['2H'], reason: t('coach.nt.bothMajors'), ambiguous: true };
  const fiveMajor = L.S >= 5 || L.H >= 5;
  const fourOther = (L.S === 5 && L.H === 4) || (L.H === 5 && L.S === 4);
  if (fourOther && p >= 8) return { call: '2C', accept: [L.S === 5 ? '2H' : '2D'], reason: '', ambiguous: true }; // Stayman or transfer, by agreement
  if (fiveMajor) {
    const s: Suit = L.S >= 5 ? 'S' : 'H';
    const via: Suit = s === 'H' ? 'D' : 'H';
    return { call: '2' + via, accept: [], reason: t('coach.nt.transfer', { suit: suitWord(s), via: sym(via), sym: sym(s) }) };
  }
  if ((L.S === 4 || L.H === 4) && p >= 8) {
    if (shapeIs4333(hand)) return { call: '2C', accept: [p <= 9 ? '2NT' : '3NT'], reason: '', ambiguous: true }; // many experts skip Stayman with 4-3-3-3
    return { call: '2C', accept: [], reason: t('coach.nt.stayman', { p }) };
  }
  if (Math.max(L.C, L.D) >= 6) {
    const m: Suit = L.C >= L.D ? 'C' : 'D';
    if (p <= 7)
      return {
        call: '2S',
        accept: [],
        reason: t('coach.nt.puppet', { p, suit: suitWord(m), correct: m === 'D' ? t('coach.nt.correct') : '' }),
      };
    if (p <= 9) return { call: '2NT', accept: [], reason: '', ambiguous: true };
    return { call: '3NT', accept: [], reason: '', ambiguous: true };
  }
  if (p <= 7) return { call: 'P', accept: [], reason: t('coach.nt.pass', { p }) };
  if (p <= 9) return { call: '2NT', accept: [], reason: t('coach.nt.invite', { p }) };
  if (p <= 15) return { call: '3NT', accept: [], reason: t('coach.nt.game', { p }) };
  return { call: '4NT', accept: [], reason: t('coach.nt.slam'), ambiguous: true };
}

/**
 * Support points when raising: shortness counts 5/3/1 with four trumps, 3/2/1 with only three,
 * and a short honor (singleton K, Q or J) is counted once, as high cards, not again as shortness.
 */
export function supportPoints(hand: Hand, trump: Suit): number {
  const L = lengths(hand);
  const scale = L[trump] >= 4 ? [5, 3, 1] : [3, 2, 1];
  let pts = hcp(hand);
  for (const s of SUITS) {
    if (s === trump || L[s] > 2) continue;
    const top = suitCards(hand, s)[0];
    const shortHonor = L[s] === 1 && top.rank >= JACK && top.rank < ACE;
    if (!shortHonor) pts += scale[L[s]];
  }
  return pts;
}

const shapeIs4333 = (h: Hand) => Object.values(lengths(h)).sort().join('') === '3334';

/** Partner opened 1H or 1S, RHO passed. */
export function respondToMajor(hand: Hand, major: 'H' | 'S', system: BiddingSystem = 'standard'): Advice {
  if (system === 'acol') return acolRespondToMajor(hand, major);
  const p = hcp(hand);
  const L = lengths(hand);
  const sup = L[major];
  const dp = supportPoints(hand, major);
  if (sup >= 3) {
    if (p < 5 && dp < 6) return { call: 'P', accept: [], reason: t('coach.maj.tooWeak', { p }) };
    if (p >= 13 && sup >= 4) return { call: '2NT', accept: [], reason: t('coach.maj.jacoby', { p }) };
    if (p >= 13) {
      // Jacoby 2NT promises four trumps: with three, bid a new suit first (forcing) and support the major next
      if (major === 'H' && L.S >= 4) return { call: '1S', accept: [], reason: '', ambiguous: true };
      const lower = (['D', 'C', ...(major === 'S' && L.H >= 5 ? ['H'] : [])] as Suit[]).sort((a, b) => L[b] - L[a] || (a === 'C' ? -1 : b === 'C' ? 1 : 0));
      return { call: '2' + lower[0], accept: [], reason: '', ambiguous: true };
    }
    // five trumps and shortness on a weak hand: the preemptive jump to game is standard
    if (sup >= 5 && p <= 9 && shortestOutside(hand, major) <= 1) return { call: '2' + major, accept: ['4' + major], reason: '', ambiguous: true };
    if (dp === 10 && p < 10) return { call: '2' + major, accept: ['3' + major], reason: '', ambiguous: true }; // the 10-point overlap
    if (dp >= 6 && dp <= 9) return { call: '2' + major, accept: [], reason: t('coach.maj.simple', { dp, sym: sym(major) }) };
    if (dp >= 11 && dp <= 12) return { call: '3' + major, accept: [], reason: t('coach.maj.limit', { dp, sym: sym(major) }) };
    // 10-12 high cards is a limit raise even when shortness pushes the count higher (or sits right on 10)
    return { call: '3' + major, accept: ['2' + major], reason: '', ambiguous: true };
  }
  if (p < 6) return { call: 'P', accept: [], reason: t('coach.maj.noFit', { p }) };
  if (p >= 17) {
    // far too strong for 1NT: a forcing new suit (a jump shift into spades over 1♥, else two over one)
    if (major === 'H' && L.S >= 4) return { call: '2S', accept: [], reason: '', ambiguous: true };
    const lower = (['D', 'C', ...(major === 'S' && L.H >= 5 ? ['H'] : [])] as Suit[]).sort((a, b) => L[b] - L[a] || (a === 'C' ? -1 : b === 'C' ? 1 : 0));
    return { call: '2' + lower[0], accept: [], reason: '', ambiguous: true };
  }
  if (major === 'H' && L.S >= 4 && p <= 16) return { call: '1S', accept: [], reason: t('coach.maj.oneSpade') };
  if (p <= 9) return { call: '1NT', accept: [], reason: t('coach.maj.1nt', { p, spades: major === 'H' ? t('coach.maj.noSpades') : '' }) };
  // two over one: 10 or more, as the lessons teach (docs/BRIDGE_RULES.md 13.1)
  if (p >= 10 && p <= 16) {
    const lower = (['D', 'C', ...(major === 'S' ? ['H'] : [])] as Suit[]).filter((s) => L[s] >= (s === 'H' ? 5 : 4));
    if (lower.length === 1 || (lower.length > 1 && L[lower[0]] !== L[lower[1]])) {
      const s = lower.sort((a, b) => L[b] - L[a])[0];
      return { call: '2' + s, accept: [], reason: t('coach.maj.twoOverOne', { p, suit: suitWord(s, true), sym: sym(s) }) };
    }
  }
  // 11+ with two equal suits to choose from, or none of four cards: still too strong for 1NT. Clubs with four-four, diamonds with five-five
  if (p >= 11) {
    const m: Suit = L.D >= 5 && L.D >= L.C ? 'D' : L.C >= L.D ? 'C' : 'D';
    return { call: '2' + m, accept: [], reason: '', ambiguous: true };
  }
  return { call: '1NT', accept: [], reason: '', ambiguous: true };
}

/** RHO opened 1 of `opened`. You are in direct seat. */
export function directAction(hand: Hand, opened: Suit, balancing = 0): Advice {
  // in the pass-out seat, "borrow a king": act with about 3 fewer points (docs/BRIDGE_RULES.md 15.3)
  const p = hcp(hand) + balancing;
  const L = lengths(hand);
  const unbid = SUITS.filter((s) => s !== opened);
  if (isBalanced(hand) && p >= 15 && p <= 18 && hasStopper(hand, opened))
    return { call: '1NT', accept: [], reason: t('coach.dir.1nt', { p }) };
  const levelFor = (s: Suit) => (SUITS.indexOf(s) < SUITS.indexOf(opened) ? 1 : 2); // a higher-ranking suit fits at the one level
  const overcallSuits = unbid.filter((s) => overcallQuality(hand, s, levelFor(s)));
  // a takeout double: shortness in their suit (a doubleton needs a little more) and support for every other suit
  const short = L[opened] <= 1 || (L[opened] === 2 && p >= 13);
  if (p >= 12 && short && unbid.every((s) => L[s] >= 3) && overcallSuits.length === 0)
    return { call: 'X', accept: [], reason: t('coach.dir.double', { p }) };
  const longest = Math.max(...Object.values(L));
  if (unbid.filter((x) => L[x] >= 5).length >= 2) return { call: 'P', accept: [], reason: '', ambiguous: true }; // two-suiters: Michaels/Unusual 2NT or the higher suit
  if (longest >= 7 && p >= 14) return { call: 'X', accept: [], reason: '', ambiguous: true }; // too strong for a simple overcall
  if (p >= 8 && p <= 16 && overcallSuits.length === 1) {
    const s = overcallSuits[0];
    const level = levelFor(s);
    if (level === 2 && p < 11) return { call: 'P', accept: [], reason: '', ambiguous: true };
    return { call: `${level}${s}`, accept: [], reason: t('coach.dir.overcall', { p, suit: suitWord(s, true), level, sym: sym(s) }) };
  }
  if (p < 8 && longest <= 5)
    return { call: 'P', accept: [], reason: t(unbid.some((x) => L[x] >= 5) ? 'coach.dir.weakFive' : 'coach.dir.noLong', { p }) };
  return { call: 'P', accept: [], reason: '', ambiguous: true };
}

// ---------------------------------------------------------------- Acol (docs/BRIDGE_RULES.md, Acol)

function acolOpening(hand: Hand): Advice {
  const p = hcp(hand);
  const L = lengths(hand);
  const bal = isBalanced(hand);
  const longest = Math.max(...Object.values(L));
  const pts = hcpWords(p);

  if (bal && p >= 20 && p <= 22) return { call: '2NT', accept: [], reason: t('coach.acol.2nt', { pts }) };
  if (p >= 23) return { call: '2C', accept: [], reason: t('coach.acol.2c', { pts }) };
  if (p >= 19 && longest >= 7) {
    const r = acolSuit(hand);
    return { ...r, accept: ['2C'], reason: t('coach.acol.then', { pts, edge: '', reason: r.reason }), ambiguous: true };
  }
  if (bal && p >= 12 && p <= 14) {
    const fiveMajor = L.S === 5 ? 'S' : L.H === 5 ? 'H' : null;
    return {
      call: '1NT',
      accept: fiveMajor ? ['1' + fiveMajor] : [],
      reason: t('coach.acol.1nt', { pts }),
      ambiguous: !!fiveMajor,
    };
  }
  if (bal && p >= 15 && p <= 19) {
    const r = acolSuit(hand);
    const plan = t(p <= 17 ? 'coach.acol.plan1nt' : p === 18 ? 'coach.acol.plan2nt' : 'coach.acol.plan3nt');
    return { ...r, reason: t('coach.acol.strongBal', { pts, reason: r.reason, plan }) };
  }
  if (p >= 12 || (p >= 10 && ruleOf20(hand))) {
    const r = acolSuit(hand);
    const edge = p < 12 ? t('coach.acol.rule20') : '';
    return { ...r, reason: t('coach.acol.then', { pts, edge, reason: r.reason }) };
  }
  if (p === 4 && longest >= 7) return { call: 'P', accept: [], reason: '', ambiguous: true };
  if (p >= 5 && p <= 10) {
    for (const s of ['S', 'H', 'D'] as Suit[]) {
      if (p >= 6 && L[s] === 6 && goodSuit(hand, s) && longest === 6 && !(s !== 'S' && L.S >= 4) && !(s !== 'H' && L.H >= 4))
        return { call: '2' + s, accept: [], reason: t('coach.acol.weakTwo', { pts, suit: suitWord(s), sym: sym(s) }) };
    }
    // eight or more cards: too good a suit to pass, so preempt at the four level
    for (const s of SUITS) if (L[s] >= 8) return { call: '4' + s, accept: ['3' + s], reason: '', ambiguous: true };
    for (const s of SUITS) {
      if (L[s] === 7 && goodSuit(hand, s))
        return { call: '3' + s, accept: [], reason: t('coach.acol.preempt', { pts, suit: suitWord(s), sym: sym(s) }) };
    }
    const anyLong = SUITS.some((s) => L[s] >= 6);
    return { call: 'P', accept: [], reason: t('coach.acol.noLong', { pts }), ambiguous: anyLong };
  }
  return { call: 'P', accept: [], reason: t('coach.acol.pass', { pts }) };
}

/** Acol suit choice: the longest suit; four-card suits may be opened. */
function acolSuit(hand: Hand): Advice {
  const L = lengths(hand);
  const max = Math.max(...Object.values(L));
  const one = (s: Suit, reason: string): Advice => ({ call: '1' + s, accept: [], reason });
  if (max >= 5) {
    const longSuits = SUITS.filter((s) => L[s] === max);
    const s = longSuits[0];
    if (longSuits.length > 1) return one(s, t('coach.acol.twoLong', { n: max, sym: sym(s) }));
    if (max === 5 && SUITS.some((x) => L[x] === 4)) return one(s, t('coach.acol.fiveFour', { sym: sym(s) }));
    return one(s, t('coach.open.longest', { sym: sym(s) }));
  }
  const fours = SUITS.filter((s) => L[s] === 4);
  if (fours.length === 1) return one(fours[0], t('coach.acol.four', { sym: sym(fours[0]) }));
  if (fours.length === 3) {
    const single = SUITS.find((s) => L[s] < 4)!;
    const s: Suit = single === 'H' ? 'D' : 'H';
    return one(s, t('coach.acol.three4', { suit: t(`coach.suitSg.${single}`), sym: sym(s) }));
  }
  const [hi, lo] = fours;
  if (hi === 'S' && lo === 'H') return one('H', t('coach.acol.majors'));
  if (hi === 'D' && lo === 'C') return one('C', t('coach.acol.minors'));
  if (hi === 'S' && lo === 'C') return one('C', t('coach.acol.spadesClubs'));
  return one(hi, t('coach.acol.twoFour', { sym: sym(hi) }));
}

function acolRespondTo1NT(hand: Hand): Advice {
  const p = hcp(hand);
  const L = lengths(hand);
  const pts = hcpWords(p);
  if (L.H >= 5 && L.S >= 5) return { call: '2D', accept: ['2H'], reason: t('coach.nt.bothMajors'), ambiguous: true };
  const fiveMajor = L.S >= 5 || L.H >= 5;
  const fourOther = (L.S === 5 && L.H === 4) || (L.H === 5 && L.S === 4);
  if (fourOther && p >= 11) return { call: '2C', accept: [L.S === 5 ? '2H' : '2D'], reason: '', ambiguous: true };
  if (fiveMajor) {
    const s: Suit = L.S >= 5 ? 'S' : 'H';
    const via: Suit = s === 'H' ? 'D' : 'H';
    return { call: '2' + via, accept: [], reason: t('coach.nt.transfer', { suit: suitWord(s), via: sym(via), sym: sym(s) }) };
  }
  if ((L.S === 4 || L.H === 4) && p >= 11) {
    if (shapeIs4333(hand)) return { call: '2C', accept: ['2NT'], reason: '', ambiguous: true };
    return { call: '2C', accept: [], reason: t('coach.acol.stayman', { pts }) };
  }
  if (Math.max(L.C, L.D) >= 6) {
    const m: Suit = L.C >= L.D ? 'C' : 'D';
    if (p <= 10)
      return {
        call: '2S',
        accept: [],
        reason: t('coach.acol.puppet', { pts, suit: suitWord(m), correct: m === 'D' ? t('coach.nt.correct') : '' }),
      };
    if (p <= 12) return { call: '2NT', accept: [], reason: '', ambiguous: true };
    return { call: '3NT', accept: [], reason: '', ambiguous: true };
  }
  if (p <= 10) return { call: 'P', accept: [], reason: t('coach.acol.ntPass', { pts }) };
  if (p <= 12) return { call: '2NT', accept: [], reason: t('coach.acol.ntInvite', { pts }) };
  if (p <= 18) return { call: '3NT', accept: [], reason: t('coach.acol.ntGame', { pts }) };
  return { call: '4NT', accept: [], reason: t('coach.nt.slam'), ambiguous: true };
}

/** Partner opened 1H or 1S (possibly a four-card suit), RHO passed. */
function acolRespondToMajor(hand: Hand, major: 'H' | 'S'): Advice {
  const p = hcp(hand);
  const L = lengths(hand);
  const sup = L[major];
  const dp = supportPoints(hand, major);
  const pts = hcpWords(p);
  const M = `${major === 'H' ? '♥' : '♠'}`;
  // a new suit at the two level: four or more in a minor, five hearts over 1♠
  const twoLevel = (['D', 'C', ...(major === 'S' ? ['H'] : [])] as Suit[]).filter((s) => L[s] >= (s === 'H' ? 5 : 4)).sort((a, b) => L[b] - L[a]);
  const longerMinor: Suit = L.D > L.C ? 'D' : 'C';
  if (sup >= 4) {
    if (p < 5 && dp < 6) return { call: 'P', accept: [], reason: t('coach.acol.tooWeak', { pts }) };
    if (p >= 13) {
      if (major === 'H' && L.S >= 4) return { call: '1S', accept: [], reason: '', ambiguous: true };
      const s = twoLevel[0] ?? longerMinor;
      return { call: '2' + s, accept: ['4' + major], reason: t('coach.acol.newSuitGame', { pts, sym: sym(s), suit: suitWord(major, true) }) };
    }
    if (sup >= 5 && p <= 9 && shortestOutside(hand, major) <= 1) return { call: '2' + major, accept: ['4' + major], reason: '', ambiguous: true };
    if (dp >= 6 && dp <= 9) return { call: '2' + major, accept: [], reason: t('coach.acol.simple', { dp, sym: M }) };
    if (dp >= 10 && dp <= 12) return { call: '3' + major, accept: [], reason: t('coach.acol.limit', { dp, sym: M }) };
    return { call: '3' + major, accept: ['4' + major], reason: '', ambiguous: true };
  }
  if (p < 6) return { call: 'P', accept: [], reason: t('coach.acol.noRespond', { pts }) };
  if (major === 'H' && L.S >= 4 && p <= 15) return { call: '1S', accept: [], reason: t('coach.acol.oneSpade') };
  if (p >= 16) return { call: '2' + (twoLevel[0] ?? longerMinor), accept: [], reason: '', ambiguous: true };
  if (sup === 3 && p <= 9 && !isBalanced(hand)) return { call: '2' + major, accept: ['1NT'], reason: '', ambiguous: true };
  if (isBalanced(hand)) {
    const no = t(major === 'H' ? 'coach.acol.noSupportSpades' : 'coach.acol.noSupport');
    if (p <= 9) return { call: '1NT', accept: [], reason: t('coach.acol.bal1nt', { pts, no }) };
    if (p <= 12) return { call: '2NT', accept: [], reason: t('coach.acol.bal2nt', { pts, no }) };
    return { call: '3NT', accept: [], reason: t('coach.acol.bal3nt', { pts, no }) };
  }
  if (p >= 9 && twoLevel.length) {
    const s = twoLevel[0];
    if (twoLevel.length > 1 && L[twoLevel[1]] === L[s]) return { call: '2' + s, accept: ['2' + twoLevel[1]], reason: '', ambiguous: true };
    return { call: '2' + s, accept: [], reason: t('coach.acol.twoLevel', { pts, n: L[s], suit: suitWord(s), sym: sym(s) }) };
  }
  if (p <= 9) return { call: '1NT', accept: [], reason: t('coach.acol.1nt69', { pts, spades: major === 'H' ? t('coach.acol.orSpades') : '' }) };
  return { call: '1NT', accept: [], reason: '', ambiguous: true };
}

/**
 * Acol opener's rebid with a balanced 15-19 after a one-level response in a new suit (no interference):
 * 1NT shows 15-17, a jump to 2NT 17-18, 3NT 19. Null when the hand should raise partner's major or isn't balanced 15-19.
 */
export function acolNotrumpRebid(hand: Hand, response: Suit): Advice | null {
  const p = hcp(hand);
  if (!isBalanced(hand) || p < 15 || p > 19) return null;
  if ((response === 'H' || response === 'S') && lengths(hand)[response] >= 4) return null;
  const pts = hcpWords(p);
  if (p <= 17) return { call: '1NT', accept: [], reason: t('coach.acol.rebid1nt', { pts }) };
  if (p === 18) return { call: '2NT', accept: [], reason: t('coach.acol.rebid2nt', { pts }) };
  return { call: '3NT', accept: [], reason: t('coach.acol.rebid3nt', { pts }) };
}

/** Aces plus the trump king: the five "key cards" Blackwood asks about. */
function keyCards(n: Hand, s: Hand, trump: Suit | null): number {
  const both = [...n, ...s];
  return both.filter((c) => c.rank === 14).length + (trump && both.some((c) => c.suit === trump && c.rank === 13) ? 1 : 0);
}

/** Combined points a pair needs for each target (high cards plus the dummy's shortness with a fit). */
const GRAND = 37;
const SLAM = 33;
const MAJOR_GAME = 25;
const MINOR_GAME = 28;
const NT_GAME = 25;

export interface ChosenContract {
  level: number;
  strain: Suit | 'NT';
  /** which of North-South declares: the long-trump hand, or the stronger hand in notrump */
  declarer: 'N' | 'S';
}

/**
 * The contract a sound North-South auction would reach (used by Play the computer).
 * Values a trump fit with the shorter hand's shortness only, checks key cards before bidding slam,
 * prefers 3NT to minor-suit partscores on game values, and can reach minor slams and grands.
 */
export function chooseContract(n: Hand, s: Hand): ChosenContract {
  const pts = hcp(n) + hcp(s);
  const Ln = lengths(n);
  const Ls = lengths(s);
  const fit = (x: Suit) => Ln[x] + Ls[x];
  const longHand = (x: Suit): 'N' | 'S' => (Ln[x] > Ls[x] ? 'N' : 'S');
  const strongHand: 'N' | 'S' = hcp(n) > hcp(s) ? 'N' : 'S';
  const dummyOf = (x: Suit) => (longHand(x) === 'N' ? s : n);
  // high cards, plus dummy's shortness, plus declarer's extra trump length (+1 per trump beyond five)
  const valueWithFit = (x: Suit) => {
    const declarerHand = dummyOf(x) === n ? s : n;
    return pts + supportPoints(dummyOf(x), x) - hcp(dummyOf(x)) + Math.max(0, lengths(declarerHand)[x] - 5);
  };
  const suitLevel = (x: Suit): number => {
    const total = valueWithFit(x);
    const keys = keyCards(n, s, x);
    const trumpQueen = [...n, ...s].some((c) => c.suit === x && c.rank === QUEEN);
    const major = x === 'S' || x === 'H';
    if (total >= GRAND && keys === 5 && trumpQueen) return 7;
    if (total >= SLAM && keys >= 4) return 6;
    if (total >= (major ? MAJOR_GAME : MINOR_GAME)) return major ? 4 : 5;
    return total >= 23 ? 3 : 2;
  };
  const suitContract = (x: Suit): ChosenContract => ({ level: suitLevel(x), strain: x, declarer: longHand(x) });

  const majorFit = (['S', 'H'] as Suit[]).filter((x) => fit(x) >= 8).sort((a, b) => fit(b) - fit(a))[0];
  if (majorFit) return suitContract(majorFit);

  const minorFit = (['D', 'C'] as Suit[]).filter((x) => fit(x) >= 8).sort((a, b) => fit(b) - fit(a))[0];
  const stopped = SUITS.every((x) => hasStopper(n, x) || hasStopper(s, x));
  const aces = keyCards(n, s, null);
  const shortDummy = !!minorFit && shortestOutside(dummyOf(minorFit), minorFit) <= 1;

  if (minorFit && shortDummy && valueWithFit(minorFit) >= SLAM) return suitContract(minorFit);
  if (pts >= GRAND && aces === 4) return { level: 7, strain: 'NT', declarer: strongHand };
  if (pts >= SLAM && aces >= 3) return { level: 6, strain: 'NT', declarer: strongHand };
  if (pts >= NT_GAME) {
    // game values: 3NT unless a minor fit with shortness and a suit wide open makes 5m the better game
    if (minorFit && !stopped && valueWithFit(minorFit) >= 26) return { level: 5, strain: minorFit, declarer: longHand(minorFit) };
    return { level: 3, strain: 'NT', declarer: strongHand };
  }
  if (minorFit) return { level: pts >= 21 ? 3 : 2, strain: minorFit, declarer: longHand(minorFit) };
  return { level: pts >= 23 ? 2 : 1, strain: 'NT', declarer: strongHand };
}

