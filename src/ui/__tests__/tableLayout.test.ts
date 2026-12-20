/**
 * The safeguard for the green table: at every screen size, from a small phone to a desktop, and in every
 * state the table can be in, no seat's cards or name chip may sit on top of another's.
 */
import { describe, expect, it } from 'vitest';
import { ABOVE_ROOM, SEAT_CHIP_H, overlaps, tableMetrics, trickPlace, type Rect } from '../tableLayout';

/** a played card's resting tilt, in degrees (GameTable's REST_ANGLE) */
const TILT = { N: 3, E: -4, S: -2, W: 4 } as const;
/** the box a card fills once it is turned by `deg` about its centre */
const turned = (r: Rect, deg: number): Rect => {
  const a = (Math.abs(deg) * Math.PI) / 180;
  const w = r.w * Math.cos(a) + r.h * Math.sin(a);
  const h = r.w * Math.sin(a) + r.h * Math.cos(a);
  return { x: r.x - (w - r.w) / 2, y: r.y - (h - r.h) / 2, w, h };
};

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
const phones = [320, 360, 375, 390, 393, 414, 430, 440].flatMap((W) => [340, 380, 420, 460, 520, 600, 620, 640, 700, 760].map((H) => ({ W, H, bigScreen: false })));
// laptop windows: wide but not tall enough for the big layout
const laptops = [760, 900, 1000, 1100, 1280].flatMap((W) => [460, 500, 520, 560, 600, 640].map((H) => ({ W, H, bigScreen: false })));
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
  for (const size of [...phones, ...laptops, ...large]) {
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

  it('dummy face up at West leaves the trick readable on an iPhone, clear of the chips', () => {
    // the play screen from the report: a 374-wide felt about 524 tall, East declaring, so dummy lies down the left side
    const W = 374;
    const m = tableMetrics({ W, H: 524, short: false, bigScreen: false, faceUpN: false, trumpTile: false, noteWithTrick: false, aboveRoom: ABOVE_ROOM, initials: true, tallies: true });
    // dummy takes at most 40% of the width; East's backs run down the right
    const t = trickPlace(m, W * 0.4 + 24, W - (m.small.h * 0.75 + 24));
    // the cards lie apart, so between dummy and the backs they come out a little smaller than in the open, never tiny
    expect(t.tw).toBeGreaterThanOrEqual(40);
    const chips = [
      { x: 12, y: m.sideChipTop, w: m.chipW, h: SEAT_CHIP_H },
      { x: W - 12 - m.chipW, y: m.sideChipTop, w: m.chipW, h: SEAT_CHIP_H },
    ];
    for (const p of Object.values(t.pos)) for (const ch of chips) expect(overlaps({ ...p, w: t.tw, h: t.th }, ch)).toBe(false);
  });

  it("a dummy at West or East starts below North's chip, so the chip never covers its first card", () => {
    for (const size of [...phones, ...laptops, ...large]) {
      for (const initials of [true, false]) {
        const m = tableMetrics({ ...size, short: false, bottomInset: 0, faceUpN: false, trumpTile: true, noteWithTrick: false, aboveRoom: ABOVE_ROOM, initials, tallies: true });
        expect(m.sideTop, `${size.W}x${size.H}`).toBeGreaterThanOrEqual(m.northChipY + m.chipHt);
      }
    }
  });

  it('a face-up side hand, at its tallest, stays clear of North, your chip and your hand', () => {
    for (const size of [...phones, ...laptops, ...large]) {
      for (const initials of [true, false]) for (const faceUpN of [false, true]) {
        const m = tableMetrics({ ...size, short: false, bottomInset: 0, faceUpN, trumpTile: true, noteWithTrick: false, initials, tallies: true });
        const r = m.regions as Record<string, Rect>;
        const side: Rect = { x: 12, y: m.sideTop, w: size.W * 0.4, h: m.sideMaxUp };
        // (with North face up too, the review: no card rises out of North's row, so its cards are all it takes)
        const north = faceUpN ? { ...r.northRow, h: m.dH } : r.northRow;
        expect(overlaps(side, north), `${size.W}x${size.H} north`).toBe(false);
        for (const k of ['northChip', 'southChip', 'southHand']) expect(overlaps(side, r[k]), `${size.W}x${size.H} ${k}`).toBe(false);
        // and its chip, just under it, still sits above your chip and your hand
        const chip: Rect = { x: 12, y: m.chipFloor, w: m.chipW, h: m.chipHt };
        for (const k of ['southChip', 'southHand']) expect(overlaps(chip, r[k]), `${size.W}x${size.H} chip ${k}`).toBe(false);
      }
    }
  });

  it('the four cards of a trick never cover one another, turned as they lie, at any size', () => {
    for (const size of [...phones, ...laptops, ...large]) {
      for (const st of states) {
        const m = tableMetrics({ ...size, short: false, bottomInset: 0, ...st, tallies: 'tallies' in st && (st.initials || size.bigScreen) });
        const r = m.regions as Record<string, Rect>;
        const seats = ['N', 'E', 'S', 'W'] as const;
        const box = (s: (typeof seats)[number]) => turned(r[`trick${s}`], TILT[s]);
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
          expect.soft(overlaps(box(seats[i]), box(seats[j])), `trick ${seats[i]} covers ${seats[j]} at ${size.W}x${size.H} ${JSON.stringify(st)}`).toBe(false);
        }
      }
    }
  });
  it('a narrow trick between a side dummy and the backs still keeps its cards apart', () => {
    // an iPhone SE with dummy at East: the trick has about 150px between West's backs and dummy
    const m = tableMetrics({ W: 359, H: 480, short: false, bigScreen: false, faceUpN: false, trumpTile: true, noteWithTrick: false, aboveRoom: ABOVE_ROOM, initials: true, tallies: true });
    const t = trickPlace(m, 75, 225);
    const seats = ['N', 'E', 'S', 'W'] as const;
    const box = (s: (typeof seats)[number]) => turned({ ...t.pos[s], w: t.tw, h: t.th }, TILT[s]);
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(overlaps(box(seats[i]), box(seats[j]))).toBe(false);
    expect(box('W').x).toBeGreaterThanOrEqual(75 - 4);
    expect(box('E').x + box('E').w).toBeLessThanOrEqual(225 + 4);
  });
});
