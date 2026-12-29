/**
 * The play table at every screen size, in every arrangement of face-up hands: it always finds a clean layout,
 * nothing sits on anything else, the cards stay readable and the trick stays in the middle.
 */
import { describe, expect, it } from 'vitest';
import { overlaps } from '../tableLayout';
import { playLayout, splitRows, ROW_WIDTHS, ROW2_WIDTHS, PAD } from '../playLayout';

// the felt's size as the app gives it: phones upright, phones sideways, laptop windows, tablets and desktops
const phones = [320, 360, 375, 390, 414, 440].flatMap((W) => [420, 480, 520, 600, 680, 760].map((H) => ({ W, H })));
const sideways = [568, 667, 740, 844, 932].flatMap((W) => [260, 300, 340].map((H) => ({ W, H })));
const laptops = [760, 900, 1000, 1280, 1440].flatMap((W) => [400, 460, 520, 600, 700].map((H) => ({ W, H })));
const tablets = [700, 820, 1024, 1366].flatMap((W) => [700, 900, 1000, 1200].map((H) => ({ W, H })));
const sizes = [...phones, ...sideways, ...laptops, ...tablets];

// what can be face up besides your hand: dummy at North, West or East, or North when it declares and you play it
const arrangements = [
  { N: false, E: false, W: false },
  { N: true, E: false, W: false },
  { N: false, E: true, W: false },
  { N: false, E: false, W: true },
];
const shapes = [
  { suits: 4, longest: 4 },
  { suits: 4, longest: 7 },
  { suits: 2, longest: 9 },
];
// a computer seat's name, and a friend's in a room
const names = [
  { N: 70, E: 70, S: 60, W: 70 },
  { N: 156, E: 156, S: 60, W: 156 },
];

/** a card's corner, where its rank and suit are */
const corner = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x, y: r.y, w: r.w * 0.4, h: r.h * 0.36 });

describe('play layout', () => {
  for (const size of sizes) {
    it(`nothing overlaps at ${size.W}x${size.H}`, () => {
      for (const up of arrangements)
        for (const shape of shapes)
          for (const chipW of names) {
            const what = `${JSON.stringify(up)} ${JSON.stringify(shape)} ${chipW.N}`;
            const m = playLayout({ ...size, up, side: { E: shape, W: shape }, chipW, bottomInset: 8 });
            const keys = Object.keys(m.regions);
            expect(keys.length, `found a layout ${what}`).toBeGreaterThan(0);
            for (let i = 0; i < keys.length; i++)
              for (let j = i + 1; j < keys.length; j++) {
                const [a, b] = [keys[i], keys[j]].sort();
                // North's and your trick cards may overlap, but yours never covers North's corner
                if (a === 'trickN' && b === 'trickS') {
                  expect.soft(overlaps(corner(m.regions.trickN), m.regions.trickS), `trickS covers trickN's corner ${what}`).toBe(false);
                  continue;
                }
                expect.soft(overlaps(m.regions[a], m.regions[b]), `${a} / ${b} ${what}`).toBe(false);
              }
            // everything inside the felt
            for (const k of keys) {
              const r = m.regions[k];
              expect.soft(r.x >= 0 && r.y >= 0 && r.x + r.w <= size.W && r.y + r.h <= size.H, `${k} inside ${what}`).toBe(true);
            }
            // the message place stays off every seat
            for (const k of keys.filter((k) => !k.startsWith('trick') && k !== 'northRow' && k !== 'hand'))
              expect.soft(overlaps(m.msg, m.regions[k]), `msg / ${k} ${what}`).toBe(false);
            // the trick sits in the very middle of the table, across and down
            expect.soft(Math.abs(m.stage.x + m.stage.w / 2 - size.W / 2), `trick centred ${what}`).toBeLessThan(1);
            expect.soft(Math.abs(m.stage.y + m.stage.h / 2 - size.H / 2), `trick centred down ${what}`).toBeLessThan(1);
            // a face-up West or East keeps its cards readable
            for (const s of ['E', 'W'] as const) if (up[s]) expect.soft(m.side[s]!.cw, `side cards ${s} ${what}`).toBeGreaterThanOrEqual(24);
          }
    });
  }

  it('a full hand always fits across, and the cards stay a good size', () => {
    for (const size of sizes)
      for (const up of arrangements) {
        const m = playLayout({ ...size, up });
        expect(m.cw * (m.two ? ROW2_WIDTHS : ROW_WIDTHS)).toBeLessThanOrEqual(size.W - 2 * PAD + 0.5);
        expect(m.cw, `${size.W}x${size.H} ${JSON.stringify(up)}`).toBeGreaterThanOrEqual(size.H >= 520 ? 44 : 34);
      }
  });

  it('your hand is always one row', () => {
    for (const W of [320, 375, 390, 430]) expect(playLayout({ W, H: 680, up: { N: true, E: false, W: false } }).two).toBe(false);
  });

  it('a face-up West or East keeps to its own half of the table', () => {
    for (const W of [320, 375, 390, 430])
      for (const k of ['E', 'W'] as const)
        for (const shape of [{ suits: 4, longest: 5, total: 13 }, { suits: 3, longest: 7, total: 13 }, { suits: 4, longest: 4, total: 13 }]) {
          const m = playLayout({ W, H: 680, up: { N: false, E: k === 'E', W: k === 'W' }, side: { [k]: shape } });
          const r = m.side[k]!;
          if (k === 'W') expect(r.x + r.w).toBeLessThanOrEqual(W / 2);
          else expect(r.x).toBeGreaterThanOrEqual(W / 2);
        }
  });

  it('a wide table keeps one row', () => {
    for (const size of [...laptops, ...sideways]) expect(playLayout({ ...size, up: { N: true, E: false, W: false } }).two).toBe(false);
  });
});

describe('splitting a hand into two rows', () => {
  const hand = (spec: string) =>
    spec.split(' ').flatMap((part, si) => [...part].map((rank) => ({ suit: (['S', 'H', 'C', 'D'] as const)[si], rank })));
  it('breaks between suits near the middle', () => {
    const rows = splitRows(hand('AKQJ T98 765 432'), (r) => r.length <= 7);
    expect(rows.map((r) => r.length)).toEqual([7, 6]);
  });
  it('splits a long suit in the middle when no break is near', () => {
    const rows = splitRows(hand('AKQJT98765 432'), (r) => r.length <= 7);
    expect(rows.map((r) => r.length)).toEqual([7, 6]);
  });
});
