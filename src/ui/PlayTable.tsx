/**
 * The table you play a hand on (against the computer, and with friends). Laid out by playLayout: one card size for
 * your hand, North's dummy and the trick, as big as the table allows and fixed for the whole hand; a hand you can't
 * see is a few backs under its name; every name sits on the felt's edge beside its own cards; the trick has its own
 * place in the middle, where any message shows while no card is out.
 *
 * Lessons and the hand review keep GameTable, which also lays out calls and notes on the table.
 */
import { memo, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, RadialGradient, Rect as SvgRect, Stop } from 'react-native-svg';
import { useTheme } from './theme';
import { FELT_RADIUS } from './Felt';
import { type Card, type Seat, suitCards, cardId } from '../engine/cards';
import { t } from '../i18n';
import { ARC, BLEED, STEP, SUIT_GAP, playLayout } from './playLayout';
import { type Box, CardBack, FAN_ORDER, FanCard, type GameTableProps, SeatChip, TRUMP_ORDER, TrickCard, sameTable } from './GameTable';

const SIDES = ['E', 'W'] as const;
/** where two trick cards overlap (North's and yours), yours lies on top, so North's corner shows above it */
const TRICK_Z: Record<Seat, number> = { N: 20, W: 21, E: 21, S: 22 };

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
      const suits = FAN_ORDER.map((x) => suitCards(p.hands[s], x).length).filter(Boolean);
      shape[s] = { suits: Math.max(1, suits.length), longest: Math.max(1, ...suits), total: n, n };
    } else was.n = n;
  }

  if (!box) return <View onLayout={onLayout} style={{ flex: 1, backgroundColor: c.table, borderRadius: FELT_RADIUS }} />;
  const W = box.w;
  const H = box.h;
  const m = playLayout({ W, H, up: { N: up('N'), E: up('E'), W: up('W') }, side: { E: shape.E, W: shape.W }, bottomInset: p.bottomInset });

  const mine = (seat: Seat) => !!p.onCard && p.active === seat;
  /** a row of cards across the table (your hand, North's dummy), suits a little apart, as wide as the table allows */
  const row = (seat: 'N' | 'S', cs: Card[], top: number, arc: boolean) => {
    const list = sorted(cs);
    const n = list.length;
    const cw = m.cw;
    const ch = m.ch;
    const gap = cw * SUIT_GAP;
    const breaks = list.filter((cd, i) => i > 0 && cd.suit !== list[i - 1].suit).length;
    // the cards keep their size; as they are played the row opens up, to at most a little over half a card apart
    const step = n > 1 ? Math.max(cw * STEP, Math.min(cw * 0.62, (m.rowMaxW - cw - breaks * gap) / (n - 1))) : 0;
    const xs: number[] = [];
    list.forEach((cd, i) => xs.push(i === 0 ? 0 : xs[i - 1] + step + (cd.suit !== list[i - 1].suit ? gap : 0)));
    const start = W / 2 - (cw + (xs[n - 1] ?? 0)) / 2;
    const live = mine(seat);
    // when only some cards can be played, those rise out of the hand
    const mixed = live && !!p.isLegal && list.some((cd) => !p.isLegal!(seat, cd));
    return list.map((cd, i) => {
      const k = n > 1 ? (i - (n - 1) / 2) / ((n - 1) / 2) : 0;
      const x = start + xs[i];
      const y = top + (arc ? k * k * ch * ARC : 0);
      const rot = arc ? k * 6 : 0;
      const legal = p.isLegal ? p.isLegal(seat, cd) : true;
      const raised = mixed && legal;
      seen.set(cardId(cd), { x, y: y - (raised ? ch * 0.12 : 0), w: cw, rot });
      return (
        <FanCard key={cardId(cd)} card={cd} seat={seat} x={x} y={y} rot={rot} w={cw} h={ch} z={i} dim={live && !legal} raised={raised} onPick={live && legal ? pick : undefined} />
      );
    });
  };
  /** a face-up West or East: one row per suit (or two suits to a row), each overlapping the one above */
  const sideRows = (seat: 'E' | 'W') => {
    const L = m.side[seat];
    if (!L) return null;
    const rows = order.map((s) => suitCards(p.hands[seat], s)).filter((r) => r.length);
    const live = mine(seat);
    // one line per suit, or the whole hand in one row with a little gap between suits; West's lines start at its edge
    // of the table, East's end at its edge
    const lines = L.row ? [rows.flat()] : rows;
    const gap = L.cw * 0.12;
    let z = 0;
    return lines.flatMap((r, i) => {
      const xs: number[] = [];
      let x = 0;
      r.forEach((cd, k) => {
        if (k > 0) x += L.dx + (r[k - 1].suit !== cd.suit ? gap : 0);
        xs.push(x);
      });
      const lineW = (xs[xs.length - 1] ?? 0) + L.cw;
      const x0 = seat === 'W' ? L.x : L.x + L.w - lineW;
      const y = L.y + i * L.dy;
      return r.map((cd, k) => {
        const cx = x0 + xs[k];
        seen.set(cardId(cd), { x: cx, y, w: L.cw, rot: 0 });
        const legal = p.isLegal ? p.isLegal(seat, cd) : true;
        return <FanCard key={cardId(cd)} card={cd} seat={seat} x={cx} y={y} rot={0} w={L.cw} h={L.ch} z={z++} dim={live && !legal} onPick={live && legal ? pick : undefined} />;
      });
    });
  };
  /** a hand you can't see: a few backs, fanned across (North) or down the side (West, East) */
  const pod = (seat: 'N' | 'E' | 'W') => {
    const r = m.pods[seat];
    const n = p.hands[seat].length;
    if (!r || !n) return null;
    const k = Math.min(n, seat === 'N' ? 6 : 4);
    const across = seat === 'N';
    const x0 = across ? W / 2 - (m.bw + (k - 1) * m.backStep) / 2 : r.x;
    return (
      <View key={`pod-${seat}`} accessible accessibilityRole="image" accessibilityLabel={t('table.hiddenCards', { n })} style={{ position: 'absolute', left: 0, top: 0 }}>
        {Array.from({ length: k }).map((_, i) => (
          <View key={i} style={{ position: 'absolute', left: x0 + (across ? i * m.backStep : 0), top: r.y + (across ? 0 : i * m.backStep) }}>
            <CardBack w={m.bw} h={m.bh} />
          </View>
        ))}
      </View>
    );
  };
  /** where a card comes from when it wasn't in sight: the seat's backs, or its edge of the table */
  const origin = (seat: Seat): Box => {
    const r = seat === 'S' ? null : m.pods[seat];
    if (r) return { x: r.x, y: r.y, w: m.bw };
    const at: Record<Seat, Box> = {
      N: { x: W / 2 - m.tw / 2, y: -m.th * 0.6, w: m.tw * 0.8 },
      S: { x: W / 2 - m.tw / 2, y: H - m.th * 0.6, w: m.tw },
      W: { x: -m.tw * 0.6, y: H / 2 - m.th / 2, w: m.tw * 0.8 },
      E: { x: W - m.tw * 0.4, y: H / 2 - m.th / 2, w: m.tw * 0.8 },
    };
    return at[seat];
  };
  // a won trick gathers onto the winning card and fades there, never across a hand
  const sweepTo = p.winner && p.trick.length === 4 && !p.keepTrick ? m.pos[p.winner] : null;
  const chip = (seat: Seat) => ({ letter: seat !== 'S', compact: true, label: p.seats[seat].name, testID: `seat-${seat}` });

  return (
    <View style={{ flex: 1 }}>
      <View onLayout={onLayout} style={{ flex: 1, backgroundColor: c.table, overflow: 'hidden', borderRadius: FELT_RADIUS }}>
        <Felt vignette={p.vignette} />
        {p.faceUp.N ? row('N', p.hands.N, m.northTop, false) : pod('N')}
        {SIDES.map((s) => (p.faceUp[s] ? <View key={`side-${s}`} style={{ position: 'absolute', left: 0, top: 0 }}>{sideRows(s)}</View> : pod(s)))}
        {p.faceUp.S !== false ? row('S', p.hands.S, m.handTop, true) : null}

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
            w={m.tw}
            h={m.th}
            z={TRICK_Z[x.seat]}
            sweep={sweepTo}
            ring={p.winner === x.seat ? c.cardBack : undefined}
          />
        ))}
      </View>
      {/* each seat's name on the felt's edge beside its own cards */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, zIndex: 70 }}>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: m.chips.N.y, alignItems: 'center' }}>
          <SeatChip info={p.seats.N} turn={p.turn === 'N'} {...chip('N')} />
        </View>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: m.chips.W.x, top: m.chips.W.y }}>
          <SeatChip info={p.seats.W} turn={p.turn === 'W'} {...chip('W')} />
        </View>
        <View pointerEvents="box-none" style={{ position: 'absolute', right: -BLEED, top: m.chips.E.y }}>
          <SeatChip info={p.seats.E} turn={p.turn === 'E'} {...chip('E')} />
        </View>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: m.chips.S.y, alignItems: 'center' }}>
          <SeatChip info={p.seats.S} turn={p.turn === 'S'} {...chip('S')} />
        </View>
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
