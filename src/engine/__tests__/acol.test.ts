import { parseHand, makeRng, dealHands, hcp } from '../cards';
import { legalCalls, auctionOver, contractOf, robotCall, robotsBid, toCall, type Auction } from '../auction';
import { openingBid, respondTo1NT, respondToMajor, acolNotrumpRebid, type BiddingSystem } from '../bidding';
import { hintFor } from '../review';

const A = (dealer: Auction['dealer'], ...calls: string[]): Auction => ({ dealer, calls });
const open = (h: string, system: BiddingSystem = 'acol') => openingBid(parseHand(h), system).call;

describe('Acol openings', () => {
  it('1NT is 12-14 balanced; 15-19 balanced opens a suit', () => {
    expect(open('AK4.KJ4.Q32.8732')).toBe('1NT'); // 13
    expect(open('AK4.KJ4.Q32.8732', 'standard')).toBe('1C');
    expect(open('AK4.KJ4.Q32.Q832')).toBe('1C'); // 15: one four-card suit
    expect(open('AK4.KJ4.Q32.Q832', 'standard')).toBe('1NT');
    expect(openingBid(parseHand('AK4.KJ4.Q32.8732'), 'acol').reason).toBe('13 high-card points and balanced: 1NT (12-14) describes it in one bid.');
  });
  it('four-card majors may be opened, with Acol suit choice', () => {
    expect(open('KQ74.A93.K82.A93')).toBe('1S'); // 4-3-3-3, 16
    expect(open('KQ74.A93.K82.A93', 'standard')).toBe('1NT');
    expect(open('AQ72.KJ64.K4.A2')).toBe('1H'); // 4-4 majors
    expect(open('AQ72.KJ64.KQ32.2')).toBe('1H'); // 4-4-4-1
    expect(open('AKJ4.32.K8.AQ32')).toBe('1C'); // clubs and spades
    expect(open('K2.AQ74.KJ82.A3')).toBe('1H'); // hearts and diamonds: the higher
    expect(open('KQ2.AQ74.KJ82.32')).toBe('1H'); // unbalanced or not, the higher of two four-card suits
    expect(open('K2.A74.KJ82.AJ32')).toBe('1C'); // 4-4 minors
    expect(open('AQ2.KJ974.AQ32.2')).toBe('1H'); // 5-4: the five-card suit
  });
  it('weak twos in spades, hearts and diamonds; 2C strong (23+); 2NT 20-22', () => {
    expect(open('KQJ432.84.932.83')).toBe('2S');
    expect(open('84.KQJ432.932.83')).toBe('2H');
    expect(open('84.932.KQJ432.83')).toBe('2D');
    expect(open('AKQ4.AKJ4.AQ2.K3')).toBe('2C');
    expect(open('AK4.KQ4.AQ2.KJ83')).toBe('2NT'); // 22
    expect(open('AK4.KQ4.AQ2.KJ83', 'standard')).toBe('2C');
  });
});

describe('Acol rebids and responses', () => {
  it("opener's notrump rebid after a one-level response: 1NT 15-17, 2NT 18, 3NT 19", () => {
    const R = (h: string) => robotCall(parseHand(h), A('N', '1C', 'P', '1H', 'P'), 'acol');
    expect(R('K3.AQ4.KJ82.QJ32')).toBe('1NT'); // 16
    expect(R('K3.AQ4.KJ82.AJ32')).toBe('2NT'); // 18
    expect(R('K3.AQ4.KQ82.AJ32')).toBe('3NT'); // 19
    // four-card support for partner's major: not a notrump rebid
    expect(acolNotrumpRebid(parseHand('K3.AQ43.KJ8.QJ32'), 'H')).toBeNull();
    // an unbalanced minimum bids a suit, not 1NT (which would show 15-17) and not a reverse
    expect(robotCall(parseHand('83.T.AKT83.K7653'), A('N', '1D', 'P', '1S', 'P'), 'acol')).toBe('2C');
    expect(robotCall(parseHand('9.K94.9842.AKJ87'), A('N', '1C', 'P', '1S', 'P'), 'acol')).toBe('2C');
    const h = hintFor(parseHand('K3.AQ4.KJ82.QJ32'), A('S', '1C', 'P', '1H', 'P'), 'acol');
    expect(h.call).toBe('1NT');
    expect(h.why).toContain('15-17');
  });
  it('responses to a 12-14 1NT', () => {
    const r = (h: string) => respondTo1NT(parseHand(h), 'acol').call;
    expect(r('K43.84.Q932.K732')).toBe('P'); // 8: no game opposite 12-14
    expect(r('K43.A4.Q932.K732')).toBe('2NT'); // 12: invite
    expect(r('K43.A4.Q932.KQ32')).toBe('3NT'); // 14
    expect(r('KJ43.84.Q932.K32')).toBe('P'); // 9 with a major: too weak for Stayman
    expect(r('KJ43.A4.Q932.K32')).toBe('2C'); // Stayman
    expect(r('KJ432.84.932.832')).toBe('2H'); // transfer at any strength
    expect(r('743.84.QJ9732.Q93')).toBe('2S'); // puppet to 3C
    // the robots: opener completes the transfer
    expect(robotCall(parseHand('AK3.KJ2.QJ42.973'), A('N', '1NT', 'P', '2H', 'P'), 'acol')).toBe('2S');
  });
  it('responses to a major: raises 6-9 and 10-12, 1NT 6-9, 2NT 10-12, new suit at two 9+', () => {
    const r = (h: string, m: 'H' | 'S' = 'S') => respondToMajor(parseHand(h), m, 'acol').call;
    expect(r('K432.84.Q932.J73')).toBe('2S');
    expect(r('K432.A4.Q932.J73')).toBe('3S');
    expect(r('K4.84.Q9532.J732')).toBe('1NT');
    expect(r('K4.Q84.KJ32.Q732')).toBe('2NT'); // 11 balanced
    expect(r('K4.84.AQ9532.J73')).toBe('2D'); // 10, unbalanced
    expect(r('KJ43.84.Q932.J73', 'H')).toBe('1S');
  });
});

describe('random deals, both systems', () => {
  for (const system of ['standard', 'acol'] as BiddingSystem[]) {
    it(`${system}: auctions finish, calls are legal, no wild slams`, () => {
      const rng = makeRng(2026);
      for (let t = 0; t < 300; t++) {
        const d = dealHands(rng);
        const dealer = (['N', 'E', 'S', 'W'] as const)[t % 4];
        const a = robotsBid(A(dealer), d, [], system);
        expect(auctionOver(a)).toBe(true);
        a.calls.forEach((call, i) => expect(legalCalls({ dealer, calls: a.calls.slice(0, i) })).toContain(call));
        const c = contractOf(a);
        if (c) {
          const side = c.declarer === 'N' || c.declarer === 'S' ? hcp(d.N) + hcp(d.S) : hcp(d.E) + hcp(d.W);
          if (c.level >= 6) expect(side).toBeGreaterThanOrEqual(24); // distributional slams can be light
          if (side <= 16) expect(c.level).toBeLessThanOrEqual(3);
        }
        // the coach's words: full words, no em dashes
        for (let i = 0; i < a.calls.length; i++) {
          const before = { dealer, calls: a.calls.slice(0, i) };
          if (toCall(before) !== 'S') continue;
          const why = hintFor(d.S, before, system).why;
          expect(why).not.toMatch(/HCP|—/);
        }
      }
    });
  }
});
