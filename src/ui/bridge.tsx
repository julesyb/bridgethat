/** Bridge visuals: playing cards, hands, the auction and the bidding box. All styling from theme tokens. */
import { useState } from 'react';
import { Pressable, Text, View, ViewStyle, StyleProp, useWindowDimensions } from 'react-native';
import { font, radius, size, useTheme } from './theme';
import type { AuctionDisplay, DealDiagram } from '../content/types';
import {
  type Card, type Suit, type Strain, SUITS, SUIT_SYMBOL, parseHand, rankLabel, hcp, suitCards, parseCall, bidRank, STRAINS, STRAIN_SYMBOL, callLabel, cardId,
} from '../engine/cards';
import { Table } from './Table';

const isRed = (s: Suit | Strain) => s === 'H' || s === 'D';

export function SuitSym({ suit, size: s = 18 }: { suit: Suit; size?: number }) {
  const c = useTheme();
  return <Text style={{ color: isRed(suit) ? c.heart : c.spade, fontSize: s, fontFamily: font.bold }}>{SUIT_SYMBOL[suit]}</Text>;
}

/** A hand written out in four suit lines (used off the table, in quizzes). */
export function HandView({ hand, compact, showHcp, label, style }: { hand: string; compact?: boolean; showHcp?: boolean; label?: string; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  let cards: Card[] = [];
  try {
    cards = parseHand(hand);
  } catch {
    return <Text style={{ color: c.bad }}>{hand}</Text>;
  }
  const s = compact ? 15 : 20;
  return (
    <View style={[{ backgroundColor: c.surface, borderRadius: compact ? radius.small : radius.card, paddingVertical: compact ? 6 : 14, paddingHorizontal: compact ? 10 : 20, minWidth: compact ? 90 : 170, borderWidth: 1, borderColor: c.line }, style]}>
      {label ? <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, marginBottom: 2 }}>{label}</Text> : null}
      {SUITS.map((st) => {
        const cs = suitCards(cards, st);
        return (
          <View key={st} style={{ flexDirection: 'row', alignItems: 'baseline', gap: compact ? 6 : 12 }}>
            <View style={{ width: s }}>
              <SuitSym suit={st} size={s} />
            </View>
            <Text style={{ fontFamily: font.number, fontSize: s, color: c.ink, letterSpacing: compact ? 0.5 : 2, lineHeight: s * 1.45 }}>{cs.length ? cs.map((x) => rankLabel(x.rank)).join(' ') : '—'}</Text>
          </View>
        );
      })}
      {showHcp ? <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, marginTop: 4 }}>{hcp(cards)} high-card points</Text> : null}
    </View>
  );
}

/** Deal diagrams are drawn on the card table. */
export function Diagram({ d }: { d: DealDiagram }) {
  const c = useTheme();
  return (
    <View style={{ marginVertical: 10 }}>
      <Table hands={{ N: d.N, E: d.E, S: d.S, W: d.W }} contract={d.contract} centerNote={d.lead} compactSides />
      {d.caption ? <Text style={{ fontFamily: font.regular, color: c.inkSoft, fontSize: size.small, textAlign: 'center', marginTop: 6 }}>{d.caption}</Text> : null}
    </View>
  );
}

export function CallText({ call, size: s = 17, color }: { call: string; size?: number; color?: string }) {
  const c = useTheme();
  if (call === '?') return <Text style={{ fontFamily: font.bold, color: c.accent, fontSize: s + 2 }}>?</Text>;
  let label = call;
  let red = false;
  try {
    const p = parseCall(call);
    label = callLabel(call);
    red = p.type === 'bid' && isRed(p.strain!);
  } catch {
    /* raw */
  }
  const ink = color ?? c.ink;
  if (red) return <Text style={{ fontFamily: font.semibold, fontSize: s, color: ink }}>{label[0]}<Text style={{ color: c.heart }}>{label.slice(1)}</Text></Text>;
  return <Text style={{ fontFamily: font.semibold, fontSize: s, color: ink }}>{label}</Text>;
}

/** Auction grid, columns West North East South. */
export function AuctionView({ a }: { a: AuctionDisplay }) {
  const c = useTheme();
  const order = ['W', 'N', 'E', 'S'];
  const pad = order.indexOf(a.dealer);
  const cells: (string | null)[] = [...Array(pad).fill(null), ...a.calls];
  const rows: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 4) rows.push(cells.slice(i, i + 4));
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: 16, paddingVertical: 8, marginVertical: 8, borderWidth: 1, borderColor: c.line }}>
      <View style={{ flexDirection: 'row' }}>
        {['West', 'North', 'East', 'South'].map((h) => (
          <Text key={h} style={{ flex: 1, textAlign: 'center', fontFamily: font.medium, fontSize: size.tiny, color: h === 'South' ? c.primary : c.inkSoft }}>
            {h === 'North' ? 'Partner' : h === 'South' ? 'You' : h}
          </Text>
        ))}
      </View>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', paddingVertical: 4 }}>
          {[0, 1, 2, 3].map((j) => (
            <View key={j} style={{ flex: 1, alignItems: 'center' }}>
              {r[j] ? <CallText call={r[j]!} /> : <Text> </Text>}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function auctionState(a?: AuctionDisplay) {
  let last = -1;
  let lastBidder = -1;
  let doubled = 0;
  const calls = (a?.calls ?? []).filter((x) => x !== '?');
  calls.forEach((x, i) => {
    const p = parseCall(x);
    if (p.type === 'bid') {
      last = bidRank(p.level!, p.strain!);
      lastBidder = i;
      doubled = 0;
    } else if (p.type === 'double') doubled = 1;
    else if (p.type === 'redouble') doubled = 2;
  });
  const me = calls.length;
  const oppBid = lastBidder >= 0 && (me - lastBidder) % 2 === 1;
  return { last, canDouble: oppBid && doubled === 0, canRedouble: !oppBid && lastBidder >= 0 && doubled === 1 };
}

/** Bidding box: pick a level, then a strain. `glow` marks the right call when guiding. */
export function BidBox({ auction, onBid, result, glow }: { auction?: AuctionDisplay; onBid: (call: string) => void; result?: { picked: string; answer: string }; glow?: string }) {
  const c = useTheme();
  const st = auctionState(auction);
  const minLevel = Math.max(1, Math.floor((st.last + 1) / 5) + 1);
  const glowLevel = glow && /^[1-7]/.test(glow) ? Number(glow[0]) : null;
  const [level, setLevel] = useState(Math.min(glowLevel ?? minLevel, 7));
  const ringFor = (call: string) => (result ? (call === result.answer ? c.good : call === result.picked ? c.bad : undefined) : glow === call ? c.accent : undefined);
  const key = (call: string, label: React.ReactNode, enabled: boolean, extra?: object) => {
    const ring = ringFor(call);
    return (
      <Pressable
        key={call}
        disabled={!enabled || !!result}
        onPress={() => onBid(call)}
        accessibilityLabel={call}
        style={[{ flex: 1, backgroundColor: c.surface, borderRadius: 12, paddingVertical: 13, alignItems: 'center', opacity: enabled ? 1 : 0.25, borderWidth: ring ? 2.5 : 1, borderColor: ring ?? c.line }, extra]}
      >
        {label}
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4, 5, 6, 7].map((l) => (
          <Pressable key={l} onPress={() => setLevel(l)} disabled={l < minLevel || !!result} style={{ flex: 1, paddingVertical: 9, borderRadius: radius.chip, alignItems: 'center', backgroundColor: l === level ? c.ink : c.surfaceAlt, opacity: l < minLevel ? 0.3 : 1, borderWidth: glowLevel === l && l !== level ? 2 : 0, borderColor: c.accent }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 16, color: l === level ? c.bg : c.ink }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {STRAINS.map((s) =>
          key(
            `${level}${s}`,
            <Text style={{ fontFamily: font.semibold, fontSize: 18, color: s !== 'NT' && isRed(s) ? c.heart : c.ink }}>
              {level}
              {STRAIN_SYMBOL[s]}
            </Text>,
            bidRank(level, s) > st.last,
          ),
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {key('P', <Text style={{ fontFamily: font.semibold, fontSize: 16, color: c.good }}>Pass</Text>, true, { flex: 2, backgroundColor: c.goodSoft })}
        {key('X', <Text style={{ fontFamily: font.semibold, fontSize: 16, color: c.bad }}>Double</Text>, st.canDouble, { backgroundColor: c.badSoft })}
        {key('XX', <Text style={{ fontFamily: font.semibold, fontSize: 16, color: c.bad }}>Redbl</Text>, st.canRedouble, { backgroundColor: c.badSoft })}
      </View>
    </View>
  );
}

export function CallChip({ call }: { call: string }) {
  return <CallText call={call} size={20} />;
}

/** One playing card. */
export function CardFace({ card, onPress, disabled, dimmed, ring, small, back, lifted, style }: { card?: Card; onPress?: () => void; disabled?: boolean; dimmed?: boolean; ring?: string; small?: boolean; back?: boolean; lifted?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const w = small ? 32 : 46;
  const h = small ? 46 : 66;
  if (back || !card) return <View style={[{ width: w, height: h, borderRadius: radius.playingCard, backgroundColor: c.cardBack, borderWidth: 2, borderColor: c.cardFace }, style]} />;
  const red = isRed(card.suit);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityLabel={cardId(card)}
      style={({ pressed }) => [
        { width: w, height: h, borderRadius: radius.playingCard, backgroundColor: c.cardFace, borderWidth: ring ? 2.5 : 1, borderColor: ring ?? c.line, paddingTop: small ? 3 : 5, paddingLeft: small ? 4 : 6, opacity: dimmed ? 0.4 : 1, transform: [{ translateY: pressed || lifted ? -8 : 0 }] },
        style,
      ]}
    >
      <Text style={{ fontFamily: font.number, fontSize: small ? 14 : size.card, color: red ? c.heart : c.cardInk, lineHeight: small ? 16 : 20 }}>{rankLabel(card.rank)}</Text>
      <Text style={{ fontSize: small ? 13 : 16, color: red ? c.heart : c.cardInk, lineHeight: small ? 15 : 19 }}>{SUIT_SYMBOL[card.suit]}</Text>
    </Pressable>
  );
}

/** Suit order on a fanned hand alternates colors so suits are easy to tell apart. */
const FAN_ORDER: Suit[] = ['S', 'H', 'C', 'D'];

/** A hand fanned in one overlapping row, the way you hold cards. */
export function FanHand({ cards, onPick, isEnabled, isDimmed, ringFor, small, maxWidth }: { cards: Card[]; onPick?: (c: Card) => void; isEnabled?: (c: Card) => boolean; isDimmed?: (c: Card) => boolean; ringFor?: (c: Card) => string | undefined; small?: boolean; maxWidth?: number }) {
  const { width } = useWindowDimensions();
  const avail = Math.min(maxWidth ?? 520, width - 40);
  const w = small ? 32 : 46;
  const sorted = FAN_ORDER.flatMap((s) => suitCards(cards, s));
  const step = sorted.length > 1 ? Math.min(w + 4, (avail - w) / (sorted.length - 1)) : 0;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', paddingTop: 10 }}>
      {sorted.map((cd, i) => (
        <View key={cardId(cd)} style={{ marginLeft: i === 0 ? 0 : step - w }}>
          <CardFace card={cd} small={small} onPress={onPick ? () => onPick(cd) : undefined} disabled={isEnabled ? !isEnabled(cd) : false} dimmed={isDimmed?.(cd)} ring={ringFor?.(cd)} />
        </View>
      ))}
    </View>
  );
}

/** Kept for quiz screens: rows by suit. */
export function CardHand({ cards, onPick, isEnabled, isDimmed, ringFor, small }: { cards: Card[]; onPick?: (c: Card) => void; isEnabled?: (c: Card) => boolean; isDimmed?: (c: Card) => boolean; ringFor?: (c: Card) => string | undefined; small?: boolean }) {
  return (
    <View style={{ gap: 6, alignItems: 'center' }}>
      {SUITS.map((s) => {
        const cs = suitCards(cards, s);
        if (!cs.length) return null;
        return (
          <View key={s} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 }}>
            {cs.map((cd) => (
              <CardFace key={cardId(cd)} card={cd} small={small} onPress={onPick ? () => onPick(cd) : undefined} disabled={isEnabled ? !isEnabled(cd) : false} dimmed={isDimmed?.(cd)} ring={ringFor?.(cd)} />
            ))}
          </View>
        );
      })}
    </View>
  );
}
