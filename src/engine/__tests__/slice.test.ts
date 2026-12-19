import { describe, expect, it } from 'vitest';
import { runInSlices, runToEnd } from '../slice';
import { dealHands, makeRng } from '../cards';
import { isOver, newPlay, playCard, type PlayState } from '../play';
import { robotThink } from '../robots';
import { reviewThink } from '../coach';
import { botCard } from '../play';

function* count(n: number): Generator<void, number, void> {
  for (let i = 0; i < n; i++) yield;
  return n;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('runInSlices', () => {
  it('runs a generator to the end and hands back its result', async () => {
    let got: number | null = null;
    runInSlices(() => count(1000), (v) => (got = v));
    for (let i = 0; i < 50 && got === null; i++) await wait(5);
    expect(got).toBe(1000);
  });

  it('never calls done once stopped', async () => {
    let called = false;
    const stop = runInSlices(() => count(1e9), () => (called = true), { work: 2, rest: 1 });
    await wait(20);
    stop();
    await wait(20);
    expect(called).toBe(false);
  });

  it('runToEnd gives the same answer as running in slices', () => {
    expect(runToEnd(count(7))).toBe(7);
  });
});

describe('robot thinking', () => {
  // every step between two yields must be short, or the screen freezes while a robot thinks
  it('never blocks for long on a single step', () => {
    let worst = 0;
    for (let d = 0; d < 2; d++) {
      const rng = makeRng(40 + d);
      let s: PlayState = newPlay(dealHands(rng), d % 2 ? 'NT' : 'H', 'S');
      for (let k = 0; k < 52 && !isOver(s); k++) {
        const g = robotThink(s, 'expert', rng);
        let r: IteratorResult<void, unknown>;
        do {
          const t0 = performance.now();
          r = g.next();
          worst = Math.max(worst, performance.now() - t0);
        } while (!r.done);
        s = playCard(s, r.value as never);
      }
    }
    expect(worst).toBeLessThan(150);
    console.log('worst robot step', worst.toFixed(1), 'ms');
  }, 60_000);
});

describe('hand review', () => {
  it('never blocks for long on a single step', () => {
    const rng = makeRng(7);
    let s: PlayState = newPlay(dealHands(rng), 'S', 'S');
    let worst = 0;
    while (!isOver(s)) {
      const card = botCard(s);
      if (s.tricks.length < 6) {
        const g = reviewThink({ before: s, card }, 1_000_000);
        let r: IteratorResult<void, unknown>;
        do {
          const t0 = performance.now();
          r = g.next();
          worst = Math.max(worst, performance.now() - t0);
        } while (!r.done);
      }
      s = playCard(s, card);
    }
    console.log('worst review step', worst.toFixed(1), 'ms');
    expect(worst).toBeLessThan(150);
  }, 120_000);
});
