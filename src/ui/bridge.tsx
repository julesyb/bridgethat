/** Bridge-specific visuals: hands, deal diagrams, auctions, the bidding box and card faces. */
import React, { useState } from 'react';
import { Pressable, Text, View, ViewStyle, StyleProp } from 'react-native';
import { font, useTheme } from './theme';
import { shadow } from './kit';
import type { AuctionDisplay, DealDiagram } from '../content/types';
import {
  type Card, type Suit, SUITS, SUIT_SYMBOL, parseHand, rankLabel, hcp, suitCards, parseCall, bidRank, STRAINS, STRAIN_SYMBOL, callLabel, cardId, type Strain,
} from '../engine/cards';

const isRed = (s: Suit | Strain) => s === 'H' || s === 'D';

export function SuitSym({ suit, size = 18 }: { suit: Suit; size?: number }) {
  const c = useTheme();
  return <Text style={{ color: isRed(suit) ? c.redSuit : c.blackSuit, fontSize: size, fontFamily: font.bold }}>{SUIT_SYMBOL[suit]}</Text>;
}

/** A hand as four suit lines (the classic bridge-column layout). */
export function HandView({ hand, compact, showHcp, label, style }: { hand: string; compact?: boolean; showHcp?: boolean; label?: string; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  let cards: Card[] = [];
  try {
    cards = parseHand(hand);
  } catch {
    return <Text style={{ color: c.bad }}>{hand}</Text>;
  }
  const size = compact ? 15 : 20;
  return (
    <View style={[{ backgroundColor: c.surface, borderRadius: compact ? 10 : 14, paddingVertical: compact ? 6 : 12, paddingHorizontal: compact ? 10 : 18, minWidth: compact ? 96 : 160 }, shadow(c.dark), style]}>
      {label ? <Text style={{ fontFamily: font.bold, fontSize: 11, letterSpacing: 1.2, color: c.muted, textTransform: 'uppercase', marginBottom: 2 }}>{label}</Text> : null}
      {SUITS.map((s) => {
        const cs = suitCards(cards, s);
        return (
          <View key={s} style={{ flexDirection: 'row', alignItems: 'baseline', gap: compact ? 6 : 10 }}>
            <View style={{ width: size }}>
              <SuitSym suit={s} size={size} />
            </View>
            <Text style={{ fontFamily: font.semibold, fontSize: size, color: c.ink, letterSpacing: compact ? 0.5 : 1.5, lineHeight: size * 1.4 }}>
              {cs.length ? cs.map((x) => rankLabel(x.rank)).join(compact ? ' ' : ' ') : '—'}
            </Text>
          </View>
        );
      })}
      {showHcp ? <Text style={{ fontFamily: font.medium, fontSize: 13, color: c.muted, marginTop: 4 }}>{hcp(cards)} HCP</Text> : null}
    </View>
  );
}

export function Diagram({ d }: { d: DealDiagram }) {
  const c = useTheme();
  const seat = (k: 'N' | 'E' | 'S' | 'W', name: string) =>
    d[k] !== undefined ? <HandView hand={d[k]!} compact label={name} /> : <View style={{ width: 70 }} />;
  const sides = d.E !== undefined || d.W !== undefined;
  return (
    <View style={{ alignItems: 'center', gap: 8, marginVertical: 10 }}>
      {seat('N', 'North')}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {sides ? seat('W', 'West') : null}
        <View style={{ width: 86, height: 86, borderRadius: 12, backgroundColor: c.felt, alignItems: 'center', justifyContent: 'center', padding: 4 }}>
          {d.contract ? <Text style={{ color: '#F4EFE6', fontFamily: font.bold, fontSize: 13, textAlign: 'center' }}>{d.contract}</Text> : <Text style={{ color: '#F4EFE6', fontFamily: font.bold, fontSize: 12 }}>N{'\n'}W   E{'\n'}S</Text>}
          {d.lead ? <Text style={{ color: '#F4EFE6', fontFamily: font.regular, fontSize: 11, textAlign: 'center', marginTop: 2 }}>{d.lead}</Text> : null}
        </View>
        {sides ? seat('E', 'East') : null}
      </View>
      {seat('S', 'South')}
      {d.caption ? <Text style={{ fontFamily: font.medium, color: c.muted, fontSize: 14, textAlign: 'center' }}>{d.caption}</Text> : null}
    </View>
  );
}

function CallText({ call, size = 17 }: { call: string; size?: number }) {
  const c = useTheme();
  if (call === '?') return <Text style={{ fontFamily: font.serif, color: c.goldText, fontSize: size + 2 }}>?</Text>;
  let label = call;
  let red = false;
  try {
    const p = parseCall(call);
    label = callLabel(call);
    red = p.type === 'bid' && isRed(p.strain!);
  } catch {
    /* show raw */
  }
  const sym = label.slice(1);
  if (red) return <Text style={{ fontFamily: font.bold, fontSize: size, color: c.ink }}>{label[0]}<Text style={{ color: c.redSuit }}>{sym}</Text></Text>;
  return <Text style={{ fontFamily: font.bold, fontSize: size, color: c.ink }}>{label}</Text>;
}

/** Auction grid with West, North, East, South columns. */
export function AuctionView({ a }: { a: AuctionDisplay }) {
  const c = useTheme();
  const order = ['W', 'N', 'E', 'S'];
  const pad = order.indexOf(a.dealer);
  const cells: (string | null)[] = [...Array(pad).fill(null), ...a.calls];
  const rows: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 4) rows.push(cells.slice(i, i + 4));
  return (
    <View style={[{ backgroundColor: c.surface, borderRadius: 12, paddingVertical: 6, marginVertical: 8 }, shadow(c.dark)]}>
      <View style={{ flexDirection: 'row' }}>
        {['West', 'North', 'East', 'South'].map((h) => (
          <Text key={h} style={{ flex: 1, textAlign: 'center', fontFamily: font.bold, fontSize: 12, letterSpacing: 1.2, color: c.muted, textTransform: 'uppercase' }}>
            {h}
            {h === 'South' ? ' (you)' : ''}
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

/** Lowest legal bid rank given the auction so far, plus whether X/XX are legal (simplified). */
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

export function BidBox({ auction, onBid, result }: { auction?: AuctionDisplay; onBid: (call: string) => void; result?: { picked: string; answer: string } }) {
  const c = useTheme();
  const st = auctionState(auction);
  const minLevel = Math.max(1, Math.floor((st.last + 1) / 5) + 1);
  const [level, setLevel] = useState(Math.min(minLevel, 7));
  const tone = (call: string) => (result ? (call === result.answer ? c.good : call === result.picked ? c.bad : undefined) : undefined);
  const btn = (call: string, label: React.ReactNode, enabled: boolean, extra?: object) => {
    const t = tone(call);
    return (
      <Pressable
        key={call}
        disabled={!enabled || !!result}
        onPress={() => onBid(call)}
        accessibilityLabel={call}
        style={[{ flex: 1, backgroundColor: c.surface, borderRadius: 9, paddingVertical: 12, alignItems: 'center', opacity: enabled ? 1 : 0.25, borderWidth: 2, borderColor: t ?? 'transparent' }, shadow(c.dark), extra]}
      >
        {label}
      </Pressable>
    );
  };
  return (
    <View style={{ marginTop: 8, gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4, 5, 6, 7].map((l) => (
          <Pressable key={l} onPress={() => setLevel(l)} disabled={l < minLevel || !!result} style={{ flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center', backgroundColor: l === level ? c.gold : c.surface2, opacity: l < minLevel ? 0.3 : 1 }}>
            <Text style={{ fontFamily: font.bold, fontSize: 17, color: l === level ? '#1C1B22' : c.ink }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {STRAINS.map((s) => {
          const call = `${level}${s}`;
          const ok = bidRank(level, s) > st.last;
          return btn(
            call,
            <Text style={{ fontFamily: font.bold, fontSize: 18, color: s !== 'NT' && isRed(s) ? c.redSuit : c.ink }}>
              {level}
              {STRAIN_SYMBOL[s]}
            </Text>,
            ok,
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {btn('P', <Text style={{ fontFamily: font.bold, fontSize: 17, color: c.good }}>Pass</Text>, true, { flex: 2, backgroundColor: c.goodSoft })}
        {btn('X', <Text style={{ fontFamily: font.bold, fontSize: 17, color: c.bad }}>Dbl</Text>, st.canDouble, { backgroundColor: c.badSoft })}
        {btn('XX', <Text style={{ fontFamily: font.bold, fontSize: 17, color: c.bad }}>Rdbl</Text>, st.canRedouble, { backgroundColor: c.badSoft })}
      </View>
    </View>
  );
}

export function CallChip({ call }: { call: string }) {
  return <CallText call={call} size={20} />;
}

/** A playing card face. */
export function CardFace({ card, onPress, disabled, ring, small, back, style }: { card?: Card; onPress?: () => void; disabled?: boolean; ring?: string; small?: boolean; back?: boolean; style?: StyleProp<ViewStyle> }) {
  const w = small ? 34 : 44;
  const h = small ? 48 : 62;
  if (back || !card)
    return <View style={[{ width: w, height: h, borderRadius: 6, backgroundColor: '#2A3F8F', borderWidth: 2, borderColor: '#F4EFE6' }, style]} />;
  const red = isRed(card.suit);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityLabel={cardId(card)}
      style={({ pressed }) => [
        { width: w, height: h, borderRadius: 7, backgroundColor: '#FFFFFF', borderWidth: ring ? 3 : 1, borderColor: ring ?? '#D9D2C4', alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1, transform: [{ translateY: pressed ? -4 : 0 }] },
        shadow(false),
        style,
      ]}
    >
      <Text style={{ fontFamily: font.bold, fontSize: small ? 15 : 18, color: red ? '#C8102E' : '#1C1B22', lineHeight: small ? 17 : 21 }}>{rankLabel(card.rank)}</Text>
      <Text style={{ fontSize: small ? 14 : 17, color: red ? '#C8102E' : '#1C1B22', lineHeight: small ? 16 : 20 }}>{SUIT_SYMBOL[card.suit]}</Text>
    </Pressable>
  );
}

/** A hand laid out as tappable cards, one row per suit. */
export function CardHand({ cards, onPick, isEnabled, ringFor, small }: { cards: Card[]; onPick?: (c: Card) => void; isEnabled?: (c: Card) => boolean; ringFor?: (c: Card) => string | undefined; small?: boolean }) {
  return (
    <View style={{ gap: 6, alignItems: 'center' }}>
      {SUITS.map((s) => {
        const cs = suitCards(cards, s);
        if (!cs.length) return null;
        return (
          <View key={s} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 }}>
            {cs.map((cd) => (
              <CardFace key={cardId(cd)} card={cd} small={small} onPress={onPick ? () => onPick(cd) : undefined} disabled={isEnabled ? !isEnabled(cd) : false} ring={ringFor?.(cd)} />
            ))}
          </View>
        );
      })}
    </View>
  );
}
