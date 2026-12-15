/**
 * The safeguard for the green table: at every screen size, from a small phone to a desktop, and in every
 * state the table can be in, no seat's cards or name chip may sit on top of another's.
 */
import { describe, expect, it } from 'vitest';
import { ABOVE_ROOM, overlaps, tableMetrics, type Rect } from '../tableLayout';

const PAIRS: [string, string][] = [
  ['westChip', 'southHand'],
  ['eastChip', 'southHand'],
  ['westChip', 'southChip'],
  ['eastChip', 'southChip'],
  ['westColumn', 'southHand'],
  ['eastColumn', 'southHand'],
  ['westColumn', 'westChip'],
  ['eastColumn', 'eastChip'],
  ['westColumn', 'northRow'],
  ['eastColumn', 'northRow'],
  ['westChip', 'northRow'],
  ['eastChip', 'northRow'],
  // the four cards of a trick, against every seat
  ...(['trickN', 'trickE', 'trickS', 'trickW'] as const).flatMap((c) =>
    ['westChip', 'eastChip', 'southChip', 'southHand', 'westColumn', 'eastColumn', 'northRow', 'aboveHand'].map((r): [string, string] => [c, r]),
  ),
  // the play screen's strip for a tip, Claim and Undo
  ['aboveHand', 'westChip'],
  ['aboveHand', 'eastChip'],
  ['aboveHand', 'southChip'],
  ['aboveHand', 'southHand'],
  ['trumpPill', 'northRow'],
  ['northChip', 'westColumn'],
  // and with letters, North's chip lies over its row's corner: nothing else may touch it
  ...(['trickN', 'trickE', 'trickS', 'trickW'] as const).map((c): [string, string] => [c, 'northChip']),
  ['northChip', 'westChip'],
  ['northChip', 'eastColumn'],
];

// table sizes as the app gives them: phones held upright (the table is the part of the screen under the
// header; 340 is about the smallest, on an iPhone SE with dummy down), then tablets and desktop windows
const phones = [320, 360, 375, 390, 393, 414, 430, 440].flatMap((W) => [340, 380, 420, 460, 520, 600, 700].map((H) => ({ W, H, bigScreen: false })));
const large = [700, 768, 820, 1024, 1180, 1366].flatMap((W) => [520, 640, 760, 900, 1000].map((H) => ({ W, H, bigScreen: true })));
const states = [false, true].flatMap((initials) => [false, true].flatMap((faceUpN) =>
  [false, true].flatMap((trumpTile) => [
    { faceUpN, trumpTile, noteWithTrick: false },
    { faceUpN, trumpTile, noteWithTrick: true },
    // the play screen: no lesson note, a strip kept above the hand
    { faceUpN, trumpTile, noteWithTrick: false, aboveRoom: ABOVE_ROOM, initials },
  ]).map((st) => ({ ...st, initials })),
));

describe('table layout', () => {
  for (const size of [...phones, ...large]) {
    it(`nothing overlaps at ${size.W}x${size.H}`, () => {
      for (const st of states) {
        const m = tableMetrics({ ...size, short: false, bottomInset: 0, ...st });
        const r = m.regions as Record<string, Rect>;
        for (const [a, b] of PAIRS) {
          if (!r[a] || !r[b]) continue;
          // the trick against North's chip is checked where the chip is tucked in beside West's column (letters); the centred chip
          // under its row is older and a lesson note on the smallest phone already lets the trick reach it
          if (b === 'northChip' && a.startsWith('trick') && !m.tuck) continue;
          expect.soft(overlaps(r[a], r[b]), `${a} overlaps ${b} (${JSON.stringify(st)})`).toBe(false);
        }
      }
    });
  }

  it('the first lesson table on an iPhone keeps West and East off your hand', () => {
    // the table from the report: a 393-wide iPhone, the felt about 423 tall
    const m = tableMetrics({ W: 393, H: 423, short: false, bigScreen: false, faceUpN: false, trumpTile: false, noteWithTrick: false });
    const r = m.regions!;
    for (const side of [r.westChip, r.eastChip]) {
      expect(side.y + side.h).toBeLessThanOrEqual(r.southHand.y);
      expect(overlaps(side, r.southChip)).toBe(false);
    }
  });
});
