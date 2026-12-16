/**
 * The robot declarer: counts its sure tricks against the contract, sets up a long suit in notrump
 * before cashing, holds up a lone stopper, and ruffs into a void before drawing trumps.
 */
import { describe, it, expect } from 'vitest';
import { parseHand, type Deal } from '../cards';
import { newPlay, playCard, botCard, type PlayState } from '../play';

const deal = (n: string, e: string, s: string, w: string): Deal => ({ N: parseHand(n), E: parseHand(e), S: parseHand(s), W: parseHand(w) });
/** declarer (South) on lead, as after winning a trick */
const southToLead = (st: PlayState): PlayState => ({ ...st, leader: 'S', turn: 'S' });

describe('notrump: set up a suit before cashing', () => {
  // four sure tricks, and the clubs (missing only the ace) give the rest
  const d = deal('543.654.54.K8762', 'QJT9.KQJT.KQJ.A5', 'AK2.A32.A32.QJT9', '876.987.T9876.43');

  it('short of tricks, declarer goes after the clubs', () => {
    const st = southToLead(newPlay(d, 'NT', 'S', { level: 3 }));
    expect(botCard(st).suit).toBe('C');
  });

  it('with enough sure tricks for the contract, declarer just cashes them', () => {
    const st = { ...southToLead(newPlay(d, 'NT', 'S', { level: 3 })), declarerTricks: 5 };
    const c = botCard(st);
    expect(c.suit).not.toBe('C');
    expect(c.rank).toBe(14);
  });

  it('with no contract level known, the old cash-out play stays', () => {
    const st = southToLead(newPlay(d, 'NT', 'S'));
    expect(botCard(st).rank).toBe(14);
  });
});

describe('notrump hold-up', () => {
  // A32 opposite 54 in spades: five cards, so the Rule of 7 says duck twice
  const d = deal('54.654.543.K8762', '876.JT98.QJT9.43', 'A32.AK2.AK2.QJT9', 'KQJT9.Q73.876.A5');
  const afterLead = () => {
    let st = newPlay(d, 'NT', 'S', { level: 3 });
    st = playCard(st, { suit: 'S', rank: 13 }); // West leads the king
    st = playCard(st, botCard(st)); // North
    st = playCard(st, botCard(st)); // East
    return st;
  };

  it('declarer ducks the first round with a lone ace', () => {
    expect(botCard(afterLead()).rank).not.toBe(14);
  });

  it('but takes it when the contract is already safe', () => {
    expect(botCard({ ...afterLead(), declarerTricks: 4 }).rank).toBe(14);
  });
});

describe('suit contract: ruff before drawing trumps', () => {
  // dummy is void in diamonds with three trumps; declarer has four diamond losers
  const d = deal('J54.KQ543..76543', 'T98.JT9.AKQJ.KQJ', 'AKQ32.A2.8765.A2', '76.876.T9432.T98');

  it('declarer leads a diamond for dummy to ruff, not a trump', () => {
    const c = botCard(southToLead(newPlay(d, 'S', 'S', { level: 4 })));
    expect(c.suit).toBe('D');
    expect(c.rank).toBe(5);
  });
});
