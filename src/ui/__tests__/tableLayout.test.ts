/**
 * The safeguard for the green table: at every screen size, from a small phone to a desktop, and in every
 * state the table can be in, no seat's cards or name chip may sit on top of another's.
 */
import { describe, expect, it } from 'vitest';
import { ABOVE_ROOM, SEAT_CHIP_H, overlaps, tableMetrics, trickPlace, type Rect } from '../tableLayout';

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
  ['northChip', 'northRow'],
  ['northChip', 'westColumn'],
  // North's chip, under its row: no trick card may reach it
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
    { faceUpN, trumpTile, noteWithTrick: false, aboveRoom: ABOVE_ROOM, initials, tallies: true },
  ]).map((st) => ({ ...st, initials })),
));

describe('table layout', () => {
  for (const size of [...phones, ...large]) {
    it(`nothing overlaps at ${size.W}x${size.H}`, () => {
      for (const st of states) {
        // trick counts ride on the chips in play; on a phone the play screen always shortens the names to letters
        const m = tableMetrics({ ...size, short: false, bottomInset: 0, ...st, tallies: 'tallies' in st && (st.initials || size.bigScreen) });
        const r = m.regions as Record<string, Rect>;
        for (const [a, b] of PAIRS) {
          if (!r[a] || !r[b]) continue;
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

  it('dummy face up at West leaves the trick its full size on an iPhone, clear of the chips', () => {
    // the play screen from the report: a 374-wide felt about 524 tall, East declaring, so dummy lies down the left side
    const W = 374;
    const m = tableMetrics({ W, H: 524, short: false, bigScreen: false, faceUpN: false, trumpTile: false, noteWithTrick: false, aboveRoom: ABOVE_ROOM, initials: true, tallies: true });
    // dummy takes at most 40% of the width; East's backs run down the right
    const t = trickPlace(m, W * 0.4 + 24, W - (m.small.h * 0.75 + 24));
    expect(t.tw).toBeGreaterThanOrEqual(m.trickCard.w * 0.75);
    const chips = [
      { x: 12, y: m.sideChipTop, w: m.chipW, h: SEAT_CHIP_H },
      { x: W - 12 - m.chipW, y: m.sideChipTop, w: m.chipW, h: SEAT_CHIP_H },
    ];
    for (const p of Object.values(t.pos)) for (const ch of chips) expect(overlaps({ ...p, w: t.tw, h: t.th }, ch)).toBe(false);
  });

  it("a dummy at West or East starts below North's chip, so the chip never covers its first card", () => {
    for (const size of [...phones, ...large]) {
      for (const initials of [true, false]) {
        const m = tableMetrics({ ...size, short: false, bottomInset: 0, faceUpN: false, trumpTile: true, noteWithTrick: false, aboveRoom: ABOVE_ROOM, initials, tallies: true });
        expect(m.sideTop, `${size.W}x${size.H}`).toBeGreaterThanOrEqual(m.northChipY + SEAT_CHIP_H);
      }
    }
  });
});
