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
  side?: Partial<Record<'E' | 'W', { suits: number; longest: number }>>;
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
export const SIDE_ACROSS = 0.4;
export const SIDE_DOWN = 0.52;
const MAX_CARD = 150;

export type PlayLayout = {
  W: number;
  H: number;
  /** your hand's and North's cards */
  cw: number;
  ch: number;
  /** a hidden seat's card backs, and how far apart they fan (West's and East's down the side, North's across) */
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
  side: Partial<Record<'E' | 'W', { x: number; y: number; cw: number; ch: number; dx: number; dy: number; w: number; h: number; /** suits to a line */ per: number }>>;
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
  const northH = (c: number) => (o.up.N ? c * 1.4 * (1 + RISE) : Math.min(48, Math.max(24, c * 0.42)) * 1.4);
  let cw = Math.min(MAX_CARD, byWidth, (H - gaps) / 1.4 / (trickH + handH + (o.up.N ? 1 + RISE : 0.6)));
  for (let i = 0; i < 3; i++) cw = Math.min(MAX_CARD, byWidth, (H - gaps - northH(cw)) / 1.4 / (trickH + handH));
  cw = Math.max(36, Math.floor(cw));
  const ch = cw * 1.4;

  const bw = Math.round(Math.min(48, Math.max(24, cw * 0.42)));
  const bh = bw * 1.4;
  const backStep = bw * 0.3;
  // a hidden West or East: a few backs fanned down the side, just under its chip
  const podH = bh + 3 * backStep;

  // when you play from North's dummy its playable cards rise, so its row starts that far down
  const northTop = topClear + (o.up.N ? ch * RISE : 0);
  const northBottom = northTop + (o.up.N ? ch : bh);
  const handTop = H - bottomClear - ch * (1 + ARC);
  const midTop = northBottom + 10;
  const midBottom = handTop - ch * RISE - 10;

  // West and East: a chip on the side edge at the top of the middle, and under it the seat's backs or its face-up rows
  const sideTop = midTop + CHIP_H + 4;
  const availH = Math.max(0, midBottom - sideTop);
  const side: PlayLayout['side'] = {};
  const sideW: Record<'E' | 'W', number> = { E: bw, W: bw };
  const both = o.up.E && o.up.W;
  for (const s of ['W', 'E'] as const) {
    if (!o.up[s]) continue;
    const shape = o.side?.[s] ?? { suits: 4, longest: 6 };
    const suits = Math.max(1, shape.suits);
    const longest = Math.max(1, shape.longest);
    const budget = W * (both ? 0.3 : 0.4);
    // one suit to a line, or two side by side where that gives bigger cards (a short table)
    const fit = (per: number) => {
      const lines = Math.ceil(suits / per);
      const across = per * (1 + SIDE_ACROSS * (longest - 1)) + (per - 1) * 0.25;
      return { per, lines, c: Math.floor(Math.min(cw, budget / across, availH / 1.4 / (1 + SIDE_DOWN * (lines - 1)))) };
    };
    const a = fit(1);
    const b = suits > 1 ? fit(2) : a;
    const best = b.c > a.c + 2 ? b : a;
    const c = Math.max(20, best.c);
    const w = c * (best.per * (1 + SIDE_ACROSS * (longest - 1)) + (best.per - 1) * 0.25);
    const h = c * 1.4 * (1 + SIDE_DOWN * (best.lines - 1));
    side[s] = { x: s === 'W' ? PAD : W - PAD - w, y: sideTop, cw: c, ch: c * 1.4, dx: c * SIDE_ACROSS, dy: c * 1.4 * SIDE_DOWN, w, h, per: best.per };
    sideW[s] = w;
  }

  // The trick: two ways to lay the four cards. A cross (West and East beside North's and yours) for a wide place, or a
  // column (North on top, West and East side by side under it, yours at the bottom) for a narrow one. Each card's
  // corner always shows: where two overlap, the later seat in N, W/E, S lies on top, below the corner
  const fit = (stage: Rect) => {
    const cross = Math.floor(Math.min(cw, stage.w / (3 + 2 * TRICK_GAP + 0.2), stage.h / 1.4 / trickH));
    const tall = Math.floor(Math.min(cw, stage.w / (2 + TRICK_GAP + 0.2), stage.h / 1.4 / (1 + 2 * TALL_STEP + 0.08)));
    const isTall = tall > cross + 4;
    const tw = Math.max(20, isTall ? tall : cross);
    return { stage, tw, th: tw * 1.4, isTall };
  };
  // its place: between West's and East's cards, from North down to your hand. West's and East's chips sit at the top
  // of the middle, and the trick reaches under them only where its side cards stay below them
  const beside = (clearChips: boolean) => {
    const left = PAD + Math.max(sideW.W, clearChips ? CHIP_W - BLEED - PAD : 0) + 10;
    const right = W - PAD - Math.max(sideW.E, clearChips ? CHIP_W - BLEED - PAD : 0) - 10;
    return fit({ x: left, y: midTop, w: Math.max(0, right - left), h: Math.max(0, midBottom - midTop) });
  };
  let best = beside(false);
  if (best.stage.y + best.stage.h / 2 - best.th * 0.52 < sideTop) best = beside(true);
  // with dummy down one side of a tall table, the trick may do better under it, across the full width
  const sideBottom = Math.max(0, ...(['W', 'E'] as const).map((s) => (side[s] ? side[s]!.y + side[s]!.h : 0)));
  if (sideBottom) {
    const y = sideBottom + 10;
    const podBottom = sideTop + podH;
    const left = PAD + (!o.up.W && podBottom > y ? bw + 10 : 0);
    const right = W - PAD - (!o.up.E && podBottom > y ? bw + 10 : 0);
    const under = fit({ x: left, y, w: Math.max(0, right - left), h: Math.max(0, midBottom - y) });
    if (under.tw > best.tw + 4) best = under;
  }
  const { stage, tw, th, isTall } = best;
  const cx = stage.x + stage.w / 2;
  const cy = stage.y + stage.h / 2;
  const pos = isTall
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

  const pods: PlayLayout['pods'] = {};
  const chips = {
    N: { x: W / 2 - CHIP_W / 2, y: -BLEED },
    S: { x: W / 2 - CHIP_W / 2, y: H - CHIP_H + BLEED },
    W: { x: -BLEED, y: midTop },
    E: { x: W + BLEED - CHIP_W, y: midTop },
  };
  for (const s of ['W', 'E'] as const) if (!o.up[s]) pods[s] = { x: s === 'W' ? PAD : W - PAD - bw, y: sideTop, w: bw, h: Math.min(podH, availH) };
  if (!o.up.N) pods.N = { x: W / 2 - fanW(bw, 6) / 2, y: northTop, w: fanW(bw, 6), h: bh };

  const tilt = 0.06;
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
  return { W, H, cw, ch, bw, bh, backStep, handTop, rowMaxW: W - 2 * PAD, northTop, side, pods, chips, tw, th, tall: isTall, pos, stage, regions };
}
