/**
 * Strategy gaps from the bidding audit (docs/BIDDING_AUDIT.md, section 4.3), one block each.
 */
import { describe, it, expect } from 'vitest';
import { parseHand, losersBySuit, type Seat } from '../cards';
import { robotCall, meaningOf, suitsShown, type Auction } from '../auction';
import { directAction } from '../bidding';
import { newPlay, botCard } from '../play';

const A = (dealer: Seat, ...calls: string[]): Auction => ({ dealer, calls });
const R = (hand: string, dealer: Seat, ...calls: string[]) => robotCall(parseHand(hand), A(dealer, ...calls));

describe('takeout doubles', () => {
  it('13 with a doubleton in their suit and support for the rest doubles', () => {
    expect(directAction(parseHand('AQ84.KJ63.72.K94'), 'D').call).toBe('X');
  });
  it('a minimum 12 with a doubleton does not', () => {
    expect(directAction(parseHand('AQ84.KJ63.72.Q94'), 'D').call).not.toBe('X');
  });
  it('a singleton still doubles with 12', () => {
    expect(directAction(parseHand('AQ84.KJ63.7.Q942'), 'D').call).toBe('X');
  });
});

describe('overcalls use the Suit Quality Test (length plus honours)', () => {
  it('KJ8754 overcalls at the one level', () => {
    expect(R('KJ8754.83.A62.J5', 'E', '1H')).toBe('1S');
  });
  it('AJ852 overcalls at the one level', () => {
    expect(R('K74.AJ852.Q63.92', 'E', '1C')).toBe('1H');
  });
  it('a suit with no honours does not', () => {
    expect(R('A74.98652.K63.92', 'E', '1C')).toBe('P');
  });
  it('the two level needs a better suit than the one level', () => {
    expect(R('A74.82.Q63.KJ852', 'E', '1S')).toBe('P');
    expect(R('A74.82.Q63.KQJ85', 'E', '1S')).toBe('2C');
  });
});

describe("raising partner's weak two", () => {
  it('three trumps and a weak hand raise to the three level', () => {
    expect(R('Q83.J742.9862.73', 'N', '2S', 'P')).toBe('3S');
  });
  it('four trumps and a weak hand raise to game', () => {
    expect(R('Q832.J742.986.73', 'N', '2S', 'P')).toBe('4S');
  });
  it('the raise is preemptive, so opener passes it', () => {
    expect(meaningOf(A('N', '2S', 'P', '3S'), 2)).toContain('Up to 13');
    expect(R('KQJ864.73.Q52.84', 'N', '2S', 'P', '3S', 'P')).toBe('P');
  });
  it('a doubleton does not raise', () => {
    expect(R('Q8.J7432.9862.73', 'N', '2S', 'P')).toBe('P');
  });
});

describe("advancing partner's overcall", () => {
  it('support and 10 or more cuebid their suit', () => {
    expect(R('K83.742.AQ62.Q73', 'W', '1H', '1S', 'P')).toBe('2H');
  });
  it('the cuebid shows a raise, and partner must answer it', () => {
    expect(meaningOf(A('W', '1H', '1S', 'P', '2H'), 3)).toContain('10 or more');
    expect(meaningOf(A('W', '1H', '1S', 'P', '2H'), 3)).toContain('3 or more spades');
    expect(R('AQJ84.83.K54.962', 'W', '1H', '1S', 'P', '2H', 'P')).toBe('2S');
    expect(R('AKJ84.83.KQ4.962', 'W', '1H', '1S', 'P', '2H', 'P')).toBe('3S'); // 13: invite
    expect(R('AKJ84.A3.KQ4.962', 'W', '1H', '1S', 'P', '2H', 'P')).toBe('4S');
  });
  it('a weaker raise stays a simple raise', () => {
    expect(R('K83.742.J862.Q73', 'W', '1H', '1S', 'P')).toBe('2S');
  });
});

describe('opening leads read the auction', () => {
  const deal = {
    N: parseHand('AK4.KQ3.A862.Q73'),
    E: parseHand('Q3.AJ852.K74.962'),
    S: parseHand('J962.T76.QJ53.KJ'),
    W: parseHand('T875.94.T9.AT854'),
  };
  it("against notrump, partner's suit instead of the longest", () => {
    // East overcalled hearts; North declares 3NT; East's partner West leads
    const a = A('N', '1D', '1H', '1NT', 'P', '3NT', 'P', 'P', 'P');
    const shown = suitsShown(a);
    expect(shown.E).toContain('H');
    const st = newPlay(deal, 'NT', 'S', { shown });
    expect(st.turn).toBe('W');
    expect(botCard(st).suit).toBe('H');
    // without the auction, the longest suit
    expect(botCard(newPlay(deal, 'NT', 'S')).suit).toBe('C');
  });
  it("against a suit, partner's suit beats a passive lead", () => {
    const st = newPlay(deal, 'D', 'S', { shown: { E: ['H'], N: ['D'], S: ['D'] } });
    expect(botCard(st).suit).toBe('H');
  });
});

describe('the plan counts losers in the long-trump hand, less ruffs', () => {
  it('three small opposite a singleton, with trumps in the short hand, is one loser', () => {
    const decl = parseHand('AKQ84.432.A2.K32');
    const dummy = parseHand('J9632.5.K843.A54');
    expect(losersBySuit(decl, dummy, 'S').H).toBe(1);
    // without a trump suit, the old count: all three
    expect(losersBySuit(decl, dummy).H).toBe(3);
  });
  it('the long-trump hand is found whichever seat it is in', () => {
    const dummy = parseHand('J96.5432.K843.A5');
    const decl = parseHand('AKQ84.A2.A2.K432');
    // the long-trump hand is passed second here; its clubs K432 opposite A5: two rounds before the short hand ruffs, both covered
    expect(losersBySuit(dummy, decl, 'S').C).toBe(0);
  });
});
