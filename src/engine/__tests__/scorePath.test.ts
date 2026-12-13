import { describe, expect, it } from 'vitest';
import { dealHands, makeRng } from '../cards';
import { newPlay, playCard, isOver } from '../play';
import { robotCard } from '../robots';
import type { PlaySetup } from '../setup';
import { bestFrom, changesInTrick, stateAtTrick, STUDY_FROM } from '../scorePath';

function played(seed: number) {
  const setup: PlaySetup = { deal: dealHands(makeRng(seed)), level: 3, strain: 'NT', declarer: 'S', vul: false };
  let st = newPlay(setup.deal, setup.strain, setup.declarer ?? 'S');
  // beginners' robots on every seat, so some cards change the result
  while (!isOver(st)) st = playCard(st, robotCard(st, 'beginner'));
  return { setup, final: st };
}

describe('score path', () => {
  it('replays a hand to the start of any trick', () => {
    const { setup, final } = played(7);
    const st = stateAtTrick(setup, final, 5);
    expect(st.tricks.length).toBe(5);
    expect(st.hands.S.length).toBe(8);
  });

  it('ends on the real result, and each trick changes it by exactly the cards found', () => {
    for (const seed of [1, 2, 3]) {
      const { setup, final } = played(seed);
      expect(bestFrom(setup, final, 13)).toBe(final.declarerTricks);
      for (let k = 9; k < 13; k++) {
        const a = bestFrom(setup, final, k)!;
        const b = bestFrom(setup, final, k + 1)!;
        const ch = changesInTrick(setup, final, k, a)!;
        const end = ch.length ? ch[ch.length - 1].after : a;
        expect(end).toBe(b);
      }
    }
  });

  it('solves from trick 3', () => {
    const { setup, final } = played(11);
    expect(bestFrom(setup, final, STUDY_FROM)).not.toBeNull();
  });
});
