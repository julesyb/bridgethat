/**
 * The full-screen card table for Play: you at the bottom with your hand fanned large,
 * partner (dummy) across the top, opponents' card backs down each side, name chips with tricks,
 * and the trick in the middle. Blue felt, our own card backs.
 */
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import { font, radius, size, useTheme } from './theme';
import { type Card, type Seat, SUIT_SYMBOL, isRed, rankLabel, suitCards, cardId } from '../engine/cards';

export interface SeatInfo {
  name: string;
  tricks?: number;
}

export interface GameTableProps {
  hands: Record<Seat, Card[]>;
  /** which hands are face up (yours always; dummy once the lead is made) */
  faceUp: Partial<Record<Seat, boolean>>;
  seats: Record<Seat, SeatInfo>;
  trick: { seat: Seat; card: Card }[];
  turn?: Seat | null;
  winner?: Seat | null;
  center?: ReactNode;
  onCard?: (seat: Seat, c: Card) => void;
  isLegal?: (seat: Seat, c: Card) => boolean;
  /** when it's this seat's turn, cards that can't be played are dimmed */
  active?: Seat | null;
  /** safe-area space below your hand */
  bottomInset?: number;
}

/** Suit order on a fanned hand alternates colors so suits are easy to tell apart. */
const FAN_ORDER = ['S', 'H', 'C', 'D'] as const;

function CardBack({ w, h, rotate }: { w: number; h: number; rotate?: boolean }) {
  const c = useTheme();
  return (
    <View style={{ width: rotate ? h : w, height: rotate ? w : h, borderRadius: 6, backgroundColor: c.cardBack, borderWidth: 2, borderColor: c.cardFace, padding: 3 }}>
      <View style={{ flex: 1, borderRadius: 3, borderWidth: 1.5, borderColor: c.cardBackPattern, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: c.cardBackPattern, fontSize: Math.min(w, h) * 0.35, lineHeight: Math.min(w, h) * 0.4 }}>{'♠'}</Text>
      </View>
    </View>
  );
}

export function PlayingCard({ card, w, h, onPress, dim, lift, ring }: { card: Card; w: number; h: number; onPress?: () => void; dim?: boolean; lift?: boolean; ring?: string }) {
  const c = useTheme();
  const red = isRed(card.suit);
  const ink = red ? c.heart : c.cardInk;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={cardId(card)}
      style={({ pressed }) => ({
        width: w,
        height: h,
        borderRadius: Math.max(6, w * 0.12),
        backgroundColor: c.cardFace,
        borderWidth: ring ? 3 : 1,
        borderColor: ring ?? 'rgba(20,26,43,0.18)',
        paddingTop: h * 0.05,
        paddingLeft: w * 0.1,
        opacity: dim ? 0.45 : 1,
        transform: [{ translateY: (pressed || lift) && onPress ? -h * 0.14 : 0 }],
      })}
    >
      <Text style={{ fontFamily: font.number, fontSize: card.rank === 10 ? w * 0.3 : w * 0.38, lineHeight: w * 0.42, letterSpacing: card.rank === 10 ? -1 : 0, color: ink }}>{rankLabel(card.rank)}</Text>
      <Text style={{ fontSize: w * 0.34, lineHeight: w * 0.38, color: ink }}>{SUIT_SYMBOL[card.suit]}</Text>
    </Pressable>
  );
}

/** A face-up hand on the side of the table (dummy, seen by a defender): suit rows on a small card. */
function SideHand({ cards }: { cards: Card[] }) {
  const c = useTheme();
  return (
    <View style={{ backgroundColor: c.cardFace, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 8, gap: 2 }}>
      {(['S', 'H', 'D', 'C'] as const).map((s) => (
        <Text key={s} style={{ fontFamily: font.number, fontSize: size.small, color: isRed(s) ? c.heart : c.cardInk }}>
          {SUIT_SYMBOL[s]} {suitCards(cards, s).map((x) => rankLabel(x.rank)).join(' ') || '\u2014'}
        </Text>
      ))}
    </View>
  );
}

function SeatChip({ info, turn, won }: { info: SeatInfo; turn?: boolean; won?: boolean }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: turn ? c.accent : 'rgba(10,16,32,0.55)', borderRadius: radius.chip, paddingVertical: 4, paddingLeft: 4, paddingRight: 12, borderWidth: won ? 2 : 0, borderColor: c.accentSoft }}>
      <View style={{ minWidth: 26, height: 26, borderRadius: 13, backgroundColor: c.tableInk, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
        <Text style={{ fontFamily: font.bold, fontSize: size.tiny, color: c.table }}>{info.tricks ?? 0}</Text>
      </View>
      <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.tableInk }} numberOfLines={1}>
        {info.name}
      </Text>
    </View>
  );
}

export function GameTable(p: GameTableProps) {
  const c = useTheme();
  const [box, setBox] = useState({ w: 360, h: 600 });
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const W = box.w;
  const H = box.h;

  // card sizes scale with the screen
  // card sizes follow the screen: width limits how many fit across, height limits how tall they can be,
  // so the same table works on a small phone, a phone held sideways, a foldable, an iPad and a desktop
  const fit = (perWidth: number, perHeight: number, max: number) => {
    const w = Math.min(max, W / perWidth, (H / perHeight) / 1.4);
    return { w, h: w * 1.4 };
  };
  const big = fit(6.2, 4.6, 110);
  const small = fit(9.5, 7.5, 72);
  const trickCard = fit(6.5, 5, 100);

  const sorted = (cs: Card[]) => FAN_ORDER.flatMap((s) => suitCards(cs, s));
  const fanRow = (seat: Seat, cs: Card[], cw: number, ch: number, maxW: number) => {
    const list = sorted(cs);
    const step = list.length > 1 ? Math.min(cw * 0.72, (maxW - cw) / (list.length - 1)) : 0;
    return (
      <View style={{ flexDirection: 'row', height: ch + ch * 0.16, alignItems: 'flex-end' }}>
        {list.map((cd, i) => {
          const legal = p.isLegal ? p.isLegal(seat, cd) : true;
          const mine = p.onCard && p.active === seat;
          return (
            <View key={cardId(cd)} style={{ marginLeft: i === 0 ? 0 : step - cw, zIndex: i }}>
              <PlayingCard card={cd} w={cw} h={ch} onPress={mine && legal ? () => p.onCard!(seat, cd) : undefined} dim={!!mine && !legal} />
            </View>
          );
        })}
      </View>
    );
  };
  const backsRow = (n: number, cw: number, ch: number, maxW: number) => {
    const step = n > 1 ? Math.min(cw * 0.45, (maxW - cw) / (n - 1)) : 0;
    return (
      <View style={{ flexDirection: 'row' }}>
        {Array.from({ length: n }).map((_, i) => (
          <View key={i} style={{ marginLeft: i === 0 ? 0 : step - cw }}>
            <CardBack w={cw} h={ch} />
          </View>
        ))}
      </View>
    );
  };
  const backsColumn = (n: number, cw: number, ch: number, maxH: number) => {
    const step = n > 1 ? Math.min(cw * 0.45, (maxH - cw) / (n - 1)) : 0;
    return (
      <View>
        {Array.from({ length: n }).map((_, i) => (
          <View key={i} style={{ marginTop: i === 0 ? 0 : step - cw }}>
            <CardBack w={cw} h={ch} rotate />
          </View>
        ))}
      </View>
    );
  };

  const sideH = H * 0.42;
  const pos: Record<Seat, object> = {
    N: { left: W / 2 - trickCard.w / 2, top: H / 2 - trickCard.h * 1.25 },
    S: { left: W / 2 - trickCard.w / 2, top: H / 2 - trickCard.h * 0.05 },
    W: { left: W / 2 - trickCard.w * 1.7, top: H / 2 - trickCard.h * 0.65 },
    E: { left: W / 2 + trickCard.w * 0.7, top: H / 2 - trickCard.h * 0.65 },
  };

  return (
    <View onLayout={onLayout} style={{ flex: 1, backgroundColor: c.table, overflow: 'hidden' }}>
      {/* soft rim so the felt reads as a table */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 8, right: 8, top: 8, bottom: 8, borderRadius: 28, borderWidth: 2, borderColor: c.tableRim }} />

      {/* North: dummy face up once it's down, otherwise backs */}
      <View style={{ position: 'absolute', top: 14, left: 0, right: 0, alignItems: 'center', gap: 6 }}>
        {p.faceUp.N ? fanRow('N', p.hands.N, small.w, small.h, W - 40) : backsRow(p.hands.N.length, small.w * 0.8, small.h * 0.8, W * 0.6)}
        <SeatChip info={p.seats.N} turn={p.turn === 'N'} won={p.winner === 'N'} />
      </View>

      {/* West and East: card backs down the sides */}
      <View style={{ position: 'absolute', left: 12, top: H * 0.24, alignItems: 'flex-start', gap: 8 }}>
        {p.faceUp.W ? <SideHand cards={p.hands.W} /> : backsColumn(p.hands.W.length, small.w * 0.75, small.h * 0.75, sideH)}
      </View>
      <View style={{ position: 'absolute', left: 12, top: H * 0.24 + sideH + 14 }}>
        <SeatChip info={p.seats.W} turn={p.turn === 'W'} won={p.winner === 'W'} />
      </View>
      <View style={{ position: 'absolute', right: 12, top: H * 0.24, alignItems: 'flex-end' }}>
        {p.faceUp.E ? <SideHand cards={p.hands.E} /> : backsColumn(p.hands.E.length, small.w * 0.75, small.h * 0.75, sideH)}
      </View>
      <View style={{ position: 'absolute', right: 12, top: H * 0.24 + sideH + 14 }}>
        <SeatChip info={p.seats.E} turn={p.turn === 'E'} won={p.winner === 'E'} />
      </View>

      {/* the trick */}
      {p.trick.map((t) => (
        <View key={t.seat} style={[{ position: 'absolute' }, pos[t.seat]]}>
          <PlayingCard card={t.card} w={trickCard.w} h={trickCard.h} ring={p.winner === t.seat ? c.accent : undefined} />
        </View>
      ))}
      {p.trick.length === 0 && p.center ? <View style={{ position: 'absolute', left: 0, right: 0, top: H / 2 - 40, alignItems: 'center' }}>{p.center}</View> : null}

      {/* You */}
      <View style={{ position: 'absolute', bottom: 12 + (p.bottomInset ?? 0), left: 0, right: 0, alignItems: 'center', gap: 8 }}>
        <SeatChip info={p.seats.S} turn={p.turn === 'S'} won={p.winner === 'S'} />
        {p.faceUp.S !== false ? fanRow('S', p.hands.S, big.w, big.h, W - 24) : backsRow(p.hands.S.length, small.w, small.h, W * 0.7)}
      </View>
    </View>
  );
}

