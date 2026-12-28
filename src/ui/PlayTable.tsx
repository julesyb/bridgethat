/**
 * The table you play a hand on (against the computer, and with friends), laid out by playLayout: one card size for
 * the whole hand, three bands (North, the trick, your hand), flat upright cards and a trick in the shape of a cross.
 * A hand you can't see is its name chip with a small fan of backs; an opponent's face-up hand is its cards, a line to a
 * suit, on its own side.
 *
 * Lessons and the hand review keep GameTable, which also lays out calls and notes on the table.
 */
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, RadialGradient, Rect as SvgRect, Stop } from 'react-native-svg';
import { useTheme } from './theme';
import { FELT_RADIUS } from './Felt';
import { type Card, type Seat, suitCards, cardId } from '../engine/cards';
import { t } from '../i18n';
import { BACKS, BACK_STEP, CHIP_MAX_W, ONE_ROW_STEP, STEP, STEP2_MIN, SUIT_GAP, playLayout, splitRows } from './playLayout';
import { type Box, CardBack, FAN_ORDER, FanCard, type GameTableProps, SeatChip, TRUMP_ORDER, TrickCard, sameTable } from './GameTable';

const SIDES = ['E', 'W'] as const;
/** where North's and your trick cards overlap, yours lies on top, so North's corner shows above it */
const TRICK_Z: Record<Seat, number> = { N: 20, W: 21, E: 21, S: 22 };
/** a compact chip's width for a name: its padding, the name, and the small tricks card */
const chipWidth = (name: string) => Math.min(CHIP_MAX_W, 13 + name.length * 8.4 + 6 + 20 + 8);

export const PlayTable = memo(function PlayTable(p: GameTableProps) {
  const c = useTheme();
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setBox((b) => (b && b.w === w && b.h === h ? b : { w, h }));
  };
  /** where each card last sat, in table coordinates, so a played card leaves from there */
  const seen = useRef(new Map<string, Box>()).current;
  /** a face-up West's or East's suits and longest suit when the hand began, so its cards keep one size */
  const shape = useRef<Partial<Record<'E' | 'W', { suits: number; longest: number; total: number; n: number }>>>({}).current;
  const onCard = useRef(p.onCard);
  useLayoutEffect(() => {
    onCard.current = p.onCard;
  });
  const pick = useCallback((seat: Seat, cd: Card) => onCard.current?.(seat, cd), []);

  const order = (p.trump && TRUMP_ORDER[p.trump]) || FAN_ORDER;
  const sorted = (cs: Card[]) => order.flatMap((s) => suitCards(cs, s));
  // a seat counts as face up for the layout from the first card if it is dummy, so nothing moves when dummy goes down
  const holds = (s: Seat) => p.hands[s].length > 0 || p.trick.some((x) => x.seat === s);
  const up = (s: Seat) => s === p.dummy || (!!p.faceUp[s] && holds(s));
  for (const s of SIDES) {
    const n = p.hands[s].length;
    const was = shape[s];
    // a new deal starts afresh; otherwise the shape it began with holds
    if (!was || n === 13 || n > was.n) {
      const lens = FAN_ORDER.map((x) => suitCards(p.hands[s], x).length).filter(Boolean);
      shape[s] = { suits: Math.max(1, lens.length), longest: Math.max(1, ...lens), total: n, n };
    }
    else was.n = n;
  }

  // the layout depends only on these, so it is worked out again only when one of them changes
  const key = [box?.w, box?.h, up('N'), up('E'), up('W'), shape.E?.suits, shape.E?.longest, shape.E?.total, shape.W?.suits, shape.W?.longest, shape.W?.total, p.seats.N.name, p.seats.E.name, p.seats.S.name, p.seats.W.name, p.bottomInset].join('|');
  const m = useMemo(
    () =>
      box
        ? playLayout({
            W: box.w,
            H: box.h,
            up: { N: up('N'), E: up('E'), W: up('W') },
            side: { E: shape.E, W: shape.W },
            chipW: { N: chipWidth(p.seats.N.name), E: chipWidth(p.seats.E.name), S: chipWidth(p.seats.S.name), W: chipWidth(p.seats.W.name) },
            bottomInset: p.bottomInset,
          })
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  if (!box || !m) return <View onLayout={onLayout} style={{ flex: 1, backgroundColor: c.table, borderRadius: FELT_RADIUS }} />;
  const W = box.w;

  const mine = (seat: Seat) => !!p.onCard && p.active === seat;
  /** a flat row of cards across the table (your hand, North's), suits a little apart */
  const row = (seat: 'N' | 'S', cs: Card[], top: number) => {
    const list = sorted(cs);
    const cw = m.cw;
    const ch = m.ch;
    const gap = cw * SUIT_GAP;
    const breaksIn = (r: Card[]) => r.filter((cd, i) => i > 0 && cd.suit !== r[i - 1].suit).length;
    /** how wide a line of cards is at a given step */
    const widthAt = (r: Card[], step: number) => cw + step * Math.max(0, r.length - 1) + breaksIn(r) * gap;
    // a full hand on a narrow table lies in two rows; once it fits in one with enough of each card showing, one row
    const lines = m.two && widthAt(list, cw * ONE_ROW_STEP) > m.rowMaxW ? splitRows(list, (r) => widthAt(r, cw * STEP2_MIN) <= m.rowMaxW) : [list];
    const live = mine(seat);
    // when only some cards can be played, those rise out of the hand
    const mixed = live && !!p.isLegal && list.some((cd) => !p.isLegal!(seat, cd));
    // one row in a two-row place sits in the middle of it
    const y0 = lines.length === 1 ? top + m.rowDy / 2 : top;
    let z = 0;
    // the cards keep their size; as they are played the rows open up, to at most a little over half a card apart.
    // every row takes the same step and starts at the same left edge, so two rows line up as one block
    const least = lines.length > 1 ? STEP2_MIN : STEP;
    const step = Math.max(cw * least, Math.min(cw * 0.62, ...lines.filter((r) => r.length > 1).map((r) => (m.rowMaxW - cw - breaksIn(r) * gap) / (r.length - 1))));
    const rowXs = lines.map((r) => {
      const xs: number[] = [];
      r.forEach((cd, i) => xs.push(i === 0 ? 0 : xs[i - 1] + step + (cd.suit !== r[i - 1].suit ? gap : 0)));
      return xs;
    });
    const start = W / 2 - Math.max(...rowXs.map((xs) => cw + (xs[xs.length - 1] ?? 0))) / 2;
    return lines.flatMap((r, li) => {
      const xs = rowXs[li];
      const y = y0 + li * m.rowDy;
      return r.map((cd, i) => {
        const x = start + xs[i];
        const legal = p.isLegal ? p.isLegal(seat, cd) : true;
        // the lower row never rises, so it never covers the corners of the row above; the dimmed cards show what can't go
        const still = li > 0;
        const raised = mixed && legal && !still;
        seen.set(cardId(cd), { x, y: y - (raised ? ch * 0.12 : 0), w: cw, rot: 0 });
        return <FanCard key={cardId(cd)} card={cd} seat={seat} x={x} y={y} rot={0} w={cw} h={ch} z={z++} dim={live && !legal} raised={raised} still={still} onPick={live && legal ? pick : undefined} />;
      });
    });
  };
  /** a face-up West or East (an opponent's dummy): a line of cards to a suit, each line over the one above */
  const sideCards = (seat: 'E' | 'W') => {
    const L = m.side[seat];
    if (!L) return null;
    const live = mine(seat);
    const suits = order.map((s) => suitCards(p.hands[seat], s)).filter((r) => r.length);
    // a line to a suit, or the whole hand in one row with a little gap between suits
    const lines = L.row ? [suits.flat()] : suits;
    const gap = L.cw * SUIT_GAP;
    let z = 0;
    const offsets = lines.map((r) => {
      const xs: number[] = [];
      r.forEach((cd, k) => xs.push(k === 0 ? 0 : xs[k - 1] + L.dx + (cd.suit !== r[k - 1].suit ? gap : 0)));
      return xs;
    });
    // every line starts at the block's left, so the hand reads as one neat block; East's block keeps to East's edge
    // as its cards are played, West's to West's
    const blockW = Math.max(...offsets.map((xs) => (xs[xs.length - 1] ?? 0) + L.cw));
    const left = seat === 'E' ? L.x + L.w - blockW : L.x;
    return lines.flatMap((r, i) => {
      const xs = offsets[i];
      const y = L.y + i * L.dy;
      return r.map((cd, k) => {
        const x = left + xs[k];
        seen.set(cardId(cd), { x, y, w: L.cw, rot: 0 });
        const legal = p.isLegal ? p.isLegal(seat, cd) : true;
        return <FanCard key={cardId(cd)} card={cd} seat={seat} x={x} y={y} rot={0} w={L.cw} h={L.ch} z={z++} dim={live && !legal} onPick={live && legal ? pick : undefined} />;
      });
    });
  };
  /** a hand you can't see: a small fan of backs under its name */
  const pod = (seat: 'N' | 'E' | 'W') => {
    const r = m.pods[seat];
    const n = p.hands[seat].length;
    if (!r || !n) return null;
    const k = Math.min(n, BACKS);
    const step = m.bw * BACK_STEP;
    // the fan keeps to its own edge: West's from the left, East's from the right, North's from the middle
    const x0 = seat === 'E' ? r.x + r.w - (m.bw + (k - 1) * step) : seat === 'N' ? r.x + (r.w - (m.bw + (k - 1) * step)) / 2 : r.x;
    return (
      <View key={`pod-${seat}`} accessible accessibilityRole="image" accessibilityLabel={t('table.hiddenCards', { n })} style={{ position: 'absolute', left: 0, top: 0 }}>
        {Array.from({ length: k }).map((_, i) => (
          <View key={i} style={{ position: 'absolute', left: x0 + i * step, top: r.y }}>
            <CardBack w={m.bw} h={m.bh} />
          </View>
        ))}
      </View>
    );
  };
  /** where a card comes from when it wasn't in sight: the seat's name chip */
  const origin = (seat: Seat): Box => {
    const r = seat === 'S' ? null : m.pods[seat];
    if (r) return { x: r.x, y: r.y, w: m.bw, rot: 0 };
    const ch = m.chips[seat];
    return { x: ch.x + ch.w / 2 - m.cw * 0.3, y: ch.y, w: m.cw * 0.6, rot: 0 };
  };
  // a won trick gathers onto the winning card and fades there, never across a hand
  const sweepTo = p.winner && p.trick.length === 4 && !p.keepTrick ? m.pos[p.winner] : null;
  const chip = (seat: Seat) => ({ compact: true, label: p.seats[seat].name, testID: `seat-${seat}` });

  return (
    <View style={{ flex: 1 }}>
      <View onLayout={onLayout} style={{ flex: 1, backgroundColor: c.table, overflow: 'hidden', borderRadius: FELT_RADIUS }}>
        <Felt vignette={p.vignette} />
        {p.faceUp.N ? row('N', p.hands.N, m.northTop) : pod('N')}
        {SIDES.map((s) => (p.faceUp[s] ? <View key={`side-${s}`} style={{ position: 'absolute', left: 0, top: 0 }}>{sideCards(s)}</View> : pod(s)))}
        {p.faceUp.S !== false ? row('S', p.hands.S, m.handTop) : null}

        {p.trick.length === 0 && p.center ? (
          <View pointerEvents="box-none" style={{ position: 'absolute', left: m.msg.x, top: m.msg.y, width: m.msg.w, height: m.msg.h, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {p.center}
          </View>
        ) : null}

        {p.trick.map((x) => (
          <TrickCard
            key={`${x.seat}-${cardId(x.card)}`}
            card={x.card}
            seat={x.seat}
            from={seen.get(cardId(x.card)) ?? origin(x.seat)}
            to={m.pos[x.seat]}
            w={m.cw}
            h={m.ch}
            z={TRICK_Z[x.seat]}
            angle={0}
            sweep={sweepTo}
            ring={p.winner === x.seat ? c.cardBack : undefined}
          />
        ))}

        {/* each seat's name, on the felt by its own cards */}
        {(['N', 'W', 'E', 'S'] as const).map((s) => {
          const r = m.chips[s];
          // a chip keeps to the room the layout gave it: West's from its left, East's and a chip beside a row from
          // its right, North's and yours centred over the middle
          const beside = (s === 'N' || s === 'S') && Math.abs(r.x + r.w / 2 - W / 2) > 1;
          return (
            <View key={`chip-${s}`} pointerEvents="box-none" style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, zIndex: 70, alignItems: s === 'W' ? 'flex-start' : s === 'E' || beside ? 'flex-end' : 'center' }}>
              <SeatChip info={p.seats[s]} turn={p.turn === s} {...chip(s)} />
            </View>
          );
        })}
      </View>
    </View>
  );
}, sameTable);

/** the felt: a soft light in the middle of the table, falling off to the edges */
function Felt({ vignette }: { vignette?: boolean }) {
  return (
    <Svg pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="pfelt" cx="50" cy="50" r="72" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.14} />
          <Stop offset="0.62" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="pedge" cx="50" cy="50" r="75" gradientUnits="userSpaceOnUse">
          <Stop offset="0.45" stopColor="#000000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.26} />
        </RadialGradient>
      </Defs>
      <SvgRect x="0" y="0" width="100" height="100" fill="url(#pfelt)" />
      {vignette ? <SvgRect x="0" y="0" width="100" height="100" fill="url(#pedge)" /> : null}
    </Svg>
  );
}
