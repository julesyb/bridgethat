/**
 * The play table, laid out from its size alone so a test can check it without drawing anything.
 *
 * One idea runs through it: the cards get the table. Your hand, North's dummy and the trick share one card size,
 * as big as the table allows, worked out once for the hand so nothing grows or shrinks as cards are played. A hand
 * you can't see is a small seat (a few backs and the name), not thirteen backs down the side. Every seat's name
 * sits on the edge of the felt beside its own cards. The trick has a fixed place in the middle, and any message
 * ("You lead") shows in that place, so it can never land on a card.
 */
import type { Rect } from './tableLayout';

export type SideSeat = 'N' | 'E' | 'W';

export type PlayLayoutIn = {
  W: number;
  H: number;
  /** a seat laid out face up: dummy (from the first card, so nothing moves when it goes down) or a hand shown */
  up: Record<SideSeat, boolean>;
  /** for a face-up West or East: its suits and its longest suit when the hand began, so its cards keep one size */
  side?: Partial<Record<'E' | 'W', { suits: number; longest: number; /** cards it began with */ total?: number }>>;
  /** safe-area room under your hand */
  bottomInset?: number;
};

/** the felt keeps this much clear at its edges */
export const PAD = 10;
/** a seat's name chip: its height, the room kept for it across, and how far it reaches past the felt's edge */
export const CHIP_H = 28;
export const CHIP_W = 76;
export const BLEED = 10;
/** in a row of cards, the share of a card's width that shows under the next one, and the extra gap between suits */
export const STEP = 0.27;
export const SUIT_GAP = 0.12;
/** a full hand in a row is this many card widths across: 13 cards with three suit gaps */
export const ROW_WIDTHS = 1 + 12 * STEP + 3 * SUIT_GAP;
/** your hand curves a little and a playable card rises out of it, by these shares of a card's height */
export const ARC = 0.06;
export const RISE = 0.12;
/**
 * The trick: North's card and yours stand one over the other, offset by this share of a card's height either side of
 * the middle (yours lies on top, North's corner shows above it). West's and East's stand beside them with this share
 * of a card's width between, enough for their tilt.
 */
export const TRICK_OFFSET = 0.28;
export const TRICK_GAP = 0.14;
/** in the column, each row of the trick sits this share of a card's height under the one above (the corner shows above it) */
export const TALL_STEP = 0.62;
/** a face-up side hand (dummy at West or East): the share of a card's width that shows per card, of its height per suit row */
export const SIDE_ACROSS = 0.3;
export const SIDE_DOWN = 0.52;
const MAX_CARD = 150;

export type PlayLayout = {
  W: number;
  H: number;
  /** your hand's and North's cards */
  cw: number;
  ch: number;
  /** a hidden seat's card backs, and how far apart they fan (fanned across, like a hand held face down) */
  bw: number;
  bh: number;
  backStep: number;
  /** the top of your hand's cards when they lie in the hand (a raised card sits higher) */
  handTop: number;
  /** the widest your hand or North's row may be */
  rowMaxW: number;
  /** the top of North's cards (face up) or backs */
  northTop: number;
  /** a face-up West or East: where its rows start, its card size and steps */
  side: Partial<Record<'E' | 'W', { x: number; y: number; cw: number; ch: number; dx: number; dy: number; w: number; h: number; /** one suit to a line, or the whole hand in one row like yours */ row: boolean }>>;
  /** each hidden seat's backs, and each seat's chip (its top-left; West's and East's reach past the side edges) */
  pods: Partial<Record<SideSeat, Rect>>;
  chips: Record<'N' | 'E' | 'S' | 'W', { x: number; y: number }>;
  /** the trick's cards, and the place kept for it (any message shows there while no card is out) */
  tw: number;
  /** the trick stands as a column, not a cross */
  tall: boolean;
  th: number;
  pos: Record<'N' | 'E' | 'S' | 'W', { x: number; y: number }>;
  stage: Rect;
  /** where a message shows while no card is out: the trick's place, widened to the room between the side seats */
  msg: Rect;
  /** every region, for the overlap test */
  regions: Record<string, Rect>;
};

const fanW = (bw: number, n: number) => bw * (1 + (n - 1) * 0.3);

export function playLayout(o: PlayLayoutIn): PlayLayout {
  const { W, H } = o;
  const inset = o.bottomInset ?? 0;
  // North's chip on the top edge, yours on the bottom edge: the cards start and stop clear of them
  const topClear = CHIP_H - BLEED + 6;
  const bottomClear = CHIP_H - BLEED + 6 + inset;

  // the card size: a full hand fits across, and the table fits from top to bottom with the trick the same size.
  // Top to bottom: North (a row of cards, or a seat), the trick (1 + 2 offsets of a card's height, plus room for
  // its tilt) and your hand (a card, its curve and its rise)
  const byWidth = (W - 2 * PAD) / ROW_WIDTHS;
  const trickH = 1 + 2 * TRICK_OFFSET + 0.08;
  const handH = 1 + ARC + RISE;
  const gaps = topClear + bottomClear + 3 * 10;
  // a hidden North takes a seat's height, which depends on the card size too: try face up first
  // a hidden hand's backs: big enough to read as a player sitting there, a little over half a card
  const backW = (c: number) => Math.min(72, Math.max(30, c * 0.6));
  const northH = (c: number) => (o.up.N ? c * 1.4 * (1 + RISE) : backW(c) * 1.4);
  let cw = Math.min(MAX_CARD, byWidth, (H - gaps) / 1.4 / (trickH + handH + (o.up.N ? 1 + RISE : 0.6)));
  for (let i = 0; i < 3; i++) cw = Math.min(MAX_CARD, byWidth, (H - gaps - northH(cw)) / 1.4 / (trickH + handH));
  cw = Math.max(36, Math.floor(cw));
  const ch = cw * 1.4;

  const bw = Math.round(backW(cw));
  const bh = bw * 1.4;
  const backStep = bw * 0.3;
  // a hidden West or East: four backs fanned across, just under its chip, like North's
  const podH = bh;
  const podW = fanW(bw, 4);

  // when you play from North's dummy its playable cards rise, so its row starts that far down
  const northTop = topClear + (o.up.N ? ch * RISE : 0);
  const northBottom = northTop + (o.up.N ? ch : bh);
  const handTop = H - bottomClear - ch * (1 + ARC);
  const midTop = northBottom + 10;
  const midBottom = handTop - ch * RISE - 10;

  // West and East: a chip on the side edge at the top of the middle, and under it the seat's backs or its face-up rows
  const sideTop = midTop + CHIP_H + 4;
  const availH = Math.max(0, midBottom - sideTop);
  const both = o.up.E && o.up.W;
  const chips = {
    N: { x: W / 2 - CHIP_W / 2, y: -BLEED },
    S: { x: W / 2 - CHIP_W / 2, y: H - CHIP_H + BLEED },
    W: { x: -BLEED, y: midTop },
    E: { x: W + BLEED - CHIP_W, y: midTop },
  };
  const pods: PlayLayout['pods'] = {};
  for (const s of ['W', 'E'] as const) if (!o.up[s]) pods[s] = { x: s === 'W' ? PAD : W - PAD - podW, y: sideTop, w: podW, h: Math.min(podH, availH) };
  if (!o.up.N) pods.N = { x: W / 2 - fanW(bw, 6) / 2, y: northTop, w: fanW(bw, 6), h: bh };

  // a face-up West or East at card size c, one suit to a line or two side by side
  type Side = NonNullable<PlayLayout['side']['E']>;
  const sideAt = (s: 'E' | 'W', row: boolean, c: number): Side | null => {
    const shape = o.side?.[s] ?? { suits: 4, longest: 6 };
    const suits = Math.max(1, shape.suits);
    const longest = Math.max(1, shape.longest);
    const total = Math.max(longest, shape.total ?? 13);
    const lines = row ? 1 : suits;
    const w = row ? c * (1 + STEP * (total - 1) + SUIT_GAP * (suits - 1)) : c * (1 + SIDE_ACROSS * (longest - 1));
    const h = c * 1.4 * (1 + SIDE_DOWN * (lines - 1));
    if (w > W * (both ? 0.3 : 0.4) || h > availH) return null;
    return { x: s === 'W' ? PAD : W - PAD - w, y: sideTop, cw: c, ch: c * 1.4, dx: c * (row ? STEP : SIDE_ACROSS), dy: c * 1.4 * SIDE_DOWN, w, h, row };
  };

  // The trick always sits in the middle of the table: halfway across, and halfway between North's cards and yours.
  // Two ways to lay its four cards: a cross (West and East beside North's and yours) or, where the room is narrow, a
  // column (North on top, West and East side by side under it, yours at the bottom). Each card's corner always shows:
  // where two overlap, the later seat in N, W/E, S lies on top, below the corner
  const cx = W / 2;
  const cy = (midTop + midBottom) / 2;
  const tilt = 0.06;
  const place = (tw: number, isTall: boolean) => {
    const th = tw * 1.4;
    return isTall
      ? {
          N: { x: cx - tw / 2, y: cy - th * (0.5 + TALL_STEP) },
          W: { x: cx - tw * (1 + TRICK_GAP / 2), y: cy - th / 2 },
          E: { x: cx + (tw * TRICK_GAP) / 2, y: cy - th / 2 },
          S: { x: cx - tw / 2, y: cy - th * (0.5 - TALL_STEP) },
        }
      : {
          N: { x: cx - tw / 2, y: cy - th * (0.5 + TRICK_OFFSET) },
          S: { x: cx - tw / 2, y: cy - th * (0.5 - TRICK_OFFSET) },
          W: { x: cx - tw * (1.5 + TRICK_GAP), y: cy - th / 2 },
          E: { x: cx + tw * (0.5 + TRICK_GAP), y: cy - th / 2 },
        };
  };
  const cardRect = (p: { x: number; y: number }, tw: number): Rect => ({ x: p.x - tw * tilt, y: p.y - tw * 1.4 * 0.02, w: tw * (1 + 2 * tilt), h: tw * 1.4 * 1.04 });
  const hits = (a: Rect, b: Rect, gap: number) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
  const fixed: Rect[] = [
    { ...chips.W, w: CHIP_W, h: CHIP_H },
    { ...chips.E, w: CHIP_W, h: CHIP_H },
    { x: 0, y: 0, w: W, h: midTop - 10 },
    { x: 0, y: midBottom + 10, w: W, h: H },
    ...(['W', 'E'] as const).flatMap((s) => (pods[s] ? [pods[s]!] : [])),
  ];
  // the biggest trick that fits in the middle around the given seats
  const trickFor = (others: Rect[]) => {
    const all = [...fixed, ...others];
    const fits = (tw: number, isTall: boolean) => {
      const p = place(tw, isTall);
      return (['N', 'E', 'S', 'W'] as const).every((k) => {
        const r = cardRect(p[k], tw);
        return r.x >= PAD && r.x + r.w <= W - PAD && !all.some((b) => hits(r, b, 8));
      });
    };
    const biggest = (isTall: boolean) => {
      let lo = 0;
      let hi = cw;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (fits(mid, isTall)) lo = mid;
        else hi = mid - 1;
      }
      return lo;
    };
    const cross = biggest(false);
    const tall = biggest(true);
    return tall > cross + 4 ? { tw: tall, isTall: true } : { tw: cross, isTall: false };
  };

  // A face-up West or East gives way to the trick: try its card sizes and pick the best balance. The trick is what you
  // watch, so it gets a fifth more than the dummy, whose corners are all you read; neither ends up tiny
  const upSides = (['W', 'E'] as const).filter((s) => o.up[s]);
  const side: PlayLayout['side'] = {};
  let best = { ...trickFor([]), score: -1 };
  if (upSides.length) {
    best.score = -1;
    const pers = upSides.length === 2 ? [[false, false], [false, true], [true, false], [true, true]] : [[false], [true]];
    for (let c = Math.floor(cw); c >= 20; c--) {
      for (const per of pers) {
        const sides = upSides.map((s, i) => sideAt(s, per[i], c));
        if (sides.some((x) => !x)) continue;
        const t = trickFor(sides as Side[]);
        const score = Math.min(t.tw, c * 1.2) * 1000 + t.tw + c;
        if (score > best.score) {
          best = { ...t, score };
          upSides.forEach((s, i) => (side[s] = sides[i]!));
        }
      }
    }
    // a table too small for any of that: smallest side cards, and the trick fits round them
    if (best.score < 0) {
      upSides.forEach((s) => (side[s] = sideAt(s, false, 20) ?? sideAt(s, true, 20) ?? { x: s === 'W' ? PAD : W - PAD - 40, y: sideTop, cw: 20, ch: 28, dx: 6, dy: 14.56, w: 40, h: 28, row: false }));
      best = { ...trickFor(upSides.map((s) => side[s]!)), score: 0 };
    }
  }
  const tw = Math.max(20, best.tw);
  const isTall = best.isTall;
  const th = tw * 1.4;
  const pos = place(tw, isTall);
  // the place kept for the trick, where a message shows while no card is out: the four cards' footprint
  const rs = (['N', 'E', 'S', 'W'] as const).map((k) => cardRect(pos[k], tw));
  const sx = Math.min(...rs.map((r) => r.x));
  const sy = Math.min(...rs.map((r) => r.y));
  const stage: Rect = { x: sx, y: sy, w: Math.max(...rs.map((r) => r.x + r.w)) - sx, h: Math.max(...rs.map((r) => r.y + r.h)) - sy };
  // a message ("Your lead") is one short line, so its place is a band through the middle of the trick's, as wide as
  // the room runs between whatever sits beside it there
  const band = Math.min(48, stage.h);
  const by = cy - band / 2;
  let half = W / 2 - PAD;
  for (const r of [...fixed, ...(['W', 'E'] as const).flatMap((k) => (side[k] ? [side[k]!] : []))]) {
    if (r.y >= by + band || r.y + r.h <= by) continue;
    half = Math.min(half, r.x + r.w <= cx ? cx - (r.x + r.w) - 8 : r.x >= cx ? r.x - cx - 8 : 0);
  }
  half = Math.max(0, half);
  const msg: Rect = { x: cx - half, y: by, w: half * 2, h: band };
  const trickRect = (s: 'N' | 'E' | 'S' | 'W'): Rect => ({ x: pos[s].x - tw * tilt, y: pos[s].y - th * 0.02, w: tw * (1 + 2 * tilt), h: th * 1.04 });
  const regions: Record<string, Rect> = {
    northRow: { x: PAD, y: northTop - (o.up.N ? ch * RISE : 0), w: W - 2 * PAD, h: northBottom - northTop + (o.up.N ? ch * RISE : 0) },
    hand: { x: PAD, y: handTop - ch * RISE, w: W - 2 * PAD, h: ch * (1 + ARC + RISE) },
    chipN: { ...chips.N, w: CHIP_W, h: CHIP_H },
    chipS: { ...chips.S, w: CHIP_W, h: CHIP_H },
    chipW: { ...chips.W, w: CHIP_W, h: CHIP_H },
    chipE: { ...chips.E, w: CHIP_W, h: CHIP_H },
    trickN: trickRect('N'),
    trickS: trickRect('S'),
    trickW: trickRect('W'),
    trickE: trickRect('E'),
  };
  for (const s of ['W', 'E'] as const) {
    const sd = side[s];
    const pd = pods[s];
    if (sd) regions[`side${s}`] = { x: sd.x, y: sd.y, w: sd.w, h: sd.h };
    if (pd) regions[`pod${s}`] = pd;
  }
  return { W, H, cw, ch, bw, bh, backStep, handTop, rowMaxW: W - 2 * PAD, northTop, side, pods, chips, tw, th, tall: isTall, pos, stage, msg, regions };
}
