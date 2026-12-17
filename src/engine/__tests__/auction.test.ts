import { parseHand, makeRng, dealHands, hcp } from '../cards';
import { legalCalls, auctionOver, contractOf, robotCall, robotsBid, toCall, type Auction } from '../auction';
import { respondTo1NT, respondToMajor } from '../bidding';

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
        // (an eight-card suit preempts at the four level whatever the points)
        const eight = [d[c.declarer], d[c.declarer === 'N' ? 'S' : c.declarer === 'S' ? 'N' : c.declarer === 'E' ? 'W' : 'E']].some((h) => c.strain !== 'NT' && h.filter((x) => x.suit === c.strain).length >= 8);
        // (nor does a ten-card fit after a weak two: the preemptive raise to game, by the Law of Total Tricks)
        const partner = c.declarer === 'N' ? 'S' : c.declarer === 'S' ? 'N' : c.declarer === 'E' ? 'W' : 'E';
        const ten = c.strain !== 'NT' && [d[c.declarer], d[partner]].reduce((n, h) => n + h.filter((x) => x.suit === c.strain).length, 0) >= 10;
        if (side <= 16 && !eight && !ten) expect(c.level).toBeLessThanOrEqual(3);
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

describe('robot bidding: competition, conventions and strength', () => {
  const R = (hand: string, ...calls: string[]) => robotCall(parseHand(hand), A('N', ...calls));

  it('competes over 1NT, weak twos and in the pass-out seat', () => {
    expect(R('KQJT92.4.K73.T82', '1NT')).toBe('2S'); // good six-card suit, some values
    expect(R('AQ43.4.KJ32.A873', '2H')).toBe('X'); // opening values, short in their suit
    expect(R('KQ43.4.K932.Q732', '1H')).toBe('P'); // 10 HCP: too light in direct seat
    expect(R('KQ43.4.K932.Q732', '1H', 'P', 'P')).toBe('X'); // but enough to balance
  });

  it('answers a takeout double at the cheapest level, and the doubler passes a minimum', () => {
    expect(R('8432.T93.J52.T84', '1H', 'X', 'P')).toBe('1S'); // forced, even with nothing
    expect(R('KQ43.4.A932.K732', '1H', 'X', 'P', '1S', 'P')).toBe('P'); // 0-8 opposite 13: no raise
  });

  it('corrects 3NT to four of the major with a known eight-card fit', () => {
    expect(R('K73.AQ4.KJ52.Q73', '1NT', 'P', '2H', 'P', '2S', 'P', '3NT', 'P')).toBe('4S'); // 3 spades opposite 5
    expect(R('K7.AQ43.KJ52.Q73', '1NT', 'P', '2H', 'P', '2S', 'P', '3NT', 'P')).toBe('P'); // only 2
    expect(R('KQ73.AJ42.K5.Q73', '1NT', 'P', '2C', 'P', '2H', 'P', '3NT', 'P')).toBe('4S'); // Stayman: responder has spades
  });

  it('signs off in a long minor over 1NT with the 2S puppet to 3C', () => {
    expect(respondTo1NT(parseHand('743.84.QJ9732.Q93')).call).toBe('2S');
    expect(R('K73.AQ4.KJ52.Q73', '1NT', 'P', '2S', 'P')).toBe('3C');
    expect(R('743.84.QJ9732.Q93', '1NT', 'P', '2S', 'P', '3C', 'P')).toBe('3D');
    expect(R('743.84.Q93.QJ9732', '1NT', 'P', '2S', 'P', '3C', 'P')).toBe('P');
    expect(R('K73.AQ4.KJ52.Q73', '1NT', 'P', '2S', 'P', '3C', 'P', '3D', 'P')).toBe('P');
  });

  it('responds to a major with a forcing new suit on 17+, and a limit raise on 10-12 with three trumps', () => {
    expect(respondToMajor(parseHand('AK.A84.KQ932.K73'), 'S').call).toBe('2D');
    expect(respondToMajor(parseHand('AKJ2.84.KQ93.KQ3'), 'H').call).toBe('2S'); // jump shift
    expect(respondToMajor(parseHand('K43.A4.Q932.K732'), 'S').call).toBe('3S');
  });

  it('accepts invitations with the top of the range, and reads strong rebids', () => {
    expect(R('K43.Q84.K932.J73', '1S', 'P', '2S', 'P', '3S', 'P')).toBe('4S'); // 9 of 6-10
    expect(R('Q43.Q84.J532.J73', '1S', 'P', '2S', 'P', '3S', 'P')).toBe('P'); // 6 of 6-10
    expect(R('Q432.J84.J32.Q73', '1D', 'P', '1S', 'P', '2NT', 'P')).toBe('3NT'); // 2NT rebid shows 18-19
  });

  it('bids notrump only with their suit stopped', () => {
    expect(R('KJ4.Q84.K932.Q73', '1D', '1S')).toBe('2NT'); // 11 points: an invitation
    expect(R('KJ4.Q84.K932.873', '1D', '1S')).toBe('1NT');
    expect(R('843.KQ4.A932.QJ3', '1D', '1S')).not.toMatch(/NT/);
  });

  it('checks for aces with Blackwood before bidding a slam', () => {
    expect(R('AKQ932.AK2.A32.2', '1S', 'P', '2NT', 'P')).toBe('4NT');
    expect(R('J874.A3.KQ5.A932', '1S', 'P', '2NT', 'P', '4NT', 'P')).toBe('5H'); // two aces
    expect(R('AKQ932.AK2.A32.2', '1S', 'P', '2NT', 'P', '4NT', 'P', '5D', 'P')).toBe('6S'); // all four between us
    expect(R('KQJ932.KQ2.A32.2', '1S', 'P', '2NT', 'P', '4NT', 'P', '5D', 'P')).toBe('5S'); // two missing: sign off
    expect(R('J874.A3.KQ5.A932', '1S', 'P', '2NT', 'P', '4NT', 'P', '5H', 'P', '5S', 'P')).toBe('P'); // asker's decision stands
    expect(R('KQ.AQ4.KJ52.Q732', '1NT', 'P', '4NT', 'P')).not.toMatch(/^5[CDHS]$/); // 4NT over 1NT is quantitative
  });
});

describe("robot bidding: opener's rebid shows extra values", () => {
  const R = (hand: string, ...calls: string[]) => robotCall(parseHand(hand), A('N', ...calls));
  const after1D1S = ['1D', 'P', '1S', 'P'];

  it('jumps in a six-card suit with 16-18', () => {
    expect(R('A4.K3.AKJ953.Q72', ...after1D1S)).toBe('3D'); // 17
    expect(R('A4.K3.KJ9653.Q72', ...after1D1S)).toBe('2D'); // 13: a simple rebid
  });

  it('jumps to 2NT with 18-19 balanced', () => {
    expect(R('AQ4.KJ3.AQ52.K72', ...after1D1S)).toBe('2NT'); // 19
  });

  it('reverses with 17 or more, and not with less', () => {
    expect(R('84.AQ73.AKJ95.K2', ...after1D1S)).toBe('2H'); // 17
    expect(R('84.AQ73.AKJ95.Q2', ...after1D1S)).toBe('2D'); // 16: rebid the diamonds
  });

  it('jump shifts with 19 or more and a second suit', () => {
    expect(R('A4.AQ73.AKJ95.K2', ...after1D1S)).toBe('3H');
  });

  it('never rebids 1NT with an unbalanced 16-17', () => {
    const rng = makeRng(11);
    let checked = 0;
    for (let t = 0; t < 4000 && checked < 40; t++) {
      const d = dealHands(rng);
      const h = d.N;
      const p = hcp(h);
      if (p < 16 || p > 17 || robotCall(h, A('N')) !== '1D') continue;
      const spades = h.filter((c) => c.suit === 'S').length;
      if (spades >= 4) continue;
      checked++;
      expect(robotCall(h, A('N', ...after1D1S))).not.toBe('1NT');
    }
    expect(checked).toBeGreaterThan(10);
  });

  it("responder accepts opener's invitation with enough and passes without", () => {
    expect(R('KJ84.Q73.Q4.J832', '1D', 'P', '1S', 'P', '3D', 'P')).toMatch(/^(3NT|4S|5D)$/); // 9 opposite 16-18
    expect(R('98742.Q73.Q4.J83', '1D', 'P', '1S', 'P', '3D', 'P')).toBe('P'); // 5
    expect(R('T6.AQT73.J3.QJT8', '1S', 'P', '1NT', 'P', '3S', 'P')).toMatch(/^(3NT|4S)$/); // 10 opposite 16-18
  });

  it('plays 3NT rather than a part score in a minor with game values', () => {
    // 2/1 then a raise: 14 opposite an opening bid with no shortness
    expect(R('96.AK9.AK7632.T2', '1S', 'P', '2D', 'P', '3D', 'P')).toBe('3NT');
  });

  it('stops below game less often when the partnership holds 26 or more', () => {
    const rng = makeRng(2026);
    let rich = 0;
    let short = 0;
    for (let t = 0; t < 3000; t++) {
      const d = dealHands(rng);
      const a = robotsBid(A((['N', 'E', 'S', 'W'] as const)[t % 4]), d, []);
      const c = contractOf(a);
      for (const side of [['N', 'S'], ['E', 'W']] as const) {
        if (hcp(d[side[0]]) + hcp(d[side[1]]) < 26) continue;
        rich++;
        const game = !!c && side.includes(c.declarer as never) && c.level >= { NT: 3, S: 4, H: 4, D: 5, C: 5 }[c.strain];
        if (!game) short++;
      }
    }
    expect(short / rich).toBeLessThan(0.095); // about 10% before opener's rebids showed their strength
  });
});
