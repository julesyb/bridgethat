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
/** room kept for a chip across: most names are short, and a long one is cut to fit by the chip itself */
export const SEAT_CHIP_W = 112;
/** the play screen's strip above your hand: one row holding a short tip, Claim and Undo */
export const ABOVE_ROOM = 56;
/** the most the word under the trumps tile may take across */
export const TRUMP_LABEL_W = 68;
/** the trumps pill beside North's name, when dummy is down: the suit tile and the word Trumps */
export const TRUMP_PILL_W = 108;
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
  // a phone held sideways gives the hands more of the height; tablets and desktops let cards grow larger
  const big = fit(6.2, short ? 3.8 : 5.4, bigScreen ? 140 : 110);
  const small = fit(9.5, short ? 5 : 7.5, bigScreen ? 92 : 72);
  const bottom = 12 + (o.bottomInset ?? 0);

  const nTop = 14;
  const trumpSize = Math.round(Math.max(44, Math.min(64, W * 0.06)));
  const sFanH = big.h * 1.26;

  // dummy's size comes first (a share of the height), then the trick fits in the space left.
  // On a tall screen with dummy down, the trumps tile leaves the top corner and becomes a small pill beside
  // North's name, so dummy's row has the full width of the table and its cards can be as big as your own
  const pill = !short && o.trumpTile && o.faceUpN;
  const dummyMaxW = short ? W - 2 * (14 + trumpSize + 8 + 110) : W - 24;
  // 13 cards with three suit gaps, each showing a third of its width (rank and suit clear), need about 5.8 card widths
  const dW = Math.max(36, Math.min(big.w, (H * (short ? 0.21 : 0.18)) / 1.4, short ? Infinity : dummyMaxW / 5.8));
  const dH = dW * 1.4;
  // sideways, the seat chips sit beside the hands instead of under or over them
  const chipH = short ? 0 : 44;
  const northRowBottom = nTop + (o.faceUpN ? dH * 1.18 : small.h * 0.8);
  const northBottom = northRowBottom + chipH;
  // the top of your hand's fan (the strip above the cards is where a playable card rises to)
  const fanTop = H - bottom - sFanH;
  const handTop = fanTop - (short ? 0 : 40);
  // a lesson note shown with a trick out sits between the trick and your hand, so the trick gives it room
  const noteRoom = o.noteWithTrick && !short ? 130 : 0;
  const aboveRoom = short || H < ABOVE_MIN_H ? 0 : (o.aboveRoom ?? 0);
  // the trick takes the room between North and your hand, never more: on a short table its cards get smaller
  const avail = Math.max(48, handTop - northBottom - noteRoom - aboveRoom);
  const tFit = fit(6.5, 5, bigScreen ? 128 : 100);
  const trickW = Math.min(tFit.w, avail / 2.3 / 1.4);
  const trickCard = { w: trickW, h: trickW * 1.4 };
  const cy = northBottom + avail / 2;

  // West and East: a column of backs down each side, its seat chip under it. Both stop above your hand,
  // however short the table, and start below North's row
  const backW = small.w * 0.75; // a back lies sideways, so this is its height in the column
  const colW = small.h * 0.75;
  // the lowest a side chip may start: just above your hand, or above your own chip too where a narrow table
  // puts them side by side
  const southChipTop = fanTop - 4 - SEAT_CHIP_H;
  const besideSouth = 12 + SEAT_CHIP_W + 6 > W / 2 - SEAT_CHIP_W / 2;
  const chipFloor = Math.min(besideSouth ? southChipTop - 6 - SEAT_CHIP_H : fanTop - SEAT_CHIP_H - 6, aboveRoom ? handTop - aboveRoom - SEAT_CHIP_H - 6 : Infinity);
  // the pill sits level with North's chip and just beside it, on the side away from a face-up West: the suit tile
  // and the word Trumps. Where the word would reach over West's column, the column starts below the pill if the
  // table is tall enough, and otherwise the pill is the suit tile alone, clear of the column
  const pillTop = northRowBottom + 6;
  const pillRight = W / 2 - SEAT_CHIP_W / 2 - 8;
  const fitsBeside = (w: number) => pillRight - w >= 12 + colW + 6;
  const roomBelow = chipFloor - 14 - (pillTop + SEAT_CHIP_H + 8) >= backW + 12;
  const pillW = fitsBeside(TRUMP_PILL_W) || roomBelow ? TRUMP_PILL_W : SEAT_CHIP_H;
  const sideStart = pill && !fitsBeside(pillW) ? pillTop + SEAT_CHIP_H + 8 : northRowBottom + 8;
  const colTop = short ? H * 0.24 : Math.max(H * 0.24, sideStart);
  const sideH = short ? H * 0.42 : Math.max(backW + 12, Math.min(H * 0.42, chipFloor - 14 - colTop));
  const sideChipTop = short ? colTop + sideH * 0.4 : Math.min(colTop + sideH + 14, chipFloor);
  // a face-up side hand starts below North's cards, so the two never overlap
  const sideTop = short ? H * 0.1 : Math.max(H * 0.1, pill ? sideStart : nTop + (o.faceUpN ? dH : small.h * 0.8) + 8);
  const sideMaxH = colTop + sideH + 4 - sideTop;

  /** the regions that must never overlap, for the layout test */
  const regions = short
    ? null
    : {
        northRow: { x: 12, y: nTop, w: W - 24, h: northRowBottom - nTop },
        westColumn: { x: 12, y: colTop, w: colW, h: sideH },
        eastColumn: { x: W - 12 - small.h * 0.75, y: colTop, w: small.h * 0.75, h: sideH },
        westChip: { x: 12, y: sideChipTop, w: SEAT_CHIP_W, h: SEAT_CHIP_H },
        eastChip: { x: W - 12 - SEAT_CHIP_W, y: sideChipTop, w: SEAT_CHIP_W, h: SEAT_CHIP_H },
        southChip: { x: W / 2 - SEAT_CHIP_W / 2, y: southChipTop, w: SEAT_CHIP_W, h: SEAT_CHIP_H },
        southHand: { x: 12, y: fanTop, w: W - 24, h: sFanH },
        northChip: { x: W / 2 - SEAT_CHIP_W / 2, y: northRowBottom + 6, w: SEAT_CHIP_W, h: SEAT_CHIP_H },
        // the trumps pill beside North's name (when dummy is down)
        ...(pill ? { trumpPill: { x: pillRight - pillW, y: pillTop, w: pillW, h: SEAT_CHIP_H } } : {}),
        ...(aboveRoom ? { aboveHand: { x: 12, y: handTop - aboveRoom, w: W - 24, h: aboveRoom } } : {}),
      };

  const base = { W, short, big, small, bottom, nTop, trumpSize, sFanH, pill, pillTop, pillW, pillRight, dummyMaxW, dW, dH, chipH, northBottom, fanTop, handTop, noteRoom, aboveRoom, avail, trickCard, cy, colTop, sideH, sideChipTop, sideTop, sideMaxH };
  // with backs down both sides, as the layout test checks it
  const trick = trickPlace(base, small.h * 0.75 + 24, W - (small.h * 0.75 + 24));
  const card = (s: 'N' | 'E' | 'S' | 'W'): Rect => ({ ...trick.pos[s], w: trick.tw, h: trick.th });
  return { ...base, regions: regions && { ...regions, trickN: card('N'), trickE: card('E'), trickS: card('S'), trickW: card('W') } };
}

/**
 * Where the four cards of a trick lie. `leftEdge` and `rightEdge` are where the side hands end. The trick sits
 * in the middle of the table; only when a side hand would touch it (a narrow phone with dummy at the side) does it
 * move over, and only as far as it must. Where West's and East's name chips sit level with the trick (a short
 * table), the trick keeps clear of them too, its cards a little smaller if that's what it takes.
 */
export function trickPlace(m: { W: number; short: boolean; trickCard: { w: number; h: number }; cy: number; sideChipTop: number }, leftEdge: number, rightEdge: number) {
  const { W, cy } = m;
  let tw = m.trickCard.w;
  const band = (th: number) => !m.short && m.sideChipTop < cy + th * 1.08 + 4 && m.sideChipTop + SEAT_CHIP_H + 4 > cy - th * 1.08;
  if (band(tw * 1.4)) {
    leftEdge = Math.max(leftEdge, 12 + SEAT_CHIP_W + 6);
    rightEdge = Math.min(rightEdge, W - 12 - SEAT_CHIP_W - 6);
    // the middle has to hold three cards across with a little overlap: shrink them to fit
    tw = Math.max(24, Math.min(tw, (rightEdge - leftEdge) / 2.3));
  }
  const th = tw * 1.4;
  const minHalf = tw * 1.15;
  const tcx = Math.min(Math.max(W / 2, leftEdge + minHalf), rightEdge - minHalf);
  const spread = Math.max(1.15, Math.min(1.7, Math.min(tcx - leftEdge, rightEdge - tcx) / tw));
  const pos = {
    N: { x: tcx - tw / 2, y: cy - th * 1.08 },
    S: { x: tcx - tw / 2, y: cy + th * 0.08 },
    W: { x: tcx - tw * spread, y: cy - th * 0.5 },
    E: { x: tcx + tw * (spread - 1), y: cy - th * 0.5 },
  };
  return { tw, th, tcx, spread, pos };
}

export const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
