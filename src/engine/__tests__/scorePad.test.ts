import { addPassedOut, addPlayed, newSession } from '../scorePad';

describe('score pad', () => {
  it('puts a made contract by your side in We, with the over-tricks', () => {
    const s = addPlayed(newSession(), 3, { level: 4, strain: 'S', declarer: 'S', vul: false }, 11);
    expect(s.rows).toHaveLength(1);
    expect(s.rows![0]).toMatchObject({ board: 3, result: 1, we: 450, they: 0 });
    expect([s.we, s.they, s.hands]).toEqual([450, 0, 1]);
  });

  it('puts their made contract in They, and their undertricks in We', () => {
    let s = addPlayed(newSession(), 1, { level: 3, strain: 'NT', declarer: 'W', vul: false }, 9);
    expect(s.rows![0]).toMatchObject({ result: 0, we: 0, they: 400 });
    s = addPlayed(s, 2, { level: 2, strain: 'H', declarer: 'E', vul: true }, 6);
    expect(s.rows![1]).toMatchObject({ result: -2, we: 200, they: 0 });
    expect([s.we, s.they]).toEqual([200, 400]);
  });

  it('keeps a passed-out board as a row with no score', () => {
    const s = addPassedOut(newSession(), 5);
    expect(s.rows![0]).toMatchObject({ board: 5, contract: null, we: 0, they: 0 });
    expect(s.hands).toBe(1);
  });
});

describe('Chicago', () => {
  it('sets dealer and vulnerability by deal: none, dealer side, dealer side, both', async () => {
    const { chicagoDeal } = await import('../chicago');
    expect([0, 1, 2, 3].map((k) => `${chicagoDeal(k).dealer}${chicagoDeal(k).vul}`)).toEqual(['NNone', 'EEW', 'SNS', 'WBoth']);
  });

  it('carries part-scores to a game, scores 100 for a part-score on deal 4, and ends after 4 deals', async () => {
    const { roundOver } = await import('../scorePad');
    let s = newSession('chicago');
    // deal 1: 2S by South made exactly, not vulnerable: 60 below, no bonus yet
    s = addPlayed(s, 1, { level: 2, strain: 'S', declarer: 'S', vul: false }, 8);
    expect(s.rows![0]).toMatchObject({ we: 60, vul: 'None' });
    expect(s.parts).toEqual({ NS: 60, EW: 0 });
    // deal 2: 2H by North made, NS not vulnerable (E-W vul): 60 + 60 = game, 300 bonus
    s = addPlayed(s, 2, { level: 2, strain: 'H', declarer: 'N', vul: false }, 8);
    expect(s.rows![1]).toMatchObject({ we: 360 });
    expect(s.parts).toEqual({ NS: 0, EW: 0 });
    // deal 3: 3NT by West down 1, E-W not vulnerable on deal 3 (N-S vul): 50 to We
    s = addPlayed(s, 3, { level: 3, strain: 'NT', declarer: 'W', vul: false }, 8);
    expect(s.rows![2]).toMatchObject({ we: 50, they: 0 });
    // deal 4: 1C by East made +1, both vulnerable: 40 + 100 part-score bonus
    s = addPlayed(s, 4, { level: 1, strain: 'C', declarer: 'E', vul: true }, 8);
    expect(s.rows![3]).toMatchObject({ they: 140 });
    expect([s.we, s.they]).toEqual([470, 140]);
    expect(roundOver(s)).toBe(true);
  });

  it('a passed-out deal is redealt, so it adds no row', () => {
    const s = addPassedOut(newSession('chicago'), 1);
    expect(s.rows).toHaveLength(0);
  });
});
