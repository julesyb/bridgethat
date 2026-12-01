/**
 * Rule-based SAYC bidding advisor used by the drills and the play-a-hand bots.
 * Each function returns the recommended call, any acceptable alternatives, and a plain-English reason.
 * `ambiguous: true` means experts could reasonably disagree; drill generators skip those hands.
 */
import {
  type Hand, type Suit, SUIT_SYMBOL, SUIT_NAME, hcp, lengths, isBalanced, ruleOf20, suitCards, dummyPoints, hasStopper, honorsIn, SUITS,
} from './cards';

export interface Advice {
  call: string;
  accept: string[];
  reason: string;
  ambiguous?: boolean;
}

const sym = (s: Suit) => SUIT_SYMBOL[s];

function goodSuit(hand: Hand, s: Suit): boolean {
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
  if (bal && p >= 15 && p <= 17) {
    const fiveMajor = L.S === 5 ? 'S' : L.H === 5 ? 'H' : null;
    return {
      call: '1NT',
      accept: fiveMajor ? ['1' + fiveMajor] : [],
      reason: `${p} HCP and balanced: 1NT (15-17) describes it in one bid.`,
      ambiguous: !!fiveMajor,
    };
  }
  const opens = p >= 12 || (p >= 11 && ruleOf20(hand));
  if (opens) {
    const r = oneLevelSuit(hand);
    const edge = p === 11 ? ' (Rule of 20 says open)' : '';
    return { ...r, reason: `${p} HCP${edge}. ${r.reason}` };
  }
  // weak hands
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
  return { call: '1C', accept: [], reason: 'No five-card major and 3-3 in the minors: open 1♣.' };
}

export function respondTo1NT(hand: Hand): Advice {
  const p = hcp(hand);
  const L = lengths(hand);
  if (L.H >= 5 && L.S >= 5) return { call: '2D', accept: ['2H'], reason: 'Both majors: transfer to one of them.', ambiguous: true };
  if (L.S >= 6 || L.H >= 6 || (L.S === 5 && L.H < 4) || (L.H === 5 && L.S < 4)) {
    const s: Suit = L.S >= 5 ? 'S' : 'H';
    if (L.S === 5 && L.H === 5) return { call: '2D', accept: [], reason: '', ambiguous: true };
    const t = s === 'H' ? '2D' : '2H';
    return { call: t, accept: [], reason: `Five or more ${SUIT_NAME[s]}: Jacoby transfer. Bid ${t === '2D' ? '2♦' : '2♥'} and partner bids 2${sym(s)}, so the strong hand becomes declarer. Transfers work at any strength.` };
  }
  if ((L.S === 4 || L.H === 4) && p >= 8) {
    if ((L.S === 5 || L.H === 5)) return { call: '2C', accept: [], reason: '', ambiguous: true };
    return { call: '2C', accept: [], reason: `${p} HCP with a four-card major: Stayman (2♣) asks partner for a four-card major so you can find a 4-4 fit.` };
  }
  if (Math.max(L.C, L.D) >= 6) return { call: 'P', accept: [], reason: '', ambiguous: true };
  if (p <= 7) return { call: 'P', accept: [], reason: `${p} HCP: partner has at most 17, so 25 for game is out of reach. Pass.` };
  if (p <= 9) return { call: '2NT', accept: [], reason: `${p} HCP, no four-card major: invite with 2NT. Partner bids 3NT with a maximum.` };
  if (p <= 15) return { call: '3NT', accept: [], reason: `${p} HCP plus partner's 15-17 is enough for game. Bid 3NT.` };
  return { call: '4NT', accept: [], reason: 'Slam interest: quantitative 4NT.', ambiguous: true };
}

/** Partner opened 1H or 1S, RHO passed. */
export function respondToMajor(hand: Hand, major: 'H' | 'S'): Advice {
  const p = hcp(hand);
  const L = lengths(hand);
  const sup = L[major];
  const dp = p + dummyPoints(hand, major);
  if (sup >= 3) {
    if (p < 5 && dp < 6) return { call: 'P', accept: [], reason: `Even with support, ${p} HCP is too weak to respond.` };
    if (p >= 13 && sup >= 4) return { call: '2NT', accept: [], reason: `${p} HCP and four-card support: Jacoby 2NT, a game-forcing raise.` };
    if (p >= 13) return { call: '2NT', accept: [], reason: '', ambiguous: true };
    if (dp >= 6 && dp <= 9) return { call: '2' + major, accept: [], reason: `${dp} points counting shortness, with support: a simple raise to 2${sym(major)} (6-10).` };
    if (dp >= 11 && dp <= 12) return { call: '3' + major, accept: [], reason: `${dp} points counting shortness, with support: a limit raise to 3${sym(major)} (10-12). Partner bids game with extras.` };
    return { call: '2' + major, accept: ['3' + major], reason: '', ambiguous: true };
  }
  if (p < 6) return { call: 'P', accept: [], reason: `${p} HCP and no fit: pass. You need about 6 points to respond.` };
  if (major === 'H' && L.S >= 4 && p <= 16) return { call: '1S', accept: [], reason: `Show your four-card-plus spade suit at the one level: 1♠ (6+, forcing).` };
  if (p <= 9) return { call: '1NT', accept: [], reason: `${p} HCP, no fit${major === 'H' ? ' and no four spades' : ''}: 1NT (6-10).` };
  if (p >= 11 && p <= 16) {
    const lower = (['D', 'C', ...(major === 'S' ? ['H'] : [])] as Suit[]).filter((s) => L[s] >= (s === 'H' ? 5 : 4));
    if (lower.length === 1 || (lower.length > 1 && L[lower[0]] !== L[lower[1]])) {
      const s = lower.sort((a, b) => L[b] - L[a])[0];
      return { call: '2' + s, accept: [], reason: `${p} HCP with a good ${SUIT_NAME[s]} suit: a two-over-one response, 2${sym(s)} (10+, forcing).` };
    }
  }
  return { call: '1NT', accept: [], reason: '', ambiguous: true };
}

/** RHO opened 1 of `opened`. You are in direct seat. */
export function directAction(hand: Hand, opened: Suit): Advice {
  const p = hcp(hand);
  const L = lengths(hand);
  const unbid = SUITS.filter((s) => s !== opened);
  if (isBalanced(hand) && p >= 15 && p <= 18 && hasStopper(hand, opened))
    return { call: '1NT', accept: [], reason: `${p} HCP, balanced, with a stopper in their suit: 1NT overcall (15-18).` };
  const overcallSuits = unbid.filter((s) => L[s] >= 5 && goodSuit(hand, s));
  if (p >= 12 && L[opened] <= 1 && unbid.every((s) => L[s] >= 3) && overcallSuits.length === 0)
    return { call: 'X', accept: [], reason: `${p} HCP, short in their suit, support for all the others: a takeout double asks partner to pick.` };
  if (p >= 8 && p <= 16 && overcallSuits.length === 1) {
    const s = overcallSuits[0];
    const level = SUITS.indexOf(s) < SUITS.indexOf(opened) ? 1 : 2; // higher-ranking suit fits at 1 level
    if (level === 2 && p < 11) return { call: 'P', accept: [], reason: '', ambiguous: true };
    return { call: `${level}${s}`, accept: [], reason: `${p} HCP and a good five-card-plus ${SUIT_NAME[s]} suit: overcall ${level}${sym(s)}.` };
  }
  if (p < 8 && Math.max(...Object.values(L)) <= 5) return { call: 'P', accept: [], reason: `${p} HCP and no long suit: pass.` };
  return { call: 'P', accept: [], reason: '', ambiguous: true };
}

/** Pick a reasonable contract for North-South given both hands (used by Play a Hand). */
export function chooseContract(n: Hand, s: Hand): { level: number; strain: Suit | 'NT' } {
  const pts = hcp(n) + hcp(s);
  const Ln = lengths(n);
  const Ls = lengths(s);
  const fit = (x: Suit) => Ln[x] + Ls[x];
  const major = (['S', 'H'] as Suit[]).filter((x) => fit(x) >= 8).sort((a, b) => fit(b) - fit(a))[0];
  const minor = (['D', 'C'] as Suit[]).filter((x) => fit(x) >= 8).sort((a, b) => fit(b) - fit(a))[0];
  const shortness = (h: Hand, t: Suit) => dummyPoints(h, t);
  if (major) {
    const total = pts + Math.max(shortness(n, major), shortness(s, major));
    if (total >= 33) return { level: 6, strain: major };
    if (total >= 25) return { level: 4, strain: major };
    if (total >= 23) return { level: 3, strain: major };
    return { level: 2, strain: major };
  }
  const stopped = SUITS.every((x) => hasStopper(n, x) || hasStopper(s, x));
  if (pts >= 33 && stopped) return { level: 6, strain: 'NT' };
  if (pts >= 25 && (stopped || !minor)) return { level: 3, strain: 'NT' };
  if (minor) {
    const total = pts + Math.max(shortness(n, minor), shortness(s, minor));
    if (total >= 29) return { level: 5, strain: minor };
    if (total >= 23) return { level: 3, strain: minor };
    return { level: 2, strain: minor };
  }
  if (pts >= 23) return { level: 2, strain: 'NT' };
  return { level: 1, strain: 'NT' };
}

export { suitCards };
