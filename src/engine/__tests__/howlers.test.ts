/**
 * Calls a good player would never make. Each case here came out of running the robots through
 * thousands of random deals and reading the auctions that went wrong.
 */
import { describe, it, expect } from 'vitest';
import { parseHand, makeRng, dealHands } from '../cards';
import { robotCall, robotsBid, meaningOf, type Auction } from '../auction';
import { openingBid, respondToMajor } from '../bidding';

const A = (dealer: Auction['dealer'], ...calls: string[]): Auction => ({ dealer, calls });
/** North deals; the hand belongs to whoever is next to call. */
const R = (hand: string, ...calls: string[]) => robotCall(parseHand(hand), A('N', ...calls));

describe('strong hands show their strength', () => {
  it('a 20-count does not rebid its suit at the two level', () => {
    expect(R('AKT.AQ8.7.AQJT97', '1C', 'P', '1H', 'P')).toBe('3C');
    expect(R('42.AK3.KQ.AKJ875', '1C', 'P', '1D', 'P')).toBe('3C');
    expect(R('A3.AKQJ52.KQ4.72', '1H', 'P', '1S', 'P')).toBe('4H');
    expect(R('KQ4.72.A3.AKQJ52', '1C', 'P', '1H', 'P')).toBe('3NT'); // the unbid suits are held
  });
  it('responder with 11 opposite an opening invites instead of bidding the cheapest notrump', () => {
    expect(R('AT8.76.KT985.A83', '1C', 'P', '1D', 'P', '1H', 'P')).toBe('2NT');
  });
  it('13 points is too many for a 1NT response', () => {
    expect(respondToMajor(parseHand('J2.KJ7.KQ84.QJ43'), 'S').call).toBe('2C');
  });
  it('a long minor with game values plays in 3NT', () => {
    expect(R('96.JT94.AKQ983.K', '1C', 'P', '1D', 'P', '2C', 'P')).toBe('3NT');
  });
});

describe('forcing bids are not passed', () => {
  it('a strong 2C auction keeps going to game', () => {
    expect(R('J54.J2.83.QT9432', '2C', 'P', '2D', 'P', '3D', 'P')).not.toBe('P');
    expect(R('964.853.J72.9843', '2C', 'P', '2D', 'P', '2S', 'P')).not.toBe('P');
  });
  it("responder's new suit forces opener to bid again", () => {
    expect(R('J82.AK8.7.AQ8653', '1C', 'P', '1D', 'P', '2C', 'P', '2H', 'P')).not.toBe('P');
  });
  it("opener's reverse forces responder", () => {
    expect(R('Q8752.63.732.K87', '1D', 'P', '1S', 'P', '2H', 'P')).not.toBe('P');
  });
});

describe('Stayman and transfers over 2NT', () => {
  it('responder looks for a major fit', () => {
    expect(R('KT75.63.732.QJ87', '2NT', 'P')).toBe('3C');
    expect(R('Q8752.63.732.J87', '2NT', 'P')).toBe('3H');
    expect(R('K75.63.7532.QJ87', '2NT', 'P')).toBe('3NT');
    expect(R('975.63.7532.J872', '2NT', 'P')).toBe('P');
  });
  it('opener answers', () => {
    expect(R('AQ4.KJ92.AK5.KJ3', '2NT', 'P', '3C', 'P')).toBe('3H');
    expect(R('AQ4.KJ9.AK52.KJ3', '2NT', 'P', '3C', 'P')).toBe('3D');
    expect(R('AQ4.KJ92.AK5.KJ3', '2NT', 'P', '3H', 'P')).toBe('3S');
  });
  it('the auction finishes in the right game', () => {
    expect(R('KT75.63.732.QJ87', '2NT', 'P', '3C', 'P', '3H', 'P')).toBe('3NT');
    expect(R('AQ43.KJ92.AK5.K3', '2NT', 'P', '3C', 'P', '3H', 'P', '3NT', 'P')).toBe('4S');
    expect(R('KT75.63.732.QJ87', '2NT', 'P', '3C', 'P', '3S', 'P')).toBe('4S');
    expect(R('Q8752.63.732.J87', '2NT', 'P', '3H', 'P', '3S', 'P')).toBe('P'); // too weak for game
    expect(R('Q8752.K3.732.J87', '2NT', 'P', '3H', 'P', '3S', 'P')).toBe('3NT'); // five spades: opener chooses
    expect(R('AJ4.KJ92.AK5.KJ3', '2NT', 'P', '3H', 'P', '3S', 'P', '3NT', 'P')).toBe('4S');
  });
  it('the same after 2C - 2D - 2NT', () => {
    expect(R('KT75.63.732.Q987', '2C', 'P', '2D', 'P', '2NT', 'P')).toBe('3C');
  });
});

describe('Jacoby 2NT is answered properly', () => {
  const after = ['1S', 'P', '2NT', 'P'];
  it('a minimum jumps to game, extras go slowly, and shortness is shown first', () => {
    expect(R('AKJ52.Q93.K52.83', ...after)).toBe('4S');
    expect(R('AKJ52.KQ3.K52.83', ...after)).toBe('3NT');
    expect(R('AKJ52.KQ3.KQ2.83', ...after)).toBe('3S');
    expect(R('AKJ52.Q932.K52.8', ...after)).toBe('3C');
  });
  it('spades stay trumps after shortness is shown', () => {
    expect(R('Q873.A4.AQ5.KJ32', '1S', 'P', '2NT', 'P', '3C', 'P', '4NT', 'P', '5H', 'P')).toMatch(/^[56]S$/);
  });
});

describe('no wild leaps, no strange passes', () => {
  it("a passed hand's jump in competition is not a strong jump shift", () => {
    expect(R('KQ.QT85.J4.AKJ98', 'P', 'P', '1C', '1D', '2S', 'P')).not.toMatch(/^[4567]/);
  });
  it('an eight-card suit opens', () => {
    expect(openingBid(parseHand('-.AKJ96432.985.T5')).call).toBe('4H');
  });
  it('a minimum opener shows four spades rather than rebid 1NT with a void in partner\'s suit', () => {
    expect(R('K963.-.KQJ72.KJT5', '1D', 'P', '1H', 'P')).toBe('1S');
    expect(R('K963.82.KQJ7.KJ5', '1D', 'P', '1H', 'P')).toBe('1S');
  });
  it('gives preference to partner\'s first suit', () => {
    expect(R('KJ954.QJ64.T72.T', '1D', 'P', '1S', 'P', '2C', 'P')).toBe('2D');
  });
  it('a forced answer to a takeout double of a high preempt is not treated as strength', () => {
    expect(R('A.KJ93.AKQ4.KQJ5', '4S', 'X', 'P', '5D', 'P')).toBe('P');
  });
});

describe('competitive bidding', () => {
  it('negative double: four hearts and too little to bid them at the two level', () => {
    expect(R('72.KJ54.Q93.T642', '1D', '1S')).toBe('X');
    expect(R('A93.Q762.AK54.82', '1D', '1S', 'X', 'P')).toBe('2H');
    expect(R('AQ3.Q76.AK54.T82', '1D', '1S', 'X', 'P')).toBe('1NT');
  });
  it('Michaels and the Unusual 2NT show two-suiters, and partner picks a suit', () => {
    expect(R('KJ954.AQ852.7.82', '1D')).toBe('2D');
    expect(R('7.82.KJ954.AQ852', '1S')).toBe('2NT');
    expect(R('Q72.K4.J8532.T64', '1D', '2D', 'P')).toBe('2S');
    expect(R('Q72.K4.T64.J8532', '1S', '2NT', 'P')).toBe('3C');
  });
  it('comes in after they open and respond', () => {
    expect(R('AQJ95.72.K83.T64', '1D', 'P', '1H')).toBe('1S');
    expect(R('AQ95.72.83.AQ964', '1D', 'P', '1H')).toBe('X');
  });
  it('doubles an overbid and partner leaves it in', () => {
    expect(R('983.QJT9.A52.K64', '1S', '2H', '2S', '4H', 'P', 'P')).toBe('X');
    expect(R('AQ752.3.KJ4.Q852', '1S', '2H', '2S', '4H', 'P', 'P', 'X', 'P')).toBe('P');
  });
});

describe('what a call means, in plain words', () => {
  const M = (i: number, ...calls: string[]) => meaningOf(A('N', ...calls), i);
  it('names conventions and gives the points and lengths shown', () => {
    expect(M(0, '1NT')).toBe('15 to 17 points, balanced.');
    expect(M(2, '1NT', 'P', '2D')).toMatch(/^Transfer: shows hearts/);
    expect(M(4, '1NT', 'P', '2D', 'P', '2H')).toBe('Completes the transfer, as asked.');
    expect(M(2, '2NT', 'P', '3C')).toMatch(/^Stayman/);
    expect(M(0, '2C')).toMatch(/says nothing about clubs/);
    expect(M(2, '1D', '1S', 'X')).toMatch(/^Negative double.*4 or more hearts/);
    expect(M(1, '1D', '2D')).toMatch(/^Michaels.*5 or more spades, 5 or more hearts/);
    expect(M(4, '1S', 'P', '2NT', 'P', '3C')).toBe('Shows a singleton or void in clubs.');
    expect(M(8, '1S', 'P', '2NT', 'P', '3C', 'P', '4NT', 'P', '5H')).toBe('Two aces.');
  });
  it('has something to say about every call the robots make', () => {
    const rng = makeRng(3);
    for (let k = 0; k < 150; k++) {
      const a = robotsBid(A((['N', 'E', 'S', 'W'] as const)[k % 4]), dealHands(rng), []);
      a.calls.forEach((_, i) => expect(meaningOf(a, i).length).toBeGreaterThan(3));
    }
  });
});
