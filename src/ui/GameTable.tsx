/**
 * The full-screen card table for Play: you at the bottom with your hand fanned large,
 * partner (dummy) across the top, opponents' card backs down each side, name chips,
 * and the trick in the middle. The table is the page; the cards carry the colour.
 *
 * Motion: a card you play glides from where it sat in your hand to its place in the trick,
 * the rest of the hand closes up behind it, and a finished trick sweeps toward whoever won it.
 */
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { SUIT_TEXT } from './glyph';
import { Animated, Easing, Platform, Pressable, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import { font, motion, radius, size, useTheme } from './theme';
import { FELT_RADIUS } from './Felt';
import { dur } from './motion';
import { Avatar } from './Avatar';
import { decorative } from './a11y';
import { useLayout } from './layout';
import { ABOVE_ROOM, LETTER_CHIP_H, LETTER_CHIP_W, ROW_DROP, SEAT_CHIP_W, TALLY_ROOM, TRUMP_LABEL_W, TRUMP_PILL_H, TRUMP_PILL_W, tableMetrics, trickPlace } from './tableLayout';
import { type Card, type Seat, type Strain, isRed, suitCards, cardId, cardSpoken } from '../engine/cards';
import { rankText, t } from '../i18n';
import { CallText } from './bridge';
import Svg, { Defs, RadialGradient, Rect as SvgRect, Stop } from 'react-native-svg';

export interface SeatInfo {
  name: string;
  /** tricks won by this seat's side; leave out to hide the count */
  tricks?: number;
  /** the seat is on your side: its tricks card stands up, the other side's lies sideways */
  ours?: boolean;
  /** seed for the seat's generated avatar */
  avatar?: string;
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
  /** the contract's strain: trumps sit on the left of every face-up hand */
  trump?: Strain;
  /** show the trump suit on the felt, in the top corner (play and review) */
  showTrump?: boolean;
  /** something to float just above your hand (the coach's tip), clear of dummy and the trick */
  aboveHand?: ReactNode;
  /** keep a strip clear above your hand for `aboveHand`, so the side seats and the trick never sit under it */
  keepAbove?: boolean;
  /** on a phone held upright, West, North and East go by their first letter so the cards can be bigger (the play screen against the computer) */
  initials?: boolean;
  /** keep a finished trick on the table (the review steps through tricks; nothing sweeps away) */
  keepTrick?: boolean;
  /** lessons: seats that glow */
  highlight?: Seat[];
  /** lessons: tap a seat chip */
  onSeat?: (s: Seat) => void;
  /** lessons: each seat's latest call, laid on the table in front of that seat while no trick is out */
  bids?: Partial<Record<Seat, string>>;
  /**
   * lessons: the note, laid in the middle of the table between the four seats. Each seat's call then sits by its
   * chip instead of in the middle. While a trick is on the table the note floats above your hand instead.
   */
  middle?: ReactNode;
  /** under the note, outside its scroll area, so a button like Continue is never cut off */
  middleFooter?: ReactNode;
  /** a framed table (lessons): the felt darkens towards its edges as well as lighting in the middle */
  vignette?: boolean;
  /** lessons: a ring around a card in a hand (the card to find, or a wrong pick) */
  ringFor?: (seat: Seat, c: Card) => string | undefined;
  /**
   * the hand's dummy, once the auction is over. The table is laid out for dummy face up from the first card, so
   * nothing moves or shrinks when it goes down after the opening lead
   */
  dummy?: Seat | null;
}

const native = Platform.OS !== 'web';
const ease = Easing.out(Easing.cubic);

/** Suit order on a fanned hand alternates colours so suits are easy to tell apart. */
export const FAN_ORDER = ['S', 'H', 'C', 'D'] as const;
/** With a trump suit, trumps go on the left as players hold them; the other suits still alternate colours. */
export const TRUMP_ORDER: Record<string, readonly ('S' | 'H' | 'D' | 'C')[]> = {
  S: ['S', 'H', 'C', 'D'],
  H: ['H', 'S', 'D', 'C'],
  D: ['D', 'S', 'H', 'C'],
  C: ['C', 'H', 'S', 'D'],
};

/** Each trick card rests at a slight, fixed angle, like cards dropped on a real table. */
const REST_ANGLE: Record<Seat, number> = { N: 3, E: -4, S: -2, W: 4 };

/** where a card sits: its top-left, its width, and (in a fan) its tilt */
export type Box = { x: number; y: number; w: number; rot?: number };

export const CardBack = memo(function CardBack({ w, h, rotate }: { w: number; h: number; rotate?: boolean }) {
  const c = useTheme();
  return (
    <View {...decorative} style={{ width: rotate ? h : w, height: rotate ? w : h, borderRadius: radius.playingCard, backgroundColor: c.cardBack, borderWidth: 2, borderColor: c.cardFace, padding: 3 }}>
      <View style={{ flex: 1, borderRadius: 3, borderWidth: 1.5, borderColor: c.cardBackPattern, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: c.cardBackPattern, fontSize: Math.min(w, h) * 0.35, lineHeight: Math.min(w, h) * 0.4 }}>{'♠'}</Text>
      </View>
    </View>
  );
});

const sameCard = (a: Card, b: Card) => a.suit === b.suit && a.rank === b.rank;

/** One card frame for every face-up card: true proportions, rank and suit in the corner. */
type PlayingCardProps = { card: Card; w: number; h: number; dim?: boolean; ring?: string; inline?: boolean };
export const PlayingCard = memo(function PlayingCard({ card, w, h, dim, ring, inline }: PlayingCardProps) {
  const c = useTheme();
  const ink = isRed(card.suit) ? c.cardRed : c.cardInk;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={cardSpoken(card)}
      style={{
        width: w,
        height: h,
        borderRadius: Math.max(6, w * 0.1),
        backgroundColor: c.cardFace,
        borderWidth: ring ? 3 : 1,
        borderColor: ring ?? 'rgba(0,0,0,0.14)',
        paddingTop: h * 0.05,
        // the corner sits close to the edge, so rank and suit fit in the strip an overlapping card leaves showing
        paddingLeft: w * 0.05,
        // the one shadow in the system belongs to the game subject: the cards
        shadowColor: '#000',
        shadowOpacity: 0.22,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3,
      }}
    >
      {inline ? (
        // dummy's columns overlap, so rank and suit sit side by side in the strip that shows
        // the corner is drawn to the card's size, so the phone's own text size must not push it past the edge
        <Text allowFontScaling={false} style={{ fontFamily: font.number, fontSize: w * 0.34, lineHeight: w * 0.4, color: ink }}>
          {rankText(card.rank)}
          <Text style={{ fontSize: w * 0.3 }}>{SUIT_TEXT[card.suit]}</Text>
        </Text>
      ) : (
        <>
          {/* sized to the strip a fanned card shows (a little over a quarter of its width), so no rank runs under the next card */}
          <Text allowFontScaling={false} style={{ fontFamily: font.number, fontSize: card.rank === 10 ? w * 0.24 : w * 0.3, lineHeight: w * 0.36, letterSpacing: card.rank === 10 ? -w * 0.03 : 0, color: ink }}>{rankText(card.rank)}</Text>
          <Text allowFontScaling={false} style={{ fontSize: w * 0.24, lineHeight: w * 0.3, color: ink }}>{SUIT_TEXT[card.suit]}</Text>
        </>
      )}
      {/* a card you can't play stays solid (so overlapping cards never show through each other); only its face greys out */}
      {dim ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: Math.max(6, w * 0.1) - 1, backgroundColor: c.dark ? 'rgba(11,11,13,0.32)' : 'rgba(255,255,255,0.42)' }} /> : null}
    </View>
  );
}, (a: PlayingCardProps, b: PlayingCardProps) => sameCard(a.card, b.card) && a.w === b.w && a.h === b.h && a.dim === b.dim && a.ring === b.ring && a.inline === b.inline);

/**
 * A card in a fan. Glides to its new spot when the hand closes up; lifts under the finger or pointer.
 * `onPick` is the table's one stable handler (only passed while the card can be played), so an unchanged card skips re-rendering.
 */
export type FanCardProps = { card: Card; seat: Seat; x: number; y: number; rot: number; w: number; h: number; z: number; onPick?: (seat: Seat, c: Card) => void; dim?: boolean; inline?: boolean; raised?: boolean; ring?: string; /** the lower row of a two-row hand: it never rises, so it never covers the corners of the row above */ still?: boolean };
export const FanCard = memo(function FanCard({ card, seat, x, y, rot, w, h, z, onPick, dim, inline, raised, ring, still }: FanCardProps) {
  const onPress = onPick ? () => onPick(seat, card) : undefined;
  const ax = useRef(new Animated.Value(x)).current;
  // the fan is a curve, so closing it up moves each card down or up and changes its tilt too: all three glide together
  const ay = useRef(new Animated.Value(y)).current;
  const ar = useRef(new Animated.Value(rot)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const up = useRef(new Animated.Value(raised ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(up, { toValue: raised ? 1 : 0, duration: dur(motion.base), easing: ease, useNativeDriver: native }).start();
  }, [raised, up]);
  useEffect(() => {
    const go = (v: Animated.Value, to: number) => Animated.timing(v, { toValue: to, duration: dur(motion.card), easing: ease, useNativeDriver: native });
    Animated.parallel([go(ax, x), go(ay, y), go(ar, rot)]).start();
  }, [x, y, rot, ax, ay, ar]);
  const raise = (on: boolean) => !still && Animated.timing(lift, { toValue: on ? 1 : 0, duration: dur(motion.fast), easing: ease, useNativeDriver: native }).start();
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        zIndex: z,
        transform: [{ translateX: ax }, { translateY: Animated.add(Animated.add(ay, Animated.multiply(up, -h * 0.12)), Animated.multiply(lift, -h * 0.08)) }, { rotate: ar.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] }) }],
      }}
    >
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityLabel={cardSpoken(card)}
        aria-disabled={!onPress}
        testID={`card-${cardId(card)}`}
        onPressIn={() => onPress && raise(true)}
        onPressOut={() => raise(false)}
        onHoverIn={() => onPress && raise(true)}
        onHoverOut={() => raise(false)}
      >
        <PlayingCard card={card} w={w} h={h} dim={dim} inline={inline} ring={ring} />
      </Pressable>
    </Animated.View>
  );
}, (a: FanCardProps, b: FanCardProps) =>
  sameCard(a.card, b.card) && a.seat === b.seat && a.x === b.x && a.y === b.y && a.rot === b.rot && a.w === b.w && a.h === b.h && a.z === b.z && a.onPick === b.onPick && a.dim === b.dim && a.inline === b.inline && a.raised === b.raised && a.ring === b.ring && a.still === b.still);

/**
 * A card in the trick. On arrival it slides from where it came from (your fan, dummy, or an
 * opponent's side) and settles at its resting angle. When the trick is won it sweeps toward the winner.
 */
type TrickCardProps = { card: Card; from: Box; to: { x: number; y: number }; seat: Seat; w: number; h: number; sweep?: { x: number; y: number } | null; ring?: string; /** which card lies on top where two overlap */ z?: number; /** the angle it settles at (a seat's own slight tilt if left out) */ angle?: number };
export const TrickCard = memo(function TrickCard({ card, from, to, seat, w, h, sweep, ring, z, angle }: TrickCardProps) {
  const t = useRef(new Animated.Value(0)).current;
  const gone = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: dur(motion.card), easing: ease, useNativeDriver: native }).start();
  }, [t]);
  // keyed on where it sweeps to, not the object, so a re-render mid-sweep doesn't start it again
  const sweeping = sweep ? `${sweep.x},${sweep.y}` : null;
  useEffect(() => {
    // no sweep (or an Undo took the trick back mid-sweep): the card is on the table, fully shown
    if (!sweeping) {
      gone.stopAnimation();
      gone.setValue(0);
      return;
    }
    const a = Animated.sequence([Animated.delay(520), Animated.timing(gone, { toValue: 1, duration: dur(260), easing: Easing.in(Easing.cubic), useNativeDriver: native })]);
    a.start();
    return () => a.stop();
  }, [sweeping, gone]);
  const scale0 = from.w / w;
  // the card scales about its middle, so its start is the middle of where it was, not the corner: no jump as it leaves
  const fromX = from.x + (from.w - w) / 2 - to.x;
  const fromY = from.y + (from.w / w - 1) * h / 2 - to.y;
  // from a fan it keeps the tilt it had there; from a seat's edge it turns in
  const rest = angle ?? REST_ANGLE[seat];
  const rot0 = from.rot ?? rest * 3;
  const dx = sweep ? sweep.x - to.x : 0;
  const dy = sweep ? sweep.y - to.y : 0;
  return (
    <Animated.View
      pointerEvents="none"
      testID={`trick-${seat}`}
      style={{
        position: 'absolute',
        left: to.x,
        top: to.y,
        zIndex: z ?? 20,
        opacity: gone.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        transform: [
          { translateX: Animated.add(t.interpolate({ inputRange: [0, 1], outputRange: [fromX, 0] }), Animated.multiply(gone, dx)) },
          { translateY: Animated.add(t.interpolate({ inputRange: [0, 1], outputRange: [fromY, 0] }), Animated.multiply(gone, dy)) },
          { scale: t.interpolate({ inputRange: [0, 1], outputRange: [scale0, 1] }) },
          { rotate: t.interpolate({ inputRange: [0, 1], outputRange: [`${rot0}deg`, `${rest}deg`] }) },
        ],
      }}
    >
      <PlayingCard card={card} w={w} h={h} ring={ring} />
    </Animated.View>
  );
}, (a: TrickCardProps, b: TrickCardProps) =>
  sameCard(a.card, b.card) && a.seat === b.seat && a.w === b.w && a.h === b.h && a.ring === b.ring && a.z === b.z && a.angle === b.angle &&
  a.from.x === b.from.x && a.from.y === b.from.y && a.from.w === b.from.w && a.from.rot === b.from.rot && a.to.x === b.to.x && a.to.y === b.to.y &&
  (a.sweep && b.sweep ? a.sweep.x === b.sweep.x && a.sweep.y === b.sweep.y : !a.sweep === !b.sweep));

/** What a lesson adds to a seat chip: a glow and a tap. */
export type ChipExtra = {
  glow?: boolean;
  onPress?: () => void;
  label?: string;
  testID?: string;
  /** just the name's first letter, in a narrow chip */
  letter?: boolean;
  /** small: no avatar, the name (or letter) and the trick count, so the cards get the felt */
  compact?: boolean;
};

/** the extra width a full-name chip may take for its tricks card: full names only show on tablets and sideways phones, where there is room */

export function SeatChip({ info, turn, glow, onPress, label, testID, letter, compact }: { info: SeatInfo; turn?: boolean } & ChipExtra) {
  const c = useTheme();
  const avatar = compact ? undefined : info.avatar;
  const chip = (
    <View
      testID={onPress ? undefined : testID}
      accessibilityLabel={letter || info.tricks !== undefined ? `${info.name}${info.tricks !== undefined ? `, ${t('table.sideTricks', { n: info.tricks })}` : ''}` : undefined}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: compact ? 6 : 8,
        ...(compact ? { height: LETTER_CHIP_H } : null),
        // on the green board: whoever's turn it is shows navy, the others soft white
        backgroundColor: turn ? c.cardBack : 'rgba(255,255,255,0.92)',
        borderRadius: radius.chip,
        shadowColor: '#000000',
        shadowOpacity: 0.12,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
        // a lesson's glowing seat: solid white with a navy ring (the border is always there, so a glow never shifts the chip)
        ...(glow ? { backgroundColor: '#FFFFFF' } : null),
        borderWidth: compact ? 2 : 3,
        borderColor: glow ? c.cardBack : 'transparent',
        paddingVertical: compact ? 0 : 2,
        paddingLeft: avatar ? 2 : compact ? 9 : 12,
        paddingRight: compact ? 4 : 12,
        // the table keeps this much room for a chip, so a long name is cut short rather than run into a hand
        maxWidth: letter ? LETTER_CHIP_W : SEAT_CHIP_W + (info.tricks !== undefined ? TALLY_ROOM : 0),
      }}
    >
      {avatar ? <Avatar seed={avatar} size={26} /> : null}
      <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: turn ? '#FFFFFF' : c.tableInk, flexShrink: 1 }} numberOfLines={1}>
        {letter ? info.name.slice(0, 1) : info.name}
      </Text>
      {info.tricks !== undefined ? (
        // the side's tricks as a card on the table: standing up for your side, lying sideways for theirs, the way
        // players turn their tricks toward the side that won them. Drawn as a card back, like the hands on the table,
        // with the count on it; a white edge keeps it apart from the chip when the chip itself is navy (that seat's turn).
        <View style={{ width: compact ? (info.ours ? 15 : 20) : info.ours ? 20 : 28, height: compact ? (info.ours ? 20 : 15) : info.ours ? 28 : 20, borderRadius: compact ? 3 : 4, backgroundColor: c.cardBack, borderWidth: 1.5, borderColor: turn ? 'rgba(255,255,255,0.9)' : c.cardBack, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.bold, fontSize: compact ? 11 : 13, lineHeight: compact ? 13 : 15, color: '#FFFFFF', fontVariant: ['tabular-nums'], textAlign: 'center', includeFontPadding: false, textAlignVertical: 'center' }}>{info.tricks}</Text>
        </View>
      ) : null}
    </View>
  );
  if (!onPress) return chip;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label ?? info.name} testID={testID} hitSlop={8} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      {chip}
    </Pressable>
  );
}

export const GameTable = memo(function GameTable(p: GameTableProps) {
  const c = useTheme();
  const { short, big: bigScreen } = useLayout();
  const [box, setBox] = useState({ w: 360, h: 600 });
  // cards are drawn only once the table has its real size, so they never slide in from a guessed position
  const [measured, setMeasured] = useState(false);
  const onLayout = (e: LayoutChangeEvent) => {
    setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
    setMeasured(true);
  };
  const W = box.w;
  const H = box.h;
  /** where each card last sat in a fan, in table coordinates, so a played card leaves from there */
  const seen = useRef(new Map<string, Box>()).current;
  /** a face-up side hand's card size and rows this hand: its cards keep their size as its suits run out */
  const held = useRef<Partial<Record<Seat, { n: number; cw: number; per: number; lines: number; W: number; H: number }>>>({}).current;
  // one stable tap handler for every card, calling the latest onCard, so cards that didn't change skip re-rendering
  const onCard = useRef(p.onCard);
  useLayoutEffect(() => {
    onCard.current = p.onCard;
  });
  const pick = useCallback((seat: Seat, cd: Card) => onCard.current?.(seat, cd), []);

  // a seat counts as face up for the layout while it has cards or a card in the trick, and dummy counts from the
  // first card of the play, so the trick keeps one size and place from the opening lead to the last card
  const holds = (s: Seat) => p.hands[s].length > 0 || p.trick.some((x) => x.seat === s);
  const up = (s: Seat) => s === p.dummy || (!!p.faceUp[s] && holds(s));
  // every position on the table comes from tableLayout, which a test checks at every screen size for overlaps
  const m = tableMetrics({ W, H, short, bigScreen, bottomInset: p.bottomInset, faceUpN: up('N'), trumpTile: !!(p.showTrump && p.trump), noteWithTrick: !!p.middle && p.trick.length > 0, aboveRoom: p.keepAbove ? ABOVE_ROOM : 0, initials: p.initials, tallies: Object.values(p.seats).some((x) => x.tricks !== undefined) });
  // on the play screens (a phone held upright, a laptop window) the small chips sit on the felt's edge
  const onEdge = m.letters;
  const { big, small, nTop, trumpSize, sFanH, pill, pillTop, cornerTile, dummyMaxW, dW, dH, northBottom, handTop, noteRoom, aboveRoom, cy, bottom } = m;
  const bottom0 = bottom;
  const tileRight = !!p.faceUp.W && !p.faceUp.E;

  const order = (p.trump && TRUMP_ORDER[p.trump]) || FAN_ORDER;
  const sorted = (cs: Card[]) => order.flatMap((s) => suitCards(cs, s));
  const chip = (seat: Seat): ChipExtra => ({
    // small chips wherever the table is tight: a phone held upright or sideways, a laptop window (the play screens)
    letter: (m.letters || (short && !!p.initials)) && seat !== 'S',
    compact: m.letters || (short && !!p.initials),
    glow: !!p.highlight?.includes(seat),
    onPress: p.onSeat ? () => p.onSeat!(seat) : undefined,
    label: p.seats[seat].name,
    testID: `seat-${seat}`,
  });

  /** where each card of a fanned row sits across, from its left edge, with a small gap between suits */
  const rowXs = (list: Card[], cw: number, maxW: number) => {
    const n = list.length;
    // a small gap between suits makes each suit easy to pick out
    const breaks = list.filter((cd, i) => i > 0 && cd.suit !== list[i - 1].suit).length;
    // on a narrow phone the gaps shrink first, so each card keeps as wide a strip to tap as the table allows
    const roomy = n > 1 && (maxW - cw - breaks * cw * 0.16) / (n - 1) >= cw * 0.45;
    const gap = cw * (roomy ? 0.16 : 0.06);
    const step = n > 1 ? Math.max(cw * 0.3, Math.min(cw * 0.72, (maxW - cw - breaks * gap) / (n - 1))) : 0;
    const xs: number[] = [];
    list.forEach((cd, i) => xs.push(i === 0 ? 0 : xs[i - 1] + step + (cd.suit !== list[i - 1].suit ? gap : 0)));
    return xs;
  };
  /**
   * Your hand in two rows on a small phone (m.twoRows): split between suits as near the middle as it can, so each
   * card shows about twice as wide a strip to tap. A short hand fits one row, in the lower row's place.
   */
  const handRows = (list: Card[]): Card[][] => {
    const n = list.length;
    if (n <= 7) return [[], list];
    let at = Math.ceil(n / 2);
    let best = Infinity;
    for (let i = 1; i < n; i++) {
      // a split between suits, as long as neither row runs past eight cards
      if (list[i].suit === list[i - 1].suit || Math.max(i, n - i) > 8) continue;
      const d = Math.abs(i - n / 2);
      if (d < best) [best, at] = [d, i];
    }
    return [list.slice(0, at), list.slice(at)];
  };
  /** A fanned hand across the full table width. `top` is where the fan sits in table coordinates. */
  const fan = (seat: Seat, cs: Card[], cw: number, ch: number, maxW: number, top: number, arc: boolean, shift = 0) => {
    const list = sorted(cs);
    const two = seat === 'S' && m.twoRows;
    const rows = two ? handRows(list) : [list];
    const curve = arc && !two;
    // each card's place: its row, across, and its index in the whole hand (later cards lie on top)
    const placed: { cd: Card; x: number; row: number; k: number; i: number }[] = [];
    rows.forEach((row, r) => {
      const xs = rowXs(row, cw, maxW);
      const start = W / 2 - (cw + (xs[row.length - 1] ?? 0)) / 2 + shift;
      row.forEach((cd, j) => placed.push({ cd, x: start + xs[j], row: r, k: row.length > 1 ? (j - (row.length - 1) / 2) / ((row.length - 1) / 2) : 0, i: placed.length }));
    });
    const lift = curve ? ch * 0.08 : 0;
    const drop = ch * ROW_DROP;
    const mine = p.onCard && p.active === seat;
    // when only some cards can be played, those rise out of the hand
    const mixed = !!mine && !!p.isLegal && list.some((cd) => !p.isLegal!(seat, cd));
    return (
      <View style={{ width: W, height: ch + lift + ch * 0.18 + (rows.length - 1) * drop }}>
        {placed.map(({ cd, x, row, k, i }) => {
          const y = ch * 0.18 + row * drop + (curve ? k * k * lift : 0);
          const legal = p.isLegal ? p.isLegal(seat, cd) : true;
          // the lower of two rows stays down: playable cards there stay bright and the rest grey out
          const still = two && row > 0 && rows[0].length > 0;
          const up = mixed && legal && !still;
          // a playable card stands raised out of the hand, so the card that leaves starts from there
          seen.set(cardId(cd), { x, y: top + y - (up ? ch * 0.12 : 0), w: cw, rot: curve ? k * 7 : 0 });
          return (
            <FanCard
              key={cardId(cd)}
              card={cd}
              x={x}
              y={y}
              rot={curve ? k * 7 : 0}
              w={cw}
              h={ch}
              z={i}
              seat={seat}
              dim={!!mine && !legal}
              raised={up}
              still={still}
              onPick={mine && legal ? pick : undefined}
              ring={p.ringFor?.(seat, cd)}
            />
          );
        })}
      </View>
    );
  };
  /**
   * A side hand face up (dummy at East or West), laid out as a bridge site does: one row per suit, each row
   * overlapping the one above it, so every card shows its corner. Cards are as big as your own where the space allows.
   */
  const sideLayout = (cs: Card[], maxH: number, seat?: Seat) => {
    const rows = order.map((s) => suitCards(cs, s)).filter((r) => r.length);
    const longest = Math.max(1, ...rows.map((r) => r.length));
    const across = 0.4; // share of a card width that shows for each card under the next one
    const down = 0.6; // share of a card height that shows for each row under the next one (rank and suit both clear)
    const gap = 0.25; // share of a card width between two suits side by side
    const budgetW = W * (short ? 0.3 : 0.4);
    // the suits lie one under another, or two side by side where the table is wide and short and that gives
    // bigger cards. Never wider than its share of the table, so the trick's room beside it is the same all hand
    const sizeFor = (per: number) => {
      const lines = Math.ceil(rows.length / per);
      const byWidth = budgetW / (per * (1 + across * (longest - 1)) + (per - 1) * gap);
      const byHeight = maxH / 1.4 / (1 + down * Math.max(0, lines - 1));
      return Math.max(Math.min(34, byWidth), Math.min(big.w, byWidth, byHeight));
    };
    // (not on a phone held sideways, where the seat chip sits beside the hand and a wider hand would push it into the trick)
    let per = !short && rows.length > 1 && sizeFor(2) > sizeFor(1) + 4 ? 2 : 1;
    let cw = sizeFor(per);
    let lines = Math.ceil(rows.length / per);
    if (seat) {
      // a new deal (or a table that changed size) starts afresh; otherwise the hand keeps its layout, its cards keep
      // the smallest size they have had this hand, and it keeps the room of its most lines, so its chip stays put
      const h = held[seat];
      if (!h || cs.length === 13 || cs.length > h.n + 4 || h.W !== W || h.H !== H) held[seat] = { n: cs.length, cw, per, lines, W, H };
      else {
        per = h.per;
        cw = Math.min(sizeFor(per), h.cw);
        lines = Math.max(Math.ceil(rows.length / per), h.lines);
        Object.assign(h, { n: cs.length, cw, lines });
      }
    }
    const ch = cw * 1.4;
    const span = cw * (1 + across * (longest - 1));
    return { rows, per, lines, cw, ch, dx: cw * across, dy: ch * down, gapW: cw * gap, width: per * span + (per - 1) * cw * gap };
  };
  const sideFan = (seat: Seat, cs: Card[], edgeX: number, top: number, maxH: number) => {
    const L = sideLayout(cs, maxH, seat);
    const mine = p.onCard && p.active === seat;
    let z = 0;
    return (
      <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }} pointerEvents="box-none">
        {L.rows.map((row, r) => {
          // West's rows start at the left edge; East's end at the right edge. With two suits to a line, the
          // second starts a fixed step over, so the suits line up down the hand
          const rowW = L.cw + L.dx * (row.length - 1);
          const col = r % L.per;
          const step = L.width / L.per + L.gapW / L.per;
          const x0 = L.per === 1 ? (seat === 'E' ? edgeX - rowW : edgeX) : (seat === 'E' ? edgeX - L.width : edgeX) + col * step;
          const y = top + Math.floor(r / L.per) * L.dy;
          return row.map((cd, k) => {
            const x = x0 + k * L.dx;
            seen.set(cardId(cd), { x, y, w: L.cw, rot: 0 });
            const legal = p.isLegal ? p.isLegal(seat, cd) : true;
            return (
              <FanCard key={cardId(cd)} card={cd} x={x} y={y} rot={0} w={L.cw} h={L.ch} z={z++} seat={seat} dim={!!mine && !legal} onPick={mine && legal ? pick : undefined} ring={p.ringFor?.(seat, cd)} />
            );
          });
        })}
      </View>
    );
  };
  const backsRow = (n: number, cw: number, ch: number, maxW: number) => {
    const step = n > 1 ? Math.min(cw * 0.45, (maxW - cw) / (n - 1)) : 0;
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={t('table.hiddenCards', { n })} style={{ flexDirection: 'row' }}>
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
      <View accessible accessibilityRole="image" accessibilityLabel={t('table.hiddenCards', { n })}>
        {Array.from({ length: n }).map((_, i) => (
          <View key={i} style={{ marginTop: i === 0 ? 0 : step - cw }}>
            <CardBack w={cw} h={ch} rotate />
          </View>
        ))}
      </View>
    );
  };

  const { sideH, sideTop, colTop } = m;
  const sideWidth = (seat: Seat) => {
    if (!p.faceUp[seat]) return small.h * 0.75 + 24;
    return sideLayout(p.hands[seat], m.sideMaxUp, seat).width + 24;
  };
  const leftEdge = sideWidth('W');
  const rightEdge = W - sideWidth('E');
  // a seat with no cards shown sits at the side of the table, level with the middle, as at a real table
  // (not while a trick is out: the last trick stays where it lay, clear of the chips)
  const bare = (seat: Seat) => !p.faceUp[seat] && p.hands[seat].length === 0 && p.trick.length === 0;
  // a face-up side hand (dummy at West or East) has its chip just under its last row, like the backs
  const fanBottom = (seat: Seat) => {
    const L = sideLayout(p.hands[seat], m.sideMaxUp, seat);
    return sideTop + L.ch + L.dy * Math.max(0, L.lines - 1);
  };
  const sideChipTop = (seat: Seat) => (m.letters ? m.sideChipTop : bare(seat) && !short ? cy - 18 : !short && p.faceUp[seat] ? Math.min(m.chipFloor, fanBottom(seat) + 10) : m.sideChipTop);
  const MID_CLEAR = 160; // room each side for a seat chip and its call
  const bidOf = (seat: Seat) => (p.bids && p.bids[seat] && p.bids[seat] !== '?' && p.trick.length === 0 ? p.bids[seat]! : null);
  const bidPill = (seat: Seat) => {
    const call = bidOf(seat);
    return call ? (
      <View pointerEvents="none" style={{ backgroundColor: '#FFFFFF', borderRadius: radius.chip, paddingHorizontal: 14, paddingVertical: 5, minWidth: 52, alignItems: 'center' }}>
        <CallText call={call} size={size.body} />
      </View>
    ) : null;
  };
  const midMode = !!p.middle;
  // the trick is placed for the whole hand, not for the cards left: a face-up side (or dummy's, before it goes down)
  // keeps the full room a dummy takes, and each chip is where it sits while cards are out
  const reserve = (seat: Seat) => (up(seat) ? Math.max(W * (short ? 0.3 : 0.4) + 24, p.faceUp[seat] ? sideWidth(seat) : 0) : sideWidth(seat));
  const { tw, th, pos } = trickPlace(m, reserve('W'), W - reserve('E'), { W: up('W') && !m.letters ? m.chipFloor : m.sideChipTop, E: up('E') && !m.letters ? m.chipFloor : m.sideChipTop });

  /** where a card comes from when it wasn't in a visible fan: the seat's edge of the table */
  const edge: Record<Seat, Box> = {
    N: { x: W / 2 - tw / 2, y: -th * 0.6, w: tw * 0.8 },
    S: { x: W / 2 - tw / 2, y: H - th * 0.6, w: tw },
    W: { x: -tw * 0.6, y: H / 2 - th / 2, w: tw * 0.8 },
    E: { x: W - tw * 0.4, y: H / 2 - th / 2, w: tw * 0.8 },
  };
  const sweepTo = p.winner && p.trick.length === 4 && !p.keepTrick ? edge[p.winner] : null;


  return (
    <View style={{ flex: 1 }}>
    {/* the felt and everything on it, cut to its rounded edge. The small chips go on a layer above, so they can sit across the edge */}
    <View onLayout={onLayout} style={{ flex: 1, backgroundColor: c.table, overflow: 'hidden', ...(onEdge ? { borderRadius: FELT_RADIUS } : null) }}>
      {/* the felt: a soft light in the middle of the table, falling off to the edges */}
      <Svg pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="felt" cx="50" cy="50" r="72" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.14} />
            <Stop offset="0.62" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="edge" cx="50" cy="50" r="75" gradientUnits="userSpaceOnUse">
            <Stop offset="0.45" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.26} />
          </RadialGradient>
        </Defs>
        <SvgRect x="0" y="0" width="100" height="100" fill="url(#felt)" />
        {p.vignette ? <SvgRect x="0" y="0" width="100" height="100" fill="url(#edge)" /> : null}
      </Svg>
      {/* trumps, on the table itself where you look while you play */}
      {p.showTrump && p.trump && cornerTile ? <TrumpBadge strain={p.trump} right={tileRight} size={trumpSize} bare={short} /> : null}
      {measured ? (
        <>
      {/* North: dummy face up once it's down, otherwise backs. On a short screen the fan stops short of the corner, where the trumps tile and North's name sit */}
      <View style={{ position: 'absolute', top: nTop, left: 0, right: 0, alignItems: 'center', gap: 6 }}>
        {p.faceUp.N ? fan('N', p.hands.N, dW, dH, dummyMaxW, nTop, false) : backsRow(p.hands.N.length, small.w * 0.8, small.h * 0.8, W * 0.6)}
        {short || m.letters ? null : <SeatChip info={p.seats.N} turn={p.turn === 'N'} {...chip('N')} />}
        {midMode ? bidPill('N') : null}
      </View>
      {m.letters && !onEdge ? (
        // North's letter sits centred on the bottom edge of its row, over the blank lower part of the cards
        <View pointerEvents={p.onSeat ? 'box-none' : 'none'} style={{ position: 'absolute', left: 0, right: 0, top: m.northChipY, alignItems: 'center', zIndex: 30 }}>
          <SeatChip info={p.seats.N} turn={p.turn === 'N'} {...chip('N')} />
        </View>
      ) : null}
      {short ? (
        // the trumps tile sits in the same corner, so North's name goes beside it, not on top of it
        <View style={{ position: 'absolute', [p.faceUp.W ? 'right' : 'left']: p.showTrump && p.trump && !!p.faceUp.W === (!!p.faceUp.W && !p.faceUp.E) ? 14 + trumpSize + 8 : 12, top: p.showTrump && p.trump ? 14 + (trumpSize - 36) / 2 : nTop + 4, zIndex: 30 }}>
          <SeatChip info={p.seats.N} turn={p.turn === 'N'} {...chip('N')} />
        </View>
      ) : null}

      {/* with dummy down, trumps sit in a slim pill along the top, so dummy's row keeps the full width */}
      {pill && p.trump ? <TrumpPill strain={p.trump} top={pillTop} right={tileRight} /> : null}

      {/* West and East: card backs down the sides */}
      {/* a side dummy uses the full height beside the table, from under the header to just above the seat chip */}
      {p.faceUp.W ? sideFan('W', p.hands.W, 12, sideTop, m.sideMaxUp) : null}
      {p.faceUp.E ? sideFan('E', p.hands.E, W - 12, sideTop, m.sideMaxUp) : null}
      <View style={{ position: 'absolute', left: 12, top: colTop, alignItems: 'flex-start', gap: 8 }}>
        {p.faceUp.W ? null : backsColumn(p.hands.W.length, small.w * 0.75, small.h * 0.75, sideH)}
      </View>
      {onEdge ? null : (
        <View style={{ position: 'absolute', left: short ? sideWidth('W') - 4 : 12, top: sideChipTop('W'), zIndex: 30, alignItems: 'flex-start', gap: 6 }}>
          <SeatChip info={p.seats.W} turn={p.turn === 'W'} {...chip('W')} />
          {midMode ? bidPill('W') : null}
        </View>
      )}
      <View style={{ position: 'absolute', right: 12, top: colTop, alignItems: 'flex-end' }}>
        {p.faceUp.E ? null : backsColumn(p.hands.E.length, small.w * 0.75, small.h * 0.75, sideH)}
      </View>
      {onEdge ? null : (
        <View style={{ position: 'absolute', right: short ? sideWidth('E') - 4 : 12, top: sideChipTop('E'), zIndex: 30, alignItems: 'flex-end', gap: 6 }}>
          <SeatChip info={p.seats.E} turn={p.turn === 'E'} {...chip('E')} />
          {midMode ? bidPill('E') : null}
        </View>
      )}

      {p.trick.length === 0 && p.center && !midMode ? (
        // the open table between the side hands and their chips, under North and above the strip over your hand
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: leftEdge + 8,
            right: W - rightEdge + 8,
            top: northBottom + 8,
            // (small chips sit on the edges, out of the way: the open felt runs down to your hand)
            bottom: H - Math.min(handTop - aboveRoom, short || m.letters ? Infinity : m.sideChipTop) + 8,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {p.center}
        </View>
      ) : null}

      {/* lessons: the note in the middle of the table, clear of all four seats */}
      {midMode && p.trick.length === 0 ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: Math.max(leftEdge, MID_CLEAR),
            right: Math.max(W - rightEdge, MID_CLEAR),
            top: northBottom + (bidOf('N') ? 40 : 0) + 8,
            // with no cards in your hand, the note may use the room the hand would take
            bottom: H - (p.hands.S.length ? handTop : H - bottom0 - 56) + (bidOf('S') ? 40 : 0) + 8,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ScrollView style={{ width: '100%', maxWidth: 480, flexGrow: 0 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} showsVerticalScrollIndicator={false}>
            {p.middle}
          </ScrollView>
          {p.middleFooter ? <View style={{ width: '100%', maxWidth: 480, paddingTop: 12 }}>{p.middleFooter}</View> : null}
        </View>
      ) : null}

      {/* lessons: each seat's latest call lies on the table in front of that seat, where its card would go */}
      {p.trick.length === 0 && !midMode && p.bids
        ? SEATS.filter((s) => p.bids![s] && p.bids![s] !== '?').map((s) => (
            <View key={`bid-${s}`} pointerEvents="none" style={{ position: 'absolute', left: pos[s].x + tw / 2 - 60, top: pos[s].y + th / 2 - 18, width: 120, alignItems: 'center' }}>
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: radius.chip, paddingHorizontal: 14, paddingVertical: 5, minWidth: 52, alignItems: 'center' }}>
                <CallText call={p.bids![s]!} size={size.body} />
              </View>
            </View>
          ))
        : null}

      {/* You */}
      {short ? (
        <View style={{ position: 'absolute', [p.faceUp.W ? 'right' : 'left']: 12, bottom: bottom + sFanH * 0.35, zIndex: 30 }}>
          <SeatChip info={p.seats.S} turn={p.turn === 'S'} {...chip('S')} />
        </View>
      ) : null}
      <View style={{ position: 'absolute', bottom, left: 0, right: 0, alignItems: 'center', gap: 4 }}>
        {midMode && !short ? bidPill('S') : null}
        {short || onEdge ? null : <SeatChip info={p.seats.S} turn={p.turn === 'S'} {...chip('S')} />}
        {p.faceUp.S !== false ? fan('S', p.hands.S, big.w, big.h, short ? W - 300 : W - 12, H - bottom - sFanH, true) : backsRow(p.hands.S.length, small.w, small.h, W * 0.7)}
      </View>

      {p.aboveHand ? (
        // in its own strip when the table keeps one (nothing else lies there), else just over your hand
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, ...(aboveRoom ? { bottom: H - handTop + 2, minHeight: aboveRoom - 4, justifyContent: 'flex-end' } : { bottom: bottom + sFanH + 2 }), alignItems: 'center', zIndex: 40 }}>
          {p.aboveHand}
        </View>
      ) : null}
      {midMode && p.trick.length > 0 ? (
        // under the trick, above your seat chip
        <View pointerEvents="box-none" style={{ position: 'absolute', left: Math.max(leftEdge, MID_CLEAR), right: Math.max(W - rightEdge, MID_CLEAR), top: handTop - noteRoom, height: noteRoom - 4, alignItems: 'center', justifyContent: 'flex-end', zIndex: 40 }}>
          <ScrollView style={{ width: '100%', maxWidth: 480, flexGrow: 0 }} showsVerticalScrollIndicator={false}>
            {p.middle}
          </ScrollView>
        </View>
      ) : null}

      {/* the trick, on top of everything so a played card glides over the table */}
      {p.trick.map((t) => (
        <TrickCard
          key={`${t.seat}-${cardId(t.card)}`}
          card={t.card}
          seat={t.seat}
          from={seen.get(cardId(t.card)) ?? edge[t.seat]}
          to={pos[t.seat]}
          w={tw}
          h={th}
          sweep={sweepTo}
          ring={p.winner === t.seat ? c.cardBack : undefined}
        />
      ))}
      {/* lessons that ask who won: tapping a played card answers with the seat that played it */}
      {p.onSeat
        ? p.trick.map((t) => (
            <Pressable
              key={`tap-${t.seat}`}
              onPress={() => p.onSeat!(t.seat)}
              accessibilityRole="button"
              accessibilityLabel={p.seats[t.seat].name}
              style={{ position: 'absolute', left: pos[t.seat].x, top: pos[t.seat].y, width: tw, height: th, zIndex: 60 }}
            />
          ))
        : null}
        </>
      ) : null}
    </View>
    {onEdge && measured ? (
      // each seat's chip on the edge of the felt beside its own hand: North's over its row, yours under your hand,
      // West's and East's under theirs. Laid out by tableLayout, clear of every card
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, zIndex: 70 }}>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: m.northChipY, alignItems: 'center' }}>
          <SeatChip info={p.seats.N} turn={p.turn === 'N'} {...chip('N')} />
        </View>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: m.chipX, top: sideChipTop('W') }}>
          <SeatChip info={p.seats.W} turn={p.turn === 'W'} {...chip('W')} />
        </View>
        <View pointerEvents="box-none" style={{ position: 'absolute', right: m.chipX, top: sideChipTop('E') }}>
          <SeatChip info={p.seats.E} turn={p.turn === 'E'} {...chip('E')} />
        </View>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: m.southChipTop, alignItems: 'center' }}>
          <SeatChip info={p.seats.S} turn={p.turn === 'S'} {...chip('S')} />
        </View>
      </View>
    ) : null}
    </View>
  );
}, sameTable);

const SEATS: Seat[] = ['N', 'E', 'S', 'W'];
const sameCards = (a: Card[], b: Card[]) => a === b || (a.length === b.length && a.every((cd, i) => sameCard(cd, b[i])));

/**
 * Callers build hands, seats, faceUp and the trick afresh each render, so those compare by content; everything
 * else (handlers, the centre and above-hand nodes) by identity. The table only skips a render when the caller
 * also keeps those stable (useCallback / useMemo).
 */
export function sameTable(a: GameTableProps, b: GameTableProps) {
  return (
    a.turn === b.turn &&
    a.dummy === b.dummy &&
    a.winner === b.winner &&
    a.active === b.active &&
    a.bottomInset === b.bottomInset &&
    a.trump === b.trump &&
    a.showTrump === b.showTrump &&
    a.keepTrick === b.keepTrick &&
    a.center === b.center &&
    a.middle === b.middle &&
    a.aboveHand === b.aboveHand &&
    a.keepAbove === b.keepAbove &&
    a.onCard === b.onCard &&
    a.isLegal === b.isLegal &&
    a.onSeat === b.onSeat &&
    a.ringFor === b.ringFor &&
    (a.highlight ?? []).join() === (b.highlight ?? []).join() &&
    SEATS.every((s) => a.bids?.[s] === b.bids?.[s]) &&
    sameCards(
      a.trick.map((t) => t.card),
      b.trick.map((t) => t.card),
    ) &&
    a.trick.every((t, i) => t.seat === b.trick[i].seat) &&
    SEATS.every(
      (s) =>
        !a.faceUp[s] === !b.faceUp[s] &&
        // faceUp.S defaults to shown, so undefined and false differ there
        (s !== 'S' || (a.faceUp.S === false) === (b.faceUp.S === false)) &&
        sameCards(a.hands[s], b.hands[s]) &&
        a.seats[s].name === b.seats[s].name &&
        a.seats[s].tricks === b.seats[s].tricks &&
        a.seats[s].ours === b.seats[s].ours &&
        a.seats[s].avatar === b.seats[s].avatar,
    )
  );
}

/** The trump suit along the top of the felt once dummy is down: a small suit tile and the word. It sits on the side away from a face-up West. */
function TrumpPill({ strain, top, right }: { strain: Strain; top: number; right?: boolean }) {
  const c = useTheme();
  const nt = strain === 'NT';
  const n = TRUMP_PILL_H - 6;
  return (
    <View
      pointerEvents="none"
      accessibilityLabel={nt ? t('table.noTrumps') : t('table.trumpsAre', { suit: SUIT_TEXT[strain] })}
      style={{ position: 'absolute', top, [right ? 'right' : 'left']: 14, maxWidth: TRUMP_PILL_W, height: TRUMP_PILL_H, borderRadius: radius.chip, backgroundColor: 'rgba(0,0,0,0.18)', flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 3, paddingRight: 10, zIndex: 5 }}
    >
      <View style={{ width: n, height: n, borderRadius: 6, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: nt ? font.display : undefined, fontSize: nt ? 10 : 16, lineHeight: nt ? 13 : 19, color: nt ? c.cardInk : isRed(strain) ? c.cardRed : c.cardInk }}>{nt ? 'NT' : SUIT_TEXT[strain]}</Text>
      </View>
      {(
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, fontFamily: font.semibold, fontSize: size.small, color: '#FFFFFF' }}>
          {nt ? t('table.noTrumps') : t('table.trumps')}
        </Text>
      )}
    </View>
  );
}

/** The trump suit as a card-white tile in the corner of the felt, named under it: Trumps, or No trumps. It sits on the side away from a face-up West. */
function TrumpBadge({ strain, size: n, right, bare }: { strain: Strain; size: number; right?: boolean; bare?: boolean }) {
  const c = useTheme();
  const nt = strain === 'NT';
  return (
    <View pointerEvents="none" accessibilityLabel={nt ? t('table.noTrumps') : t('table.trumpsAre', { suit: SUIT_TEXT[strain] })} style={{ position: 'absolute', top: 14, [right ? 'right' : 'left']: 14, alignItems: 'center', gap: 4, zIndex: 5 }}>
      <View style={{ width: n, height: n, borderRadius: n * 0.22, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 }}>
        <Text style={{ fontFamily: nt ? font.display : undefined, fontSize: nt ? n * 0.4 : n * 0.66, lineHeight: nt ? n * 0.5 : n * 0.8, color: nt ? c.cardInk : isRed(strain) ? c.cardRed : c.cardInk }}>{nt ? 'NT' : SUIT_TEXT[strain]}</Text>
      </View>
      {/* on a short screen the word would lie over North's cards, so the tile stands alone */}
      {bare ? null : <Text numberOfLines={1} adjustsFontSizeToFit style={{ maxWidth: TRUMP_LABEL_W, fontFamily: font.semibold, fontSize: size.tiny, color: '#FFFFFF', opacity: 0.92, textAlign: 'center' }}>{nt ? t('table.noTrumps') : t('table.trumps')}</Text>}
    </View>
  );
}
