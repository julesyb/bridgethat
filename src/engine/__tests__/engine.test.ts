import { parseHand, hcp, isBalanced, makeRng, dealHands, parseCard, normCall } from '../cards';
import { openingBid, respondTo1NT, respondToMajor, directAction, chooseContract } from '../bidding';
import { duplicateScore, toImps } from '../scoring';
import { leadCardFromHolding } from '../leads';
import { newPlay, playCard, botCard, isOver, legalCards } from '../play';
import { generate } from '../drills';
import { DRILL_IDS } from '../../content/types';

describe('cards', () => {
  it('parses and counts', () => {
    const h = parseHand('AKQ32.K4.JT2.832');
    expect(h).toHaveLength(13);
    expect(hcp(h)).toBe(4 + 3 + 2 + 3 + 1);
    expect(isBalanced(h)).toBe(true);
    expect(isBalanced(parseHand('AKQ32.K.JT92.832'))).toBe(false);
    expect(parseHand('AKQ32.-.JT92.8432')).toHaveLength(13);
    expect(normCall('1n')).toBe('1NT');
  });
});

describe('bidding', () => {
  it('opens correctly', () => {
    expect(openingBid(parseHand('AK432.K4.Q32.832')).call).toBe('1S');
    expect(openingBid(parseHand('AK4.KJ4.Q32.Q832')).call).toBe('1NT');
    expect(openingBid(parseHand('AK4.KJ4.AQ2.KJ83')).call).toBe('2NT');
    expect(openingBid(parseHand('AKQ4.AKJ4.AQ2.K3')).call).toBe('2C');
    expect(openingBid(parseHand('K32.KQ4.Q432.J32')).call).toBe('P');
    expect(openingBid(parseHand('A432.K4.QJ32.K32')).call).toBe('1D');
    expect(openingBid(parseHand('A43.K42.QJ3.K732')).call).toBe('1C');
    expect(openingBid(parseHand('AK43.K42.QJ32.83')).call).toBe('1D');
    expect(openingBid(parseHand('KQJ432.84.932.83')).call).toBe('2S');
    expect(openingBid(parseHand('AKQ5432.84.93.83')).call).toBe('3S');
    expect(openingBid(parseHand('AQ432.AJ432.K4.3')).call).toBe('1S');
    expect(openingBid(parseHand('KJ432.AQ987.32.4')).call).toBe('1S'); // 10 HCP, 5-5: Rule of 20
    expect(openingBid(parseHand('AQ72.T642.KT4.A2')).call).toBe('1D'); // 4-4 majors, 3 diamonds 2 clubs
  });
  it('responds to 1NT', () => {
    expect(respondTo1NT(parseHand('KJ432.84.932.832')).call).toBe('2H');
    expect(respondTo1NT(parseHand('84.KJ432.932.832')).call).toBe('2D');
    expect(respondTo1NT(parseHand('KJ43.84.Q932.K32')).call).toBe('2C');
    expect(respondTo1NT(parseHand('K43.84.Q932.K732')).call).toBe('2NT');
    expect(respondTo1NT(parseHand('K43.A4.Q932.K732')).call).toBe('3NT');
    expect(respondTo1NT(parseHand('743.84.Q932.K732')).call).toBe('P');
  });
  it('responds to a major', () => {
    expect(respondToMajor(parseHand('K43.84.Q932.J732'), 'S').call).toBe('2S');
    expect(respondToMajor(parseHand('K43.A4.Q932.J732'), 'S').call).toBe('3S');
    expect(respondToMajor(parseHand('K432.A4.Q932.A73'), 'S').call).toBe('2NT');
    expect(respondToMajor(parseHand('KJ43.84.Q932.J73'), 'H').call).toBe('1S');
    expect(respondToMajor(parseHand('843.K4.Q932.J732'), 'S').call).toBe('2S');
    expect(respondToMajor(parseHand('K4.84.Q9532.J732'), 'S').call).toBe('1NT');
    expect(respondToMajor(parseHand('K4.84.AQ9532.K73'), 'S').call).toBe('2D');
  });
  it('acts over an opening', () => {
    expect(directAction(parseHand('KQ43.4.A932.K732'), 'H').call).toBe('X');
    expect(directAction(parseHand('KQJ43.84.A93.732'), 'H').call).toBe('1S');
    expect(directAction(parseHand('AQ3.K84.KJ93.Q72'), 'H').call).toBe('1NT');
    expect(directAction(parseHand('743.84.Q932.K732'), 'H').call).toBe('P');
  });
  it('never stops in three of a minor with game values, and checks key cards for slam', () => {
    const rng = makeRng(21);
    for (let i = 0; i < 500; i++) {
      const d = dealHands(rng);
      const c = chooseContract(d.N, d.S);
      const pts = hcp(d.N) + hcp(d.S);
      if (pts >= 25) expect(c.level >= 3 && !(c.level === 3 && c.strain !== 'NT' && (c.strain === 'C' || c.strain === 'D'))).toBe(true);
      const aces = [...d.N, ...d.S].filter((x) => x.rank === 14).length;
      if (c.level >= 6) expect(aces).toBeGreaterThanOrEqual(3);
    }
  });
  it('chooses contracts', () => {
    const c = chooseContract(parseHand('AK43.K4.Q932.K32'), parseHand('QJ52.A82.K4.A765'));
    expect(c).toMatchObject({ level: 4, strain: 'S' });
  });
});

describe('scoring', () => {
  it('matches the standard table', () => {
    expect(duplicateScore({ level: 4, strain: 'S', doubled: 0 }, 10, false)).toBe(420);
    expect(duplicateScore({ level: 4, strain: 'S', doubled: 0 }, 11, true)).toBe(650);
    expect(duplicateScore({ level: 3, strain: 'NT', doubled: 0 }, 9, false)).toBe(400);
    expect(duplicateScore({ level: 3, strain: 'NT', doubled: 0 }, 10, true)).toBe(630);
    expect(duplicateScore({ level: 2, strain: 'H', doubled: 0 }, 8, false)).toBe(110);
    expect(duplicateScore({ level: 2, strain: 'H', doubled: 1 }, 8, false)).toBe(470);
    expect(duplicateScore({ level: 1, strain: 'NT', doubled: 1 }, 8, true)).toBe(380); // 80 + 300 + 50... vul game 500
    expect(duplicateScore({ level: 6, strain: 'S', doubled: 0 }, 12, false)).toBe(980);
    expect(duplicateScore({ level: 7, strain: 'NT', doubled: 0 }, 13, true)).toBe(2220);
    expect(duplicateScore({ level: 4, strain: 'S', doubled: 0 }, 8, true)).toBe(-200);
    expect(duplicateScore({ level: 4, strain: 'S', doubled: 1 }, 6, false)).toBe(-800);
    expect(duplicateScore({ level: 4, strain: 'S', doubled: 1 }, 7, true)).toBe(-800);
    expect(duplicateScore({ level: 3, strain: 'C', doubled: 2 }, 9, false)).toBe(640);
    expect(toImps(420 - 170)).toBe(6);
  });
});

describe('robots', () => {
  it("don't cover an honor led from dummy's sequence", () => {
    // South declares; North (dummy) leads the ♠Q from QJT9; East holds K32
    const deal = {
      N: parseHand('QJT9.432.432.432'),
      E: parseHand('K32.AKQ5.765.765'),
      S: parseHand('A87.J987.AKQ.AKQ'),
      W: parseHand('654.T6.JT98.JT98'),
    };
    let s = newPlay(deal, 'NT', 'S');
    s = { ...s, turn: 'N', leader: 'N' };
    s = playCard(s, parseCard('SQ'));
    expect(botCard(s)).toEqual(parseCard('S2'));
  });
});

describe('leads', () => {
  const lead = (s: string, nt: boolean) => leadCardFromHolding(s.split(' ').map(parseCard), nt).card;
  it('follows standard leads', () => {
    expect(lead('SK SQ SJ S4', true)).toEqual(parseCard('SK'));
    expect(lead('SK SJ S7 S4 S2', true)).toEqual(parseCard('S4'));
    expect(lead('S8 S6 S3', true)).toEqual(parseCard('S8'));
    expect(lead('S8 S3', false)).toEqual(parseCard('S8'));
    expect(lead('SA SK S3', false)).toEqual(parseCard('SA'));
  });
});

describe('play', () => {
  it('bots finish 200 random deals legally', () => {
    const rng = makeRng(7);
    for (let i = 0; i < 200; i++) {
      const d = dealHands(rng);
      let s = newPlay(d, i % 2 ? 'NT' : 'S', 'S');
      while (!isOver(s)) {
        const c = botCard(s);
        expect(legalCards(s.hands[s.turn], s.trick).some((x) => x.suit === c.suit && x.rank === c.rank)).toBe(true);
        s = playCard(s, c);
      }
      expect(s.declarerTricks + s.defenderTricks).toBe(13);
    }
  });
});

describe('drills', () => {
  it('every drill generates 50 valid questions', () => {
    const rng = makeRng(42);
    for (const id of DRILL_IDS) for (let i = 0; i < 50; i++) expect(() => generate(id, rng)).not.toThrow();
  });
});

import { challengeUrl, parseChallenge } from '../challenge';
describe('challenge links', () => {
  it('round-trips a deal, contract, score and reply', () => {
    const deal = dealHands(makeRng(3));
    const url = challengeUrl({ deal, level: 4, strain: 'S', tricks: 10, name: 'Jules', reply: { tricks: 9, name: 'Mum' } });
    expect(url.length).toBeLessThan(70);
    const c = parseChallenge(url)!;
    expect(c.level).toBe(4);
    expect(c.strain).toBe('S');
    expect(c.tricks).toBe(10);
    expect(c.name).toBe('Jules');
    expect(c.reply).toEqual({ tricks: 9, name: 'Mum' });
    expect(c.deal).toEqual(deal);
  });
  it('rejects junk', () => {
    expect(parseChallenge('https://bridgethat.app/c/nonsense')).toBeNull();
    expect(parseChallenge('')).toBeNull();
  });
});

import { dailySetup } from '../setup';
describe("today's hand", () => {
  it('is the same deal for everyone on a day, and different the next day', () => {
    expect(dailySetup('2026-12-01')).toEqual(dailySetup('2026-12-01'));
    expect(dailySetup('2026-12-02').deal).not.toEqual(dailySetup('2026-12-01').deal);
  });
});
