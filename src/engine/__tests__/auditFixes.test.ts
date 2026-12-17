/**
 * Bugs found in the bidding and hints audit (docs/BIDDING_AUDIT.md, section 4.1), one case each.
 */
import { describe, it, expect } from 'vitest';
import { parseHand, type Seat } from '../cards';
import { robotCall, meaningOf, type Auction } from '../auction';
import { respondToMajor } from '../bidding';
import { hintFor } from '../review';
import { tipFor } from '../coach';
import { newPlay, playCard } from '../play';

const A = (dealer: Seat, ...calls: string[]): Auction => ({ dealer, calls });
const R = (hand: string, dealer: Seat, ...calls: string[]) => robotCall(parseHand(hand), A(dealer, ...calls));

describe('B1: the pass-out seat acts lighter, it does not bid higher', () => {
  it('16 balanced over a weak two bids 2NT in either seat', () => {
    expect(R('AQ4.KJ3.KJ82.Q73', 'E', '2D')).toBe('2NT');
    expect(R('AQ4.KJ3.KJ82.Q73', 'W', '2D', 'P', 'P')).toBe('2NT');
  });
  it('19 balanced still bids 3NT', () => {
    expect(R('AQ4.KQ3.KJ82.AJ3', 'W', '2D', 'P', 'P')).toBe('3NT');
  });
});

describe("B2: a new suit over partner's weak two is forcing", () => {
  it('opener does not pass it', () => {
    expect(R('K4.72.KQJ862.973', 'S', '2D', 'P', '2H', 'P')).not.toBe('P');
  });
  it('it shows a five-card suit and real values', () => {
    expect(meaningOf(A('S', '2D', 'P', '2H'), 2)).toContain('14 or more');
    expect(meaningOf(A('S', '2D', 'P', '2H'), 2)).toContain('5 or more hearts');
  });
  it('responder without the values to force passes instead of bidding a new suit', () => {
    expect(R('8.KQJ863.Q7.J752', 'N', '2D', 'P')).toBe('P');
  });
});

describe('B3: bidding hints read the table from the seat on turn', () => {
  const hand = parseHand('KQ843.72.A62.J53');
  it("West answering partner East's 1H is not told it is an overcall", () => {
    const h = hintFor(hand, A('E', '1H', 'P'));
    expect(h.call).toBe('1S');
    expect(h.why).not.toMatch(/overcall/i);
  });
  it('every seat answering partner gets the same reason', () => {
    const south = hintFor(hand, A('N', '1H', 'P')).why;
    expect(hintFor(hand, A('S', '1H', 'P')).why).toBe(south);
    expect(hintFor(hand, A('E', '1H', 'P')).why).toBe(south);
    expect(hintFor(hand, A('W', '1H', 'P')).why).toBe(south);
  });
});

describe('B4: Jacoby 2NT is only bid with four trumps', () => {
  it('with three trumps and game values responder bids a new suit first', () => {
    const c = respondToMajor(parseHand('K82.AQ4.KJ64.J73'), 'S').call;
    expect(c).not.toBe('2NT');
    expect(c).toBe('2D');
  });
  it('four trumps still bid Jacoby', () => {
    expect(respondToMajor(parseHand('K852.AQ4.KJ6.J73'), 'S').call).toBe('2NT');
  });
});

describe('B5: after Stayman, 9 points invites as it would without Stayman', () => {
  it('9 invites with 2NT, 10 bids game', () => {
    expect(R('KJ842.Q853.K6.73', 'N', '1NT', 'P', '2C', 'P', '2D', 'P')).toBe('2NT');
    expect(R('KJ84.Q3.K642.732', 'N', '1NT', 'P', '2C', 'P', '2H', 'P')).toBe('2NT');
    expect(R('KJ84.Q3.A642.732', 'N', '1NT', 'P', '2C', 'P', '2H', 'P')).toBe('3NT');
  });
});

describe('B6: the draw-trumps tip needs a trump in the hand on lead', () => {
  it('dummy on lead with no trumps is not told to draw them', () => {
    const deal = {
      N: parseHand('-.AKQ2.AK432.5432'),
      S: parseHand('AKQJT98.3.65.AK6'),
      E: parseHand('765.J987.QJT.QJ7'),
      W: parseHand('432.T654.987.T98'),
    };
    let st = newPlay(deal, 'S', 'S');
    const card = (x: string) => ({ suit: x[0] as 'S' | 'H' | 'D' | 'C', rank: '23456789TJQKA'.indexOf(x[1]) + 2 });
    // West leads a club to South's ace; South crosses to dummy's heart ace
    for (const x of ['CT', 'C2', 'C7', 'CA', 'H3', 'H4', 'HA', 'H7']) st = playCard(st, card(x));
    expect(st.turn).toBe('N');
    expect(tipFor(st)).not.toMatch(/Drawing them/);
  });
});

describe('4.2: inconsistencies', () => {
  it('two over one is bid with 10, as the lessons teach', () => {
    expect(respondToMajor(parseHand('Q43.7.K842.AJ953'), 'H').call).toBe('2C');
  });
  it('a pass limits the hand, and later bids are read inside that limit', () => {
    // North passed in first seat, then answers partner's 1H with 1S
    expect(meaningOf(A('N', 'P', 'P', '1H', 'P', '1S'), 4)).toContain('6 to 11');
  });
  it("opener does not count on points partner denied by passing 1NT", () => {
    // 1NT P P (2H) P P 2NT: partner passed 1NT, so has at most 7; 17 opposite that is no game
    expect(R('AK3.KQ4.A862.J73', 'N', '1NT', 'P', 'P', '2H', 'P', 'P', '2NT', 'P')).toBe('P');
  });
  it("2C opener's suit rebid shows five", () => {
    expect(meaningOf(A('N', '2C', 'P', '2D', 'P', '2H'), 4)).toContain('5 or more hearts');
  });
  it('Blackwood bids the grand slam with every ace and the values for it', () => {
    expect(R('AKQJ32.KQ.AQ.KJ2', 'N', '1S', 'P', '2NT', 'P', '4NT', 'P', '5H', 'P')).toBe('7S');
    // one ace missing: the small slam
    expect(R('AKQJ32.KQ.KQ.KJ2', 'N', '1S', 'P', '2NT', 'P', '4NT', 'P', '5H', 'P')).toBe('6S');
  });
});
