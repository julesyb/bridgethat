/**
 * The play table, laid out from its size alone so a test can check it without drawing anything.
 *
 * A few fixed rules, nothing squeezed into whatever room is left:
 * - One card size for the whole hand: your hand, North's row and the trick. It comes from the width a full
 *   13-card row needs (or the height, on a short screen) and never changes as cards are played.
 * - Three bands, top to bottom: North, the trick, your hand. Each has its own place.
 * - Cards lie flat and upright: no curve, no tilt. The trick is a cross in the middle of the table.
 * - A hand you can't see is its name chip with a small fan of backs under it.
 * - A face-up West or East (an opponent's dummy) is its cards a line to a suit, a little smaller, on its own side:
 *   beside the trick where there is room, else in its own top corner.
 * - Every name chip sits on the felt, inside its edge, and nothing touches anything else.
 */
import type { Rect } from './tableLayout';

export type SideSeat = 'N' | 'E' | 'W';

export type PlayLayoutIn = {
  W: number;
  H: number;
  /** a seat laid out face up: dummy (from the first card, so nothing moves when it goes down) or a hand shown */
  up: Record<SideSeat, boolean>;
  /** a face-up West's or East's suits and longest suit when the hand began, so its cards keep one size */
  side?: Partial<Record<'E' | 'W', { suits: number; longest: number; /** cards it began with */ total?: number }>>;
  /** each seat's chip width, from its name */
  chipW?: Partial<Record<'N' | 'E' | 'S' | 'W', number>>;
  /** safe-area room under your hand */
  bottomInset?: number;
};

/** the felt keeps this much clear at its edges */
export const PAD = 10;
/** a seat's name chip: its height, and the most it may take across */
export const CHIP_H = 28;
export const CHIP_MAX_W = 156;
/** in a row of cards, the share of a card's width that shows under the next one, and the extra gap between suits */
export const STEP = 0.3;
export const SUIT_GAP = 0.12;
/** a full hand in a row is this many card widths across: 13 cards with three suit gaps */
export const ROW_WIDTHS = 1 + 12 * STEP + 3 * SUIT_GAP;
/**
 * On a narrow screen a full hand splits into two rows of bigger cards: more of each card shows (this share of its
 * width), the second row sits this share of a card's height under the first (the first row's corners show above
 * it), and a row of seven with up to three suit gaps is this many card widths across
 */
export const STEP2 = 0.42;
export const ROW2_DY = 0.52;
export const ROW2_WIDTHS = 1 + 6 * STEP2 + 3 * SUIT_GAP;
/** a hand goes back to one row once it fits with at least this much of each card showing */
export const ONE_ROW_STEP = STEP2;
/** a row of a two-row hand may close up to this to keep a suit whole rather than split it across the rows */
export const STEP2_MIN = 0.36;
/** a playable card rises out of the hand by this share of its height */
export const RISE = 0.12;
/** the trick: West's and East's cards stand this share of a card's width clear of the middle column */
export const TRICK_GAP = 0.08;
/**
 * North's trick card sits above the middle and yours below, each this share of a card's height off it: half a card
 * when there is room (they just touch), down to the least, where yours lies over the bottom of North's and North's
 * corner still shows
 */
export const TRICK_DY_MAX = 0.5;
export const TRICK_DY_MIN = 0.3;
/** a face-up West or East: the share of a card's width that shows per card, and of its height per suit line */
export const SIDE_ACROSS = 0.32;
export const SIDE_DOWN = 0.5;
/** the smallest a face-up West's or East's cards go while a smaller hand can still make room: ranks about 11px */
export const SIDE_READABLE = 38;
/** a hidden hand's backs: how many, and how far apart */
export const BACKS = 4;
export const BACK_STEP = 0.3;
const MAX_CARD = 120;
const MIN_CARD = 30;
/** the gap kept between any two things on the table */
const GAP = 8;

export type SideHand = { x: number; y: number; w: number; h: number; cw: number; ch: number; dx: number; dy: number; /** the whole hand in one row, suits a little apart, not a line to a suit */ row: boolean };

export type PlayLayout = {
  W: number;
  H: number;
  /** every card's size: your hand, North's row and the trick */
  cw: number;
  ch: number;
  /** the top of your hand's cards (a raised card sits higher) */
  handTop: number;
  /** the top of North's cards, when face up */
  northTop: number;
  /** the widest a row of cards may be */
  rowMaxW: number;
  /** a full hand (yours, North's) lies in two rows, the second this far under the first */
  two: boolean;
  rowDy: number;
  /** each seat's chip, top-left */
  chips: Record<'N' | 'E' | 'S' | 'W', { x: number; y: number; w: number }>;
  /** a hidden hand's backs: their size, and where each seat's fan starts */
  bw: number;
  bh: number;
  pods: Partial<Record<SideSeat, Rect>>;
  /** a face-up West or East */
  side: Partial<Record<'E' | 'W', SideHand>>;
  /** each trick card's top-left */
  pos: Record<'N' | 'E' | 'S' | 'W', { x: number; y: number }>;
  /** the trick's four cards together */
  stage: Rect;
  /** where a message shows while no card is out: a band through the middle of the trick's place */
  msg: Rect;
  /** every region, for the overlap test */
  regions: Record<string, Rect>;
};

const hits = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const fanW = (bw: number) => bw * (1 + (BACKS - 1) * BACK_STEP);

export function playLayout(o: PlayLayoutIn): PlayLayout {
  const { W, H } = o;
  const inset = o.bottomInset ?? 0;
  // two chips can share a row across the table, so none takes more than half of it
  const chipW = (s: 'N' | 'E' | 'S' | 'W') => Math.min(CHIP_MAX_W, (W - 2 * PAD - GAP) / 2, o.chipW?.[s] ?? 112);
  const upSides = (['W', 'E'] as const).filter((s) => o.up[s]);
  const sideSize = (s: 'E' | 'W', sc: number, row: boolean) => {
    const shape = o.side?.[s] ?? { suits: 4, longest: 6 };
    const suits = Math.max(1, Math.min(4, shape.suits));
    const longest = Math.max(1, shape.longest);
    const total = Math.max(longest, shape.total ?? 13);
    if (row) return { w: sc * (1 + STEP * (total - 1) + SUIT_GAP * (suits - 1)), h: sc * 1.4 };
    return { w: sc * (1 + SIDE_ACROSS * (longest - 1)), h: sc * 1.4 * (1 + SIDE_DOWN * (suits - 1)) };
  };

  /**
   * Lay the table out at card width c, a face-up West's or East's cards at width sc, beside the trick or (`sideTop`)
   * in their own top corner, a line to a suit or (`row`) all in one row. North's chip sits above its cards and yours
   * below, or (`beside`, on a wide, short screen) just to the left of them, which leaves the height to the cards.
   * Returns null when anything would touch.
   */
  let two = false;
  // a hidden hand's backs shrink to their least before the cards do
  let smallBacks = false;
  const at = (c: number, sc: number, sideTop: boolean, beside: boolean, row = false): PlayLayout | null => {
    const nChipY = 6;
    const sChipY = H - inset - CHIP_H - 6;
    const topClear = beside ? PAD : nChipY + CHIP_H + 6;
    const bottomClear = beside ? PAD + inset : H - sChipY + 6;
    // beside: the rows keep a full hand's width, with the chips just left of them and room for them either side
    const rowMaxW = beside ? c * (two ? ROW2_WIDTHS : ROW_WIDTHS) : W - 2 * PAD;
    if (c * (two ? ROW2_WIDTHS : ROW_WIDTHS) > W - 2 * PAD) return null;
    if (beside && W - 2 * (PAD + Math.max(chipW('N'), chipW('S')) + GAP) < rowMaxW) return null;
    const ch = c * 1.4;
    const bw = smallBacks ? 22 : Math.round(Math.min(44, Math.max(22, c * 0.45)));
    const bh = bw * 1.4;
    // a row of cards, or two, from the top of the first row's cards to the bottom of the last
    const rowDy = two ? ch * ROW2_DY : 0;
    const rowsH = ch + rowDy;
    const northTop = topClear + (o.up.N ? ch * RISE : 0);
    const sidesH = upSides.length ? Math.max(...upSides.map((s) => sideSize(s, sc, row).h)) : 0;
    const topBand = o.up.N ? rowsH : Math.max(bh, sideTop ? sidesH + (beside ? CHIP_H + 4 : 0) : 0);
    const handTop = H - bottomClear - rowsH;
    const midTop = northTop + topBand + GAP + 4;
    const midBottom = handTop - ch * RISE - GAP;
    const midH = midBottom - midTop;
    // the trick sits in the very middle of the table, always: it needs a card's height there, with North's and yours
    // a little off it, clear of whatever lies above and below
    const cx = W / 2;
    const cy = H / 2;
    const dy = Math.min(ch * TRICK_DY_MAX, cy - ch / 2 - midTop, midBottom - cy - ch / 2);
    if (midH <= 0 || dy < ch * TRICK_DY_MIN) return null;
    const pos = {
      N: { x: cx - c / 2, y: cy - ch / 2 - dy },
      S: { x: cx - c / 2, y: cy - ch / 2 + dy },
      W: { x: cx - c / 2 - c * TRICK_GAP - c, y: cy - ch / 2 },
      E: { x: cx + c / 2 + c * TRICK_GAP, y: cy - ch / 2 },
    };
    if (pos.W.x < PAD) return null;
    const card = (p: { x: number; y: number }): Rect => ({ x: p.x, y: p.y, w: c, h: ch });

    // West's and East's chips sit on their own edge at the top of the middle band, with the backs or cards under
    // them; a face-up hand in its top corner takes its chip up there with it
    const rowLeft = (W - rowMaxW) / 2;
    const northMid = northTop + (o.up.N ? rowsH : bh) / 2;
    const podN = { x: cx - fanW(bw) / 2, y: northTop, w: fanW(bw), h: bh };
    // a hidden North's chip sits just left of its backs; a face-up row's just left of the row
    const nLeft = o.up.N ? rowLeft : podN.x;
    const chips: PlayLayout['chips'] = {
      N: beside ? { x: nLeft - GAP - chipW('N'), y: northMid - CHIP_H / 2, w: chipW('N') } : { x: cx - chipW('N') / 2, y: nChipY, w: chipW('N') },
      S: beside ? { x: rowLeft - GAP - chipW('S'), y: handTop + rowsH / 2 - CHIP_H / 2, w: chipW('S') } : { x: cx - chipW('S') / 2, y: sChipY, w: chipW('S') },
      W: { x: PAD, y: midTop, w: chipW('W') },
      E: { x: W - PAD - chipW('E'), y: midTop, w: chipW('E') },
    };
    const pods: PlayLayout['pods'] = {};
    const side: PlayLayout['side'] = {};
    if (!o.up.N) pods.N = podN;
    for (const s of ['W', 'E'] as const) {
      const x0 = (w: number) => (s === 'W' ? PAD : W - PAD - w);
      if (!o.up[s]) {
        pods[s] = { x: x0(fanW(bw)), y: midTop + CHIP_H + 4, w: fanW(bw), h: bh };
        if (pods[s]!.y + bh > midBottom) return null;
        continue;
      }
      const z = sideSize(s, sc, row);
      if (sideTop) chips[s].y = beside ? topClear : nChipY;
      const y = sideTop ? (beside ? topClear + CHIP_H + 4 : northTop) : midTop + CHIP_H + 4;
      if (!sideTop && y + z.h > midBottom) return null;
      side[s] = { x: x0(z.w), y, w: z.w, h: z.h, cw: sc, ch: sc * 1.4, dx: sc * (row ? STEP : SIDE_ACROSS), dy: sc * 1.4 * SIDE_DOWN, row };
    }

    const regions: Record<string, Rect> = {
      hand: { x: (W - rowMaxW) / 2, y: handTop - ch * RISE, w: rowMaxW, h: rowsH + ch * RISE },
      chipN: { ...chips.N, h: CHIP_H },
      chipS: { ...chips.S, h: CHIP_H },
      chipW: { ...chips.W, h: CHIP_H },
      chipE: { ...chips.E, h: CHIP_H },
      trickN: card(pos.N),
      trickS: card(pos.S),
      trickW: card(pos.W),
      trickE: card(pos.E),
    };
    if (o.up.N) regions.northRow = { x: (W - rowMaxW) / 2, y: northTop - ch * RISE, w: rowMaxW, h: rowsH + ch * RISE };
    for (const k of ['N', 'W', 'E'] as const) if (pods[k]) regions[`pod${k}`] = pods[k]!;
    for (const s of upSides) regions[`side${s}`] = side[s]!;
    // nothing may touch anything else, bar the trick's North and South, which may overlap below North's corner
    const keys = Object.keys(regions);
    const grow = (r: Rect): Rect => ({ x: r.x - GAP / 2, y: r.y - GAP / 2, w: r.w + GAP, h: r.h + GAP });
    for (let i = 0; i < keys.length; i++)
      for (let j = i + 1; j < keys.length; j++) {
        const [a, b] = [keys[i], keys[j]];
        if ((a === 'trickN' && b === 'trickS') || (a === 'trickS' && b === 'trickN')) continue;
        // the trick's cards stand close together on purpose: they only need not overlap
        const near = a.startsWith('trick') && b.startsWith('trick');
        if (near ? hits(regions[a], regions[b]) : hits(grow(regions[a]), regions[b])) return null;
      }
    for (const r of Object.values(regions)) if (r.x < 0 || r.x + r.w > W || r.y < 0 || r.y + r.h > H) return null;

    const stage: Rect = { x: pos.W.x, y: pos.N.y, w: pos.E.x + c - pos.W.x, h: pos.S.y + ch - pos.N.y };
    // a message ("Your lead") is one short line: a band through the middle of the trick's place, as wide as the
    // room runs between whatever sits beside it
    const band = Math.min(48, ch);
    const by = cy - band / 2;
    let half = W / 2 - PAD;
    for (const k of keys) {
      if (k.startsWith('trick')) continue;
      const r = regions[k];
      if (r.y >= by + band || r.y + r.h <= by) continue;
      half = Math.min(half, r.x + r.w <= cx ? cx - (r.x + r.w) - GAP : r.x >= cx ? r.x - cx - GAP : 0);
    }
    half = Math.max(0, half);
    const msg: Rect = { x: cx - half, y: by, w: half * 2, h: band };
    return { W, H, cw: c, ch, handTop, northTop, rowMaxW, two, rowDy, chips, bw, bh, pods, side, pos, stage, msg, regions };
  };

  // The biggest card that lays out cleanly. A face-up West or East takes the biggest of its own cards that fits
  // beside the trick (at least a little over half a card), or else in its top corner
  // the biggest card a row allows across: one row of thirteen, or two rows of seven
  const byWidth = Math.floor(Math.min(MAX_CARD, (W - 2 * PAD) / ROW_WIDTHS));
  const byWidth2 = Math.floor(Math.min(MAX_CARD, (W - 2 * PAD) / ROW2_WIDTHS));
  // a face-up West or East whose cards would be too small to read: a slightly smaller hand may leave it room
  let sideFloor = 0;
  const tryAt = (c: number): PlayLayout | null => {
    for (const beside of [false, true]) {
      if (!upSides.length) {
        const L = at(c, 0, false, beside);
        if (L) return L;
        continue;
      }
      const most = Math.round(c * 0.85);
      for (let sc = most; sc >= Math.max(26, sideFloor, Math.round(c * 0.55)); sc -= 2) {
        const L = at(c, sc, false, beside) ?? at(c, sc, false, beside, true);
        if (L) return L;
      }
      if (!o.up.N)
        for (let sc = most; sc >= Math.max(24, sideFloor, Math.round(c * 0.6)); sc -= 2) {
          const L = at(c, sc, true, beside);
          if (L) return L;
        }
    }
    return null;
  };
  // the biggest card that lays out cleanly, a full hand in one row or (when that gives bigger cards) two
  const search = (from: number, to: number): PlayLayout | null => {
    for (let c = from; c >= to; c--) {
      for (const t of [false, true])
        for (const sb of [false, true]) {
          two = t;
          smallBacks = sb;
          const L = tryAt(c);
          if (L) return L;
        }
    }
    return null;
  };
  const best = search(Math.max(byWidth, byWidth2), MIN_CARD);
  const sideW = best ? Math.min(...upSides.map((s) => best.side[s]?.cw ?? Infinity)) : Infinity;
  if (best && sideW < SIDE_READABLE) {
    // the hand gives up at most a tenth of its size for side cards that can be read
    sideFloor = SIDE_READABLE;
    const L = search(best.cw - 1, Math.max(MIN_CARD, Math.ceil(best.cw * 0.9)));
    if (L) return L;
  }
  if (best) return best;
  two = false;
  smallBacks = false;
  // a table too small for any of that: the smallest cards, whatever touches
  const nChipY = 6;
  const sChipY = H - inset - CHIP_H - 6;
  const topClear = nChipY + CHIP_H + 6;
  const bottomClear = H - sChipY + 6;
  const c = MIN_CARD;
  const ch = c * 1.4;
  const handTop = H - bottomClear - ch;
  const cx = W / 2;
  const cy = (topClear + handTop) / 2;
  const pos = { N: { x: cx - c / 2, y: cy - ch }, S: { x: cx - c / 2, y: cy }, W: { x: cx - c * 1.6, y: cy - ch / 2 }, E: { x: cx + c * 0.6, y: cy - ch / 2 } };
  const chips: PlayLayout['chips'] = {
    N: { x: cx - chipW('N') / 2, y: nChipY, w: chipW('N') },
    S: { x: cx - chipW('S') / 2, y: sChipY, w: chipW('S') },
    W: { x: PAD, y: topClear, w: chipW('W') },
    E: { x: W - PAD - chipW('E'), y: topClear, w: chipW('E') },
  };
  const side: PlayLayout['side'] = {};
  for (const s of upSides) {
    const z = sideSize(s, 24, false);
    side[s] = { x: s === 'W' ? PAD : W - PAD - z.w, y: topClear + CHIP_H + 4, w: z.w, h: z.h, cw: 24, ch: 24 * 1.4, dx: 24 * SIDE_ACROSS, dy: 24 * 1.4 * SIDE_DOWN, row: false };
  }
  return { W, H, cw: c, ch, handTop, northTop: topClear, rowMaxW: W - 2 * PAD, two: false, rowDy: 0, chips, bw: 22, bh: 30.8, pods: {}, side, pos, stage: { x: pos.W.x, y: pos.N.y, w: c * 3.2, h: ch * 2 }, msg: { x: cx - 60, y: cy - 20, w: 120, h: 40 }, regions: {} };
}

/**
 * A hand split into two rows: at the break between suits nearest the middle where both rows fit, else at the middle,
 * the longer row on top
 */
export function splitRows<C extends { suit: string }>(list: C[], fits: (r: C[]) => boolean): C[][] {
  const n = list.length;
  let best = -1;
  for (let i = 1; i < n; i++) {
    if (list[i].suit === list[i - 1].suit) continue;
    if (!fits(list.slice(0, i)) || !fits(list.slice(i))) continue;
    if (best < 0 || Math.abs(i - n / 2) < Math.abs(best - n / 2)) best = i;
  }
  const at = best > 0 && Math.abs(best - n / 2) <= 1.5 ? best : Math.ceil(n / 2);
  return [list.slice(0, at), list.slice(at)];
}
