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
