/**
 * Where everything sits on the green table, worked out from the table's size alone, so it can be checked
 * without drawing anything. GameTable lays itself out from these numbers, and tableLayout.test.ts sweeps
 * every screen size from a small phone to a desktop and fails if any two of the regions below overlap.
 */
export type Rect = { x: number; y: number; w: number; h: number };

export type TableOpts = {
  W: number;
  H: number;
  /** a phone held sideways or a low window: the seat chips sit beside the hands */
  short: boolean;
  /** a tablet or desktop: cards may grow larger */
  bigScreen: boolean;
  /** West, North and East go by their first letter on a phone held upright (the play screen against the computer):
   * their chips are narrow, North's sits beside the trick instead of on a row of its own, and the cards take the room */
  initials?: boolean;
  /** the chips carry their side's trick count, so a full chip is wider */
  tallies?: boolean;
  bottomInset?: number;
  /** dummy face up at North */
  faceUpN: boolean;
  /** the trumps tile shows in the top corner */
  trumpTile: boolean;
  /** a lesson note shows with a trick out */
  noteWithTrick: boolean;
  /** a strip kept clear just above your hand for a tip, Claim and Undo (the play screen), so nothing lies under them */
  aboveRoom?: number;
};

/** a seat chip: avatar, name and trick count */
export const SEAT_CHIP_H = 36;
/**
 * The four cards of a trick lie in a cross with clear felt between them, so no card ever covers another, whatever
 * order they were played in. West's and East's centres sit this many card widths from the middle (half a card for
 * North's or South's card, a whole card for their own, and a gap that keeps a turned card's corner clear)...
 */
export const TRICK_SPREAD = 1.62;
/** ...and North's top and South's bottom sit this many card heights from the middle, with a small gap between them */
export const TRICK_HALF = 1.03;
/**
 * Where the table is too narrow for the cross (a phone with dummy down one side), the trick stands as a column
 * instead: North on top, West and East side by side under it, South at the bottom. Its half height, in card heights,
 * and the gap between West and East, in card widths
 */
export const TRICK_TALL_HALF = 1.57;
const TRICK_TALL_GAP = 0.14;
/** the narrowest a trick card gets before dummy's cards give up height instead */
const MIN_TRICK_W = 30;
/** room kept for a chip across: enough for its avatar and a name like Partner or Partenaire at any screen size; a longer name is cut to fit by the chip itself */
export const SEAT_CHIP_W = 132;
/**
 * On a phone held upright and a laptop window the chips are small, so the cards get the felt: a seat's letter (You for
 * yours) and its side's trick count, no avatar. The room kept for one across, and its height
 */
export const LETTER_CHIP_W = 76;
export const LETTER_CHIP_H = 28;
/**
 * Small chips sit on the edge of the felt, each beside its own hand, reaching this far past the edge: North's on the
 * top edge over its row, yours on the bottom edge under your hand, West's and East's on the side edges under theirs.
 * They are names, not part of the play, so they stay out of the way of the cards
 */
export const CHIP_BLEED = 10;
/** the extra room a full chip takes for its trick count */
export const TALLY_ROOM = 44;
/** the play screen's strip above your hand: one row holding a short tip, Claim and Undo */
export const ABOVE_ROOM = 56;
/** the most the word under the trumps tile may take across */
export const TRUMP_LABEL_W = 68;
/** the trumps pill along the top of the felt, above dummy: the suit tile and the word Trumps */
export const TRUMP_PILL_W = 108;
export const TRUMP_PILL_H = 28;
/** the pill's strip comes out of the trick's room only while that room stays above this */
const PILL_ROOM = 100;
/** below this table height (an iPhone SE with dummy down) there's no strip to spare: the contract over the table names trumps */
const PILL_MIN_H = 400;
/** a table narrower than this (an iPhone SE or mini, most small Android phones) holds your hand in two rows, so each
 * card shows about twice as wide a strip to tap as thirteen cards in one row would leave */
export const TWO_ROW_W = 370;
/** two rows take more height: a table shorter than this (an iPhone SE) keeps one row, so the trick and the chips
 * keep their room and nothing overlaps */
export const TWO_ROW_MIN_H = 600;
/** in a two-row hand, how far the lower row sits below the upper one, in card heights: the upper row's rank and suit
 * stay in view above it */
export const ROW_DROP = 0.64;
/** below this table height the strip would squeeze the trick to nothing, so it is not kept (the screen makes the
 * header smaller first, so on a phone held upright the table is always taller than this) */
export const ABOVE_MIN_H = 440;

export function tableMetrics(o: TableOpts) {
  const { W, H, short, bigScreen } = o;
  // card sizes follow the screen: width limits how many fit across, height limits how tall they can be,
  // so the same table works on a small phone, a phone held sideways, a foldable, an iPad and a desktop
  const fit = (perWidth: number, perHeight: number, max: number) => {
    const w = Math.min(max, W / perWidth, H / perHeight / 1.4);
    return { w, h: w * 1.4 };
  };
  // a phone held sideways gives the hands more of the height; tablets and desktops let cards grow larger.
  // Every play table but a sideways phone puts small chips on the felt edge, so names never crowd the cards
  const letters = !!o.initials && !short;
  // with letters on a phone held upright, your hand overlaps a little more so its cards are bigger: 13 cards with three
  // suit gaps, each showing about a third of its width, fill about 5.3 card widths
  // a window wider than it is tall (a laptop) has width to spare, so there the cards take more of the height
  const wide = letters && !bigScreen && W > H;
  const big = letters && !bigScreen ? (() => { const w = Math.min(110, (W - 24) / 5.3, H / (wide ? 4.5 : 5.4) / 1.4); return { w, h: w * 1.4 }; })() : fit(6.2, short ? 3.8 : 5.4, bigScreen ? 170 : 110);
  // a full chip with its trick count is this wide: the trick and the other chips keep clear of all of it
  const chipW = letters ? LETTER_CHIP_W : SEAT_CHIP_W + (o.tallies ? TALLY_ROOM : 0);
  const chipHt = letters ? LETTER_CHIP_H : SEAT_CHIP_H;
  const southW = letters ? LETTER_CHIP_W : SEAT_CHIP_W;
  const small = fit(9.5, short ? 5 : wide ? 6.3 : 7.5, bigScreen ? 92 : 72);
  // with your chip on the bottom edge under your hand, the hand keeps clear of the part of it on the felt
  const bottom = Math.max(12 + (o.bottomInset ?? 0), letters ? LETTER_CHIP_H - CHIP_BLEED + 6 : 0);

  // with dummy down on a tall table, trumps sit in a slim pill at the very top and dummy's row starts under it,
  // with the full width of the table, so its cards can be as big as your own
  const pill = !short && o.trumpTile && o.faceUpN && H >= PILL_MIN_H;
  // the trumps tile in the top corner: before dummy is down, or on a phone held sideways
  const cornerTile = o.trumpTile && (short || !o.faceUpN);
  const pillTop = 10;
  const nTop = Math.max(pill ? pillTop + TRUMP_PILL_H + 4 : 14, letters ? LETTER_CHIP_H - CHIP_BLEED + 4 : 0);
  const trumpSize = Math.round(Math.max(44, Math.min(64, W * 0.06)));
  const twoRows = !short && !bigScreen && W < TWO_ROW_W && H >= TWO_ROW_MIN_H;
  const sFanH = big.h * (1.26 + (twoRows ? ROW_DROP : 0));

  // dummy's size comes first (a share of the height), then the trick fits in the space left.
  const dummyMaxW = short ? W - 2 * (14 + trumpSize + 8 + 110) : W - 24;
  // sideways, the seat chips sit beside the hands instead of under or over them
  const rowChipH = short ? 0 : 44;
  // the top of your hand's fan (the strip above the cards is where a playable card rises to)
  const fanTop = H - bottom - sFanH;
  // your chip sits just over your hand
  const handTop = fanTop - (short ? 0 : letters ? 4 : chipHt + 4);
  // a lesson note shown with a trick out sits between the trick and your hand, so the trick gives it room
  const noteRoom = o.noteWithTrick && !short ? 130 : 0;
  const aboveRoom = short || H < ABOVE_MIN_H ? 0 : (o.aboveRoom ?? 0);
  // the room left for the trick under a dummy row of height h starting at `top`
  const roomUnder = (top: number, h: number) => handTop - (top + h * 1.18 + rowChipH) - noteRoom - aboveRoom;
  // 13 cards with three suit gaps, each showing a third of its width (rank and suit clear), need about 5.8 card widths
  let dW = Math.max(36, Math.min(big.w, (H * (short ? 0.21 : 0.18)) / 1.4, short ? Infinity : dummyMaxW / 5.8));
  // the pill's strip comes out of the trick's room only where there is room to spare; on a short table dummy's
  // cards give up that height instead, so the trick keeps what it had without the pill
  if (pill) {
    const want = Math.min(roomUnder(14, dW * 1.4), PILL_ROOM);
    const lack = want - roomUnder(nTop, dW * 1.4);
    if (lack > 0) dW = Math.max(36, dW - lack / 1.18 / 1.4);
  }
  // the trick needs room for cards at least MIN_TRICK_W wide under dummy's row and North's chip; on the smallest
  // tables dummy's cards give up the height, so the trick never runs up into North's chip
  if (o.faceUpN && !short) {
    const lack = (MIN_TRICK_W * 1.4 * (2 * TRICK_HALF + 0.04)) - roomUnder(nTop, dW * 1.4);
    if (lack > 0) dW = Math.max(30, dW - lack / 1.18 / 1.4);
  }
  const dH = dW * 1.4;
  const northRowBottom = nTop + (o.faceUpN ? dH * 1.18 : small.h * 0.8);
  // the lowest a side chip may start: just above your hand, or above your own chip too where a narrow table
  // puts them side by side
  const southChipTop = letters ? H - chipHt + CHIP_BLEED : fanTop - 4 - chipHt;
  const besideSouth = !letters && 12 + chipW + 6 > W / 2 - southW / 2;
  // where West's chip starts across (East's mirrors it)
  const chipX = letters ? -CHIP_BLEED : 12;
  const chipFloor = Math.min(besideSouth ? southChipTop - 6 - chipHt : fanTop - chipHt - 6, aboveRoom ? handTop - aboveRoom - chipHt - 6 : Infinity);
  const backW = small.w * 0.75; // a back lies sideways, so this is its height in the column
  const colW = small.h * 0.75;
  const tFit = fit(6.5, wide ? 4.2 : 5, bigScreen ? 150 : 100);
  // the trick takes the room between North and your hand, never more: on a short table its cards get smaller.
  // North's and South's cards sit one above the other with a little felt between them, so the trick stands just over two cards tall
  const trickFor = (top: number) => {
    const avail = Math.max(48, handTop - top - noteRoom - aboveRoom);
    return { avail, w: Math.min(tFit.w, avail / (2 * TRICK_HALF + 0.04) / 1.4), cy: top + avail / 2 };
  };
  // North's chip sits centred just under North's cards, clear of them, the way West's and East's sit under their
  // columns and yours over your hand: every chip lies between its own cards and the middle of the table
  const northChipY = letters ? -CHIP_BLEED : northRowBottom + 6;
  const chipH = letters ? 6 : rowChipH;
  const northBottom = northRowBottom + chipH;
  const { avail, w: trickW } = trickFor(northBottom);
  const trickCard = { w: trickW, h: trickW * 1.4 };
  // the trick sits in the middle of the open felt between North and your hand. The strip kept above your hand is
  // mostly empty, so it counts as open felt: the trick only rises out of the middle when its bottom card would reach
  // into that strip (or a lesson note's room)
  const cy = Math.max(northBottom + avail / 2, Math.min((northBottom + handTop) / 2, handTop - noteRoom - aboveRoom - 6 - trickCard.h * TRICK_HALF));

  // West and East: a column of backs down each side, its seat chip under it. Both stop above your hand,
  // however short the table, and start below North's row
  // small chips: West's and East's sit on the side edges just above their hands, under North's row. A hand's top
  // never moves (its cards go from the bottom), so a chip there stays right beside its hand all hand, dummy's too
  const edgeChipY = northRowBottom + 6;
  const sideStart = letters ? edgeChipY + chipHt + 6 : northRowBottom + 8;
  // (with small chips, the column hangs right under its chip)
  const colTop = short ? H * 0.24 : letters ? sideStart : Math.max(H * 0.24, sideStart);
  const sideH = short ? H * 0.42 : Math.max(backW + 12, Math.min(H * 0.42, chipFloor - 14 - colTop));
  // the chip goes just under the cards themselves: on a tall table the column of thirteen backs is far shorter than
  // the room kept for it, and a chip at the bottom of that room ends up nowhere near its hand
  const colH = Math.min(sideH, backW * (1 + 0.45 * 12));
  const sideChipLow = Math.min(colTop + sideH + 14, chipFloor);
  // a chip level with the trick would squeeze its cards smaller: it drops to just below the trick instead
  const tth = trickCard.h;
  const underCol = colTop + colH + 14;
  const levelWithTrick = underCol < cy + tth * TRICK_HALF + 4 && underCol + chipHt + 4 > cy - tth * TRICK_HALF;
  const sideChipTop = short ? colTop + sideH * 0.4 : letters ? edgeChipY : Math.min(levelWithTrick ? cy + tth * TRICK_HALF + 8 : underCol, sideChipLow);
  // a face-up side hand (dummy at West or East) starts below North's cards and North's chip, so none of them
  // overlap: on a phone the chip reaches far enough across to cover the side hand's first card
  const sideTop = short ? H * 0.1 : Math.max(H * 0.1, nTop + (o.faceUpN ? dH : small.h * 0.8) + 8, northChipY + chipHt + 6, letters ? sideStart : 0);
  const sideMaxH = colTop + sideH + 4 - sideTop;
  // a face-up side hand may run on down to just above where its chip may go lowest, so its cards are as big as the
  // height allows; the trick never comes over to its side of the table, so nothing there is in the way
  // (with its chip above it, down to just above your hand)
  const sideMaxUp = short ? sideMaxH : Math.max(sideMaxH, (letters ? handTop - 6 : chipFloor - 10) - sideTop);

  /** the regions that must never overlap, for the layout test */
  const regions = short
    ? null
    : {
        northRow: { x: 12, y: nTop, w: W - 24, h: northRowBottom - nTop },
        westColumn: { x: 12, y: colTop, w: colW, h: colH },
        eastColumn: { x: W - 12 - small.h * 0.75, y: colTop, w: small.h * 0.75, h: colH },
        westChip: { x: chipX, y: sideChipTop, w: chipW, h: chipHt },
        eastChip: { x: W - chipX - chipW, y: sideChipTop, w: chipW, h: chipHt },
        southChip: { x: W / 2 - southW / 2, y: southChipTop, w: southW, h: chipHt },
        southHand: { x: 12, y: fanTop, w: W - 24, h: sFanH },
        northChip: { x: W / 2 - chipW / 2, y: northChipY, w: chipW, h: chipHt },
        // the trumps pill above dummy's row (when dummy is down)
        ...(pill ? { trumpPill: { x: 14, y: pillTop, w: TRUMP_PILL_W, h: TRUMP_PILL_H } } : {}),
        ...(aboveRoom ? { aboveHand: { x: 12, y: handTop - aboveRoom, w: W - 24, h: aboveRoom } } : {}),
      };

  const trickTop = northBottom;
  const trickBottom = handTop - noteRoom - aboveRoom;
  const base = { W, short, twoRows, chipHt, chipFloor, sideMaxUp, chipX, southChipTop, trickTop, trickBottom, letters, chipW, northChipY, big, small, bottom, nTop, trumpSize, sFanH, pill, pillTop, cornerTile, dummyMaxW, dW, dH, chipH, northBottom, fanTop, handTop, noteRoom, aboveRoom, avail, trickCard, cy, colTop, sideH, sideChipTop, sideChipLow, sideTop, sideMaxH };
  // with backs down both sides, as the layout test checks it
  const trick = trickPlace(base, small.h * 0.75 + 24, W - (small.h * 0.75 + 24));
  const card = (s: 'N' | 'E' | 'S' | 'W'): Rect => ({ ...trick.pos[s], w: trick.tw, h: trick.th });
  return { ...base, regions: regions && { ...regions, trickN: card('N'), trickE: card('E'), trickS: card('S'), trickW: card('W') } };
}

/**
 * Where the four cards of a trick lie. `leftEdge` and `rightEdge` are where the side hands end. The trick sits
 * in the middle of the table; only when a side hand would touch it (a narrow phone with dummy at the side) does it
 * move over, and only as far as it must. Where a card would land on West's or East's name chip (a short table),
 * the trick keeps clear of the chips too, its cards a little smaller if that's what it takes. `chipTops` gives
 * where each side's chip really sits, when that differs from the table's usual place (dummy face up at the side
 * puts its chip just under its last row).
 */
export function trickPlace(m: { W: number; short: boolean; chipHt?: number; chipX?: number; trickCard: { w: number; h: number }; cy: number; sideChipTop: number; chipW?: number; northChipY?: number; trickTop?: number; trickBottom?: number }, leftEdge: number, rightEdge: number, chipTops?: { W: number; E: number }) {
  const chipW = m.chipW ?? SEAT_CHIP_W;
  const chipHt = m.chipHt ?? SEAT_CHIP_H;
  const { W } = m;
  const top = m.trickTop ?? -Infinity;
  const bottom = m.trickBottom ?? Infinity;
  const place = (want: number, l: number, r: number, cy = m.cy) => {
    // the felt the trick may use above and below its middle
    const reach = Math.min(cy - top, bottom - cy);
    // the cross, or the column where that gives bigger cards: each must fit between the side hands and in the
    // felt's height, and its cards get smaller rather than overlap
    const crossW = Math.min(want, (r - l) / (2 * TRICK_SPREAD), reach / TRICK_HALF / 1.4);
    const tallW = Math.min(want, (r - l) / (2 + TRICK_TALL_GAP), reach / TRICK_TALL_HALF / 1.4);
    const tall = tallW > crossW + 0.5;
    const tw = tall ? tallW : crossW;
    const th = tw * 1.4;
    const half = tall ? tw * (1 + TRICK_TALL_GAP / 2) : tw * TRICK_SPREAD;
    const tcx = Math.min(Math.max(W / 2, l + half), r - half);
    const spread = tall ? 1 + TRICK_TALL_GAP / 2 : TRICK_SPREAD;
    const pos = tall
      ? {
          N: { x: tcx - tw / 2, y: cy - th * TRICK_TALL_HALF },
          S: { x: tcx - tw / 2, y: cy + th * (TRICK_TALL_HALF - 1) },
          W: { x: tcx - tw * spread, y: cy - th * 0.5 },
          E: { x: tcx + tw * (spread - 1), y: cy - th * 0.5 },
        }
      : {
          N: { x: tcx - tw / 2, y: cy - th * TRICK_HALF },
          S: { x: tcx - tw / 2, y: cy + th * (TRICK_HALF - 1) },
          W: { x: tcx - tw * spread, y: cy - th * 0.5 },
          E: { x: tcx + tw * (spread - 1), y: cy - th * 0.5 },
        };
    return { tw, th, tcx, spread, tall, pos };
  };
  const full = place(m.trickCard.w, leftEdge, rightEdge);
  if (m.short) return full;
  // a played card lies a little turned, so its corner reaches past its box: test with a margin around each card
  const chips: Rect[] = [
    { x: m.chipX ?? 12, y: chipTops?.W ?? m.sideChipTop, w: chipW, h: chipHt },
    { x: W - (m.chipX ?? 12) - chipW, y: chipTops?.E ?? m.sideChipTop, w: chipW, h: chipHt },
  ];
  // North's chip, under its row: the trick's room starts below it, but a bigger card must not reach up into it
  const north: Rect | null = m.northChipY !== undefined ? { x: W / 2 - chipW / 2, y: m.northChipY, w: chipW, h: chipHt } : null;
  const pad = 6;
  const clear = (t: ReturnType<typeof place>) =>
    !Object.values(t.pos).some((p) => chips.some((ch) => overlaps({ x: p.x - pad, y: p.y - pad, w: t.tw + 2 * pad, h: t.th + 2 * pad }, ch)) || (north && overlaps({ ...p, w: t.tw, h: t.th }, north)));
  // the trick first moves up or down in its felt to clear the chips; only then do its cards give up size, as little
  // as it takes, down to three quarters of their size
  const fit = place(m.trickCard.w, leftEdge, rightEdge).tw;
  for (let tw = fit; tw >= Math.max(24, fit * 0.75); tw -= 1) {
    for (let d = 0; d <= 80; d += 4) {
      for (const cy of d ? [m.cy - d, m.cy + d] : [m.cy]) {
        const t = place(tw, leftEdge, rightEdge, cy);
        // moving must not cost size: a trick pushed against the top or bottom of its felt comes out smaller
        if (t.tw >= place(tw, leftEdge, rightEdge).tw - 0.01 && clear(t)) return t;
      }
    }
  }
  // otherwise the cross has to fit between the chips themselves: its cards shrink to fit
  const l = Math.max(leftEdge, 12 + chipW + 14);
  const r = Math.min(rightEdge, W - 12 - chipW - 14);
  return place(m.trickCard.w, l, r);
}

export const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
