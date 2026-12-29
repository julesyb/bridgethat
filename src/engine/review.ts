/**
 * Learn from your hands: the coach's view of your calls in an auction, and a finished hand replayed
 * so the play can be studied again. Pure functions, no UI.
 */
import { SEATS, hcp, isBalanced, partnerOf, sideOf, type Card, type Deal, type Seat } from './cards';
import { parseBid, robotCall, seatAt, meaningOf, toCall, type Auction } from './auction';
import { openingBid, respondTo1NT, respondToMajor, directAction, acolNotrumpRebid, type BiddingSystem } from './bidding';
import { newPlay, playCard, type PlayState } from './play';
import type { Decision } from './coach';
import type { PlaySetup } from './setup';
import { t, suitWord, callText, type Key } from '../i18n';

/** The coach's suggestion for your call, with the reason when it's a standard situation, in the given system. */
export function hintFor(hand: Card[], a: Auction, system: BiddingSystem = 'standard'): { call: string; why: string } {
  const call = robotCall(hand, a, system);
  // the hint is for whoever is on turn: South against the computer, any seat at a table with friends
  const me = toCall(a);
  const partner = partnerOf(me);
  const us = sideOf(me);
  const calls = a.calls.map((c, i) => ({ c, seat: seatAt(a, i) }));
  const bids = calls.filter((x) => parseBid(x.c));
  const mine = calls.filter((x) => x.seat === me && x.c !== 'P');
  const ours = calls.filter((x) => sideOf(x.seat) === us && x.c !== 'P');
  const reasonIf = (adv: { call: string; reason: string }) => (adv.call === call && adv.reason ? adv.reason : '');
  let why = '';
  if (!bids.length) why = reasonIf(openingBid(hand, system));
  else if (bids[0].seat === partner && !mine.length && bids.length === 1) {
    const o = parseBid(bids[0].c)!;
    if (o.level === 1 && o.strain === 'NT') why = reasonIf(respondTo1NT(hand, system));
    else if (o.level === 1 && (o.strain === 'H' || o.strain === 'S')) why = reasonIf(respondToMajor(hand, o.strain, system));
  } else if (system === 'acol' && bids.length === 2 && bids[0].seat === me && bids[1].seat === partner && mine.length === 1 && ours.length === 2 && calls.every((x) => sideOf(x.seat) === us || x.c === 'P')) {
    // I opened a suit, partner answered a new suit at the one level: the notrump rebid ranges
    const o = parseBid(bids[0].c)!;
    const r = parseBid(bids[1].c)!;
    if (o.level === 1 && o.strain !== 'NT' && r.level === 1 && r.strain !== 'NT' && r.strain !== o.strain) {
      const adv = acolNotrumpRebid(hand, r.strain);
      if (adv) why = reasonIf(adv);
    }
  } else if (system === 'standard' && bids.length === 2 && bids[0].seat === me && bids[1].seat === partner && bids[1].c === '2NT' && mine.length === 1) {
    // I opened a major, partner answered Jacoby 2NT: shortness first, then strength
    const o = parseBid(bids[0].c)!;
    const c = parseBid(call);
    if (o.level === 1 && (o.strain === 'H' || o.strain === 'S') && c) {
      const major = suitWord(o.strain);
      if (c.level === 3 && c.strain !== 'NT' && c.strain !== o.strain) why = t('coach.jacoby.short', { major, suit: suitWord(c.strain as 'S' | 'H' | 'D' | 'C', true), call: callText(call) });
      else if (c.level === 3 && c.strain === o.strain) why = t('coach.jacoby.strong', { major, call: callText(call) });
      else if (c.level === 3 && c.strain === 'NT') why = t('coach.jacoby.medium', { major, call: callText(call) });
      else if (c.level === 4 && c.strain === o.strain) why = t('coach.jacoby.min', { major, call: callText(call) });
    }
  } else if (sideOf(bids[0].seat) !== us && !ours.length && bids.length === 1) {
    const o = parseBid(bids[0].c)!;
    if (o.level === 1 && o.strain !== 'NT') why = reasonIf(directAction(hand, o.strain));
  }
  if (!why) {
    // no standard rule fits: say what the hand holds, plainly
    const word = (n: number) => (n === 0 ? '' : n <= 10 ? t(`coach.num.${n}` as Key) : String(n));
    const len = (s: 'S' | 'H' | 'D' | 'C') => hand.filter((c) => c.suit === s).length;
    const bid = parseBid(call);
    // name the suit the call is about; for notrump, double or pass, the longest suit
    const suit = bid && bid.strain !== 'NT' ? (bid.strain as 'S' | 'H' | 'D' | 'C') : (['S', 'H', 'D', 'C'] as const).slice().sort((x, y) => len(y) - len(x))[0];
    const n = len(suit);
    const shape = bid && bid.strain === 'NT' ? (isBalanced(hand) ? t('coach.hint.balanced') : '')
      : n === 0 ? t('coach.hint.void', { suit: suitWord(suit) })
      : t('coach.hint.suit', { n: word(n), suit: n === 1 ? t(`coach.suitSg.${suit}` as Key) : suitWord(suit) });
    const hold = t('coach.hint.hold', { p: hcp(hand), shape });
    // lead with what the call itself says, read the way the robots read it
    if (call === 'P') {
      // say why by who bid last: partner placed it, they bid and we have nothing to add, or we've said our piece
      const last = bids[bids.length - 1];
      if (!last) why = `${hold} ${t('coach.hint.passEnd')}`;
      else if (last.seat === partner) why = t('coach.hint.passPartner', { call: callText(last.c), hold });
      else if (sideOf(last.seat) !== us && !mine.length) why = t('coach.hint.passThem', { call: callText(last.c), hold });
      else if (sideOf(last.seat) !== us) why = t('coach.hint.passSaid', { call: callText(last.c), hold });
      else why = `${hold} ${t('coach.hint.passEnd')}`;
    }
    else {
      let m = meaningOf({ dealer: a.dealer, calls: [...a.calls, call] }, a.calls.length, system);
      if (m === t('mean.natural')) m = t('coach.hint.natural');
      why = bid ? `${t('coach.hint.bid', { call: callText(call) })} ${m} ${hold}` : `${m} ${hold}`;
    }
  }
  // full words, not abbreviations
  return { call, why: why.replace(/\b1 HCP\b/g, '1 high-card point').replace(/\bHCP\b/g, 'high-card points') };
}


export interface CallReview {
  /** your call, and the coach's for the same moment */
  mine: string;
  coach: string;
  why: string;
  /** the auction up to (not including) this call */
  before: Auction;
}

/** Each of South's calls in the auction, next to what the coach would have called. */
export function reviewAuction(hand: Card[], a: Auction, system: BiddingSystem = 'standard'): CallReview[] {
  const out: CallReview[] = [];
  a.calls.forEach((call, i) => {
    if (seatAt(a, i) !== 'S') return;
    const before = { dealer: a.dealer, calls: a.calls.slice(0, i) };
    const h = hintFor(hand, before, system);
    out.push({ mine: call, coach: h.call, why: h.why, before });
  });
  return out;
}

/** A hand you played, kept on this device so you can learn from it later. */
export interface LoggedHand {
  /** yyyy-mm-dd */
  date: string;
  setup: PlaySetup;
  /** every card in the order played */
  cards: Card[];
  /** points for North-South */
  score: number;
}

/**
 * The same hand with the table turned so `you` sit South, as every hand in the log is kept: a hand played with
 * friends from West, North or East reads like one played against the computer. Cards, contract and the bidding
 * all turn together; the declaring side's vulnerability does not change.
 */
/** A copy of a hand's setup that shares nothing with the hand in play, for the hand log: the background studies of a hand are kept
 * for as long as its deal is, so the log must hold its own copy or it keeps every study it ever saw (and its solver tables) alive. */
export function unlinked(setup: PlaySetup): PlaySetup {
  return JSON.parse(JSON.stringify(setup)) as PlaySetup;
}

export function asSouth(setup: PlaySetup, you: Seat): PlaySetup {
  const by = (SEATS.indexOf('S') - SEATS.indexOf(you) + 4) % 4;
  if (!by) return setup;
  const turn = (s: Seat) => SEATS[(SEATS.indexOf(s) + by) % 4];
  const deal = Object.fromEntries(SEATS.map((s) => [turn(s), setup.deal[s]])) as Deal;
  return {
    ...setup,
    deal,
    declarer: turn(setup.declarer ?? 'S'),
    ...(setup.auction ? { auction: { ...setup.auction, dealer: turn(setup.auction.dealer) } } : {}),
  };
}

/** Play the hand through again, collecting the player's decisions: both hands of declarer's side, or South's own cards when defending. */
export function replayHand(h: LoggedHand): { final: PlayState; decisions: Decision[]; defending: boolean } {
  const declarer = h.setup.declarer ?? 'S';
  const defending = sideOf(declarer) === 'EW';
  let st = newPlay(h.setup.deal, h.setup.strain, declarer);
  const decisions: Decision[] = [];
  for (const card of h.cards) {
    if (defending ? st.turn === 'S' : sideOf(st.turn) === 'NS') decisions.push({ before: st, card });
    st = playCard(st, card);
  }
  return { final: st, decisions, defending };
}
