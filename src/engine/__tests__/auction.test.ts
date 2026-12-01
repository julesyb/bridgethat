import { parseHand, makeRng, dealHands, hcp } from '../cards';
import { legalCalls, auctionOver, contractOf, robotCall, robotsBid, toCall, type Auction } from '../auction';

const A = (dealer: Auction['dealer'], ...calls: string[]): Auction => ({ dealer, calls });

describe('auction rules (docs/BRIDGE_RULES.md section 4)', () => {
  it('dealer calls first, then clockwise', () => {
    expect(toCall(A('E'))).toBe('E');
    expect(toCall(A('E', 'P'))).toBe('S');
    expect(toCall(A('W', 'P'))).toBe('N');
  });
  it('bids must be sufficient', () => {
    const l = legalCalls(A('N', '2H'));
    expect(l).toContain('2S');
    expect(l).toContain('2NT');
    expect(l).not.toContain('2D');
    expect(l).not.toContain('2H');
  });
  it('double only of an opponent bid, not already doubled; redouble only of their double', () => {
    expect(legalCalls(A('N', '1H'))).toContain('X'); // East doubles North
    expect(legalCalls(A('N', '1H', 'P'))).not.toContain('X'); // South can't double partner
    expect(legalCalls(A('N', '1H', 'P', 'P'))).toContain('X'); // West, passes in between are fine
    expect(legalCalls(A('N', '1H', 'X'))).toContain('XX');
    expect(legalCalls(A('N', '1H', 'X'))).not.toContain('X');
    expect(legalCalls(A('N', '1H', 'X', 'XX'))).not.toContain('XX');
  });
  it('ends after four passes or three passes after a bid', () => {
    expect(auctionOver(A('N', 'P', 'P', 'P'))).toBe(false);
    expect(auctionOver(A('N', 'P', 'P', 'P', 'P'))).toBe(true);
    expect(contractOf(A('N', 'P', 'P', 'P', 'P'))).toBeNull();
    expect(auctionOver(A('N', '1H', 'P', 'P'))).toBe(false);
    expect(auctionOver(A('N', '1H', 'P', 'P', 'P'))).toBe(true);
    expect(auctionOver(A('N', '1H', 'X', 'P', 'P', 'P'))).toBe(true);
  });
  it('declarer is the first of the side to name the strain', () => {
    // North 1H, South 4H: North declares
    expect(contractOf(A('N', '1H', 'P', '4H', 'P', 'P', 'P'))).toEqual({ level: 4, strain: 'H', doubled: 0, declarer: 'N' });
    expect(contractOf(A('N', '1H', 'P', '2C', 'P', '3NT', 'X', 'P', 'P', 'P'))).toEqual({ level: 3, strain: 'NT', doubled: 1, declarer: 'N' });
    // a new bid cancels the double
    expect(contractOf(A('N', '1H', 'X', '2H', 'P', 'P', 'P'))!.doubled).toBe(0);
  });
});

describe('robot bidding', () => {
  const hands = (n: string, e: string, s: string, w: string) => ({ N: parseHand(n), E: parseHand(e), S: parseHand(s), W: parseHand(w) });
  it('opens, transfers and completes', () => {
    const h = hands('AK3.KJ2.QJ42.K73', '852.A43.K865.Q92', 'QJ974.Q865.73.84', 'T6.T97.AT9.AJT65');
    const a = robotsBid(A('N'), h, []);
    expect(a.calls.slice(0, 4)).toEqual(['1NT', 'P', '2H', 'P']); // transfer to spades
    expect(a.calls[4]).toBe('2S');
    expect(contractOf(a)!.strain).toBe('S');
    expect(contractOf(a)!.declarer).toBe('N');
  });
  it('finds a major-suit game', () => {
    const h = hands('AQJ85.K4.A62.Q73', '93.QJ73.KJ85.K64', 'K742.A86.Q93.J82', 'T6.T952.T74.AT95');
    const c = contractOf(robotsBid(A('N'), h, []))!;
    expect(c.strain).toBe('S');
    expect(c.level).toBeGreaterThanOrEqual(3);
  });
  it('always reaches a legal end, never runs away', () => {
    const rng = makeRng(42);
    let games = 0;
    for (let t = 0; t < 400; t++) {
      const d = dealHands(rng);
      const dealer = (['N', 'E', 'S', 'W'] as const)[t % 4];
      const a = robotsBid(A(dealer), d, []);
      expect(auctionOver(a)).toBe(true);
      a.calls.forEach((call, i) => expect(legalCalls({ dealer, calls: a.calls.slice(0, i) })).toContain(call));
      const c = contractOf(a);
      if (c) {
        expect(c.level).toBeLessThanOrEqual(7);
        const side = c.declarer === 'N' || c.declarer === 'S' ? hcp(d.N) + hcp(d.S) : hcp(d.E) + hcp(d.W);
        if (c.level >= 6) expect(side).toBeGreaterThanOrEqual(28);
        if (side <= 16) expect(c.level).toBeLessThanOrEqual(3);
        if ((c.level >= 3 && c.strain === 'NT') || (c.level >= 4 && (c.strain === 'H' || c.strain === 'S'))) games++;
      }
    }
    expect(games).toBeGreaterThan(60);
  });
  it('robot call is always legal', () => {
    const rng = makeRng(7);
    for (let t = 0; t < 200; t++) {
      const d = dealHands(rng);
      const a = robotsBid(A('S'), d, []);
      expect(legalCalls({ dealer: 'S', calls: a.calls.slice(0, -1) })).toContain(a.calls[a.calls.length - 1]);
    }
    expect(robotCall(parseHand('AKQJ2.AK2.AK2.A2'), A('N'))).toBe('2C');
  });
});
