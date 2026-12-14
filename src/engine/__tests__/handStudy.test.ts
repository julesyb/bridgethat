import { describe, expect, it } from 'vitest';
import { dealHands, makeRng } from '../cards';
import { newPlay, playCard, isOver } from '../play';
import { robotCard } from '../robots';
import { ddTricks, DDSession } from '../dds';
import type { PlaySetup } from '../setup';
import { HandStudy, stateAtTrick } from '../handStudy';

function played(seed: number, strain: PlaySetup['strain'] = 'NT') {
  const setup: PlaySetup = { deal: dealHands(makeRng(seed)), level: 3, strain, declarer: 'S', vul: false };
  let st = newPlay(setup.deal, setup.strain, setup.declarer ?? 'S');
  // beginners' robots on every seat, so some cards change the result
  while (!isOver(st)) st = playCard(st, robotCard(st, 'beginner'));
  return { setup, final: st };
}

describe('resumable solver', () => {
  it('gives the same answers in small slices, with one table for a whole hand', () => {
    const { setup, final } = played(4, 'S');
    const dd = new DDSession(final.trump, final.declarer);
    for (const k of [11, 8, 5]) {
      const st = stateAtTrick(setup, final, k);
      let v: number | undefined;
      while ((v = dd.tricks(st, 2_000)) === undefined);
      expect(v).toBe(ddTricks(st, 1e9));
    }
  });
});

describe('hand study', () => {
  it('replays a hand to the start of any trick', () => {
    const { setup, final } = played(7);
    const st = stateAtTrick(setup, final, 5);
    expect(st.tricks.length).toBe(5);
    expect(st.hands.S.length).toBe(8);
  });

  it('solves from the opening lead, ends on the real result, and each trick changes it by exactly the cards found', () => {
    for (const seed of [1, 2, 7]) {
      const { setup, final } = played(seed);
      const h = new HandStudy(setup, final).runAll();
      expect(h.done).toBe(true);
      expect(h.best[13]).toBe(final.declarerTricks);
      expect(h.best[0]).toBe(ddTricks(stateAtTrick(setup, final, 0), 1e9));
      for (let k = 0; k < 13; k++) {
        const a = h.best[k] as number;
        const b = h.best[k + 1] as number;
        const ch = h.changes[k]!;
        expect(ch).not.toBeNull();
        expect(ch.length ? ch[ch.length - 1].after : a).toBe(b);
        // a card that cost its side comes with one that would have kept the score, where there is one
        for (const c of ch) if (c.better) expect(c.after).not.toBe(c.before);
      }
    }
  }, 60_000);

  it('checks your costly cards on other layouts of the hidden hands', () => {
    const { setup, final } = played(1);
    const h = new HandStudy(setup, final).runAll();
    const checked = h.changes.flatMap((x) => x ?? []).filter((c) => c.guess !== undefined);
    expect(checked.length).toBeGreaterThan(0);
    for (const c of checked) expect(['N', 'S']).toContain(c.seat);
  }, 60_000);
});
