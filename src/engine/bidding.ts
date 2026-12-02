/**
 * Rule-based SAYC bidding advisor used by the drills and the play-a-hand bots.
 * Each function returns the recommended call, any acceptable alternatives, and a plain-English reason.
 * `ambiguous: true` means experts could reasonably disagree; drill generators skip those hands.
 */
import {
  type Hand, type Suit, SUIT_SYMBOL, SUIT_NAME, hcp, lengths, isBalanced, ruleOf20, suitCards, hasStopper, honorsIn, SUITS, shortestOutside, JACK, QUEEN, ACE
} from './cards';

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

export function openingBid(hand: Hand): Advice {
  const p = hcp(hand);
  const L = lengths(hand);
  const bal = isBalanced(hand);
  const longest = Math.max(...Object.values(L));

  if (bal && p >= 20 && p <= 21) return { call: '2NT', accept: [], reason: `${p} HCP and balanced: 2NT shows 20-21.` };
  if (p >= 22) return { call: '2C', accept: [], reason: `${p} HCP: open the strong, artificial 2♣ (22+).` };
  if (p >= 19 && longest >= 7) {
    // nine-ish playing tricks: many experts open 2♣ even below 22 HCP
    const r = oneLevelSuit(hand);
    return { ...r, accept: ['2C'], reason: `${p} HCP. ${r.reason}`, ambiguous: true };
  }
  if (bal && p >= 15 && p <= 17) {
    const fiveMajor = L.S === 5 ? 'S' : L.H === 5 ? 'H' : null;
    return {
      call: '1NT',
      accept: fiveMajor ? ['1' + fiveMajor] : [],
      reason: `${p} HCP and balanced: 1NT (15-17) describes it in one bid.`,
      ambiguous: !!fiveMajor,
    };
  }
  const opens = p >= 12 || (p >= 10 && ruleOf20(hand));
  if (opens) {
    const r = oneLevelSuit(hand);
    const edge = p < 12 ? ' (Rule of 20 says open)' : '';
    return { ...r, reason: `${p} HCP${edge}. ${r.reason}` };
  }
  // weak hands (a 4-count preempt is a matter of style, so those aren't drilled)
  if (p === 4 && longest >= 7) return { call: 'P', accept: [], reason: '', ambiguous: true };
  if (p >= 5 && p <= 10) {
    for (const s of ['S', 'H', 'D'] as Suit[]) {
      if (L[s] === 6 && goodSuit(hand, s) && longest === 6 && !(s !== 'S' && L.S >= 4) && !(s !== 'H' && L.H >= 4))
        return { call: '2' + s, accept: [], reason: `${p} HCP with a good six-card ${SUIT_NAME[s]} suit: a weak two (2${sym(s)}).` };
    }
    for (const s of SUITS) {
      if (L[s] === 7 && goodSuit(hand, s))
        return { call: '3' + s, accept: [], reason: `${p} HCP with a good seven-card suit: preempt 3${sym(s)} to take away their bidding room.` };
    }
    const anyLong = SUITS.some((s) => L[s] >= 6);
    return { call: 'P', accept: [], reason: `${p} HCP is not enough to open, and no good long suit for a preempt.`, ambiguous: anyLong };
  }
  return { call: 'P', accept: [], reason: `${p} HCP: not enough to open. Pass and listen.` };
}

function oneLevelSuit(hand: Hand): Advice {
  const L = lengths(hand);
  const max = Math.max(...Object.values(L));
  const longSuits = SUITS.filter((s) => L[s] === max); // S,H,D,C order = high to low
  if (max >= 5) {
    // longest suit; with equal 5+ suits open the higher-ranking
    const s = longSuits[0];
    const amb = max === 5 && longSuits.length === 1 && (s === 'D' || s === 'C') && (L.S === 5 || L.H === 5);
    if (s === 'S' || s === 'H') return { call: '1' + s, accept: [], reason: `Open your five-card-plus major: 1${sym(s)}.`, ambiguous: amb };
    // minor is longest
    const majorFive = L.S >= 5 ? 'S' : L.H >= 5 ? 'H' : null;
    return {
      call: '1' + s,
      accept: [],
      reason: longSuits.length > 1 ? `Two equally long suits: open the higher-ranking, 1${sym(s)}.` : `Open your longest suit, 1${sym(s)}.`,
      ambiguous: !!majorFive && L[s] - (L[majorFive] ?? 0) < 1,
    };
  }
  // no 5-card suit
  if (L.D >= 4 && L.D >= L.C) {
    return { call: '1D', accept: [], reason: L.C === 4 ? 'No five-card major. With 4-4 in the minors, open 1♦.' : 'No five-card major: open your longer minor, 1♦.' };
  }
  if (L.C > L.D) return { call: '1C', accept: [], reason: 'No five-card major: open your longer minor, 1♣.' };
  if (L.D > L.C) return { call: '1D', accept: [], reason: 'No five-card major: open your longer minor, 1♦.' };
  return { call: '1C', accept: [], reason: 'No five-card major and 3-3 in the minors: open 1♣.' };
}

export function respondTo1NT(hand: Hand): Advice {
  const p = hcp(hand);
  const L = lengths(hand);
  if (L.H >= 5 && L.S >= 5) return { call: '2D', accept: ['2H'], reason: 'Both majors: transfer to one of them.', ambiguous: true };
  const fiveMajor = L.S >= 5 || L.H >= 5;
  const fourOther = (L.S === 5 && L.H === 4) || (L.H === 5 && L.S === 4);
  if (fourOther && p >= 8) return { call: '2C', accept: [L.S === 5 ? '2H' : '2D'], reason: '', ambiguous: true }; // Stayman or transfer, by agreement
  if (fiveMajor) {
    const s: Suit = L.S >= 5 ? 'S' : 'H';
    const t = s === 'H' ? '2D' : '2H';
    return { call: t, accept: [], reason: `Five or more ${SUIT_NAME[s]}: Jacoby transfer. Bid ${t === '2D' ? '2♦' : '2♥'} and partner bids 2${sym(s)}, so the strong hand becomes declarer. Transfers work at any strength, and with a weak hand your long suit plays better than 1NT.` };
  }
  if ((L.S === 4 || L.H === 4) && p >= 8) {
    if (shapeIs4333(hand)) return { call: '2C', accept: [p <= 9 ? '2NT' : '3NT'], reason: '', ambiguous: true }; // many experts skip Stayman with 4-3-3-3
    return { call: '2C', accept: [], reason: `${p} HCP with a four-card major: Stayman (2♣) asks partner for a four-card major so you can find a 4-4 fit.` };
  }
  if (Math.max(L.C, L.D) >= 6) {
    const m: Suit = L.C >= L.D ? 'C' : 'D';
    if (p <= 7)
      return {
        call: '2S',
        accept: [],
        reason: `${p} HCP with six ${SUIT_NAME[m]}: 2♠ is a puppet to 3♣. Partner must bid 3♣; you pass${m === 'D' ? ' or correct to 3♦' : ''}, a sign-off in your long minor.`,
      };
    if (p <= 9) return { call: '2NT', accept: [], reason: '', ambiguous: true };
    return { call: '3NT', accept: [], reason: '', ambiguous: true };
  }
  if (p <= 7) return { call: 'P', accept: [], reason: `${p} HCP: partner has at most 17, so 25 for game is out of reach. Pass.` };
  if (p <= 9) return { call: '2NT', accept: [], reason: `${p} HCP, no four-card major: invite with 2NT. Partner bids 3NT with a maximum.` };
  if (p <= 15) return { call: '3NT', accept: [], reason: `${p} HCP plus partner's 15-17 is enough for game. Bid 3NT.` };
  return { call: '4NT', accept: [], reason: 'Slam interest: quantitative 4NT.', ambiguous: true };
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
export function respondToMajor(hand: Hand, major: 'H' | 'S'): Advice {
  const p = hcp(hand);
  const L = lengths(hand);
  const sup = L[major];
  const dp = supportPoints(hand, major);
  if (sup >= 3) {
    if (p < 5 && dp < 6) return { call: 'P', accept: [], reason: `Even with support, ${p} HCP is too weak to respond.` };
    if (p >= 13 && sup >= 4) return { call: '2NT', accept: [], reason: `${p} HCP and four-card support: Jacoby 2NT, a game-forcing raise.` };
    if (p >= 13) return { call: '2NT', accept: [], reason: '', ambiguous: true };
    // five trumps and shortness on a weak hand: the preemptive jump to game is standard
    if (sup >= 5 && p <= 9 && shortestOutside(hand, major) <= 1) return { call: '2' + major, accept: ['4' + major], reason: '', ambiguous: true };
    if (dp === 10 && p < 10) return { call: '2' + major, accept: ['3' + major], reason: '', ambiguous: true }; // the 10-point overlap
    if (dp >= 6 && dp <= 9) return { call: '2' + major, accept: [], reason: `${dp} support points (high cards plus shortness), with support: a simple raise to 2${sym(major)} (6-10).` };
    if (dp >= 11 && dp <= 12) return { call: '3' + major, accept: [], reason: `${dp} support points (high cards plus shortness), with support: a limit raise to 3${sym(major)} (10-12). Partner bids game with extras.` };
    // 10-12 high cards is a limit raise even when shortness pushes the count higher (or sits right on 10)
    return { call: '3' + major, accept: ['2' + major], reason: '', ambiguous: true };
  }
  if (p < 6) return { call: 'P', accept: [], reason: `${p} HCP and no fit: pass. You need about 6 points to respond.` };
  if (p >= 17) {
    // far too strong for 1NT: a forcing new suit (a jump shift into spades over 1♥, else two over one)
    if (major === 'H' && L.S >= 4) return { call: '2S', accept: [], reason: '', ambiguous: true };
    const lower = (['D', 'C', ...(major === 'S' && L.H >= 5 ? ['H'] : [])] as Suit[]).sort((a, b) => L[b] - L[a] || (a === 'C' ? -1 : b === 'C' ? 1 : 0));
    return { call: '2' + lower[0], accept: [], reason: '', ambiguous: true };
  }
  if (major === 'H' && L.S >= 4 && p <= 16) return { call: '1S', accept: [], reason: `Show your four-card-plus spade suit at the one level: 1♠ (6+, forcing).` };
  if (p <= 9) return { call: '1NT', accept: [], reason: `${p} HCP, no fit${major === 'H' ? ' and no four spades' : ''}: 1NT (6-10).` };
  if (p >= 11 && p <= 16) {
    const lower = (['D', 'C', ...(major === 'S' ? ['H'] : [])] as Suit[]).filter((s) => L[s] >= (s === 'H' ? 5 : 4));
    if (lower.length === 1 || (lower.length > 1 && L[lower[0]] !== L[lower[1]])) {
      const s = lower.sort((a, b) => L[b] - L[a])[0];
      return { call: '2' + s, accept: [], reason: `${p} HCP with a four-card-plus ${SUIT_NAME[s]} suit: a two-over-one response, 2${sym(s)} (10+, forcing).` };
    }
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
    return { call: '1NT', accept: [], reason: `${p} HCP, balanced, with a stopper in their suit: 1NT overcall (15-18).` };
  const overcallSuits = unbid.filter((s) => L[s] >= 5 && goodSuit(hand, s));
  if (p >= 12 && L[opened] <= 1 && unbid.every((s) => L[s] >= 3) && overcallSuits.length === 0)
    return { call: 'X', accept: [], reason: `${p} HCP, short in their suit, support for all the others: a takeout double asks partner to pick.` };
  const longest = Math.max(...Object.values(L));
  if (unbid.filter((x) => L[x] >= 5).length >= 2) return { call: 'P', accept: [], reason: '', ambiguous: true }; // two-suiters: Michaels/Unusual 2NT or the higher suit
  if (longest >= 7 && p >= 14) return { call: 'X', accept: [], reason: '', ambiguous: true }; // too strong for a simple overcall
  if (p >= 8 && p <= 16 && overcallSuits.length === 1) {
    const s = overcallSuits[0];
    const level = SUITS.indexOf(s) < SUITS.indexOf(opened) ? 1 : 2; // higher-ranking suit fits at 1 level
    if (level === 2 && p < 11) return { call: 'P', accept: [], reason: '', ambiguous: true };
    return { call: `${level}${s}`, accept: [], reason: `${p} HCP and a good five-card-plus ${SUIT_NAME[s]} suit: overcall ${level}${sym(s)}.` };
  }
  if (p < 8 && longest <= 5)
    return { call: 'P', accept: [], reason: unbid.some((x) => L[x] >= 5) ? `${p} HCP and your five-card suit is too weak to overcall: pass.` : `${p} HCP and no long suit: pass.` };
  return { call: 'P', accept: [], reason: '', ambiguous: true };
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

