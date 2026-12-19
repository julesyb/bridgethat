/** Bridge visuals: playing cards, hands, the auction and the bidding box. All styling from theme tokens. */
import { useRef, useState } from 'react';
import { SUIT_TEXT } from './glyph';
import { textSuits } from './glyph';
import { Pressable, ScrollView, Text, View, ViewStyle, StyleProp, useWindowDimensions } from 'react-native';
import { font, lean, onFill, onFillInk, paper, radius, size, textScale, useTheme } from './theme';
import type { AuctionDisplay } from '../content/types';
import {
  type Card, type Suit, SUITS, isRed, parseHand, hcp, suitCards, parseCall, bidRank, STRAINS, cardId, cardSpoken, handSpoken } from '../engine/cards';
import { decorative } from './a11y';
import { callText, rankText, seatName, strainText, t } from '../i18n';


export function SuitSym({ suit, size: s = 18 }: { suit: Suit; size?: number }) {
  const c = useTheme();
  return <Text style={{ color: isRed(suit) ? c.heart : c.spade, fontSize: s, fontFamily: font.bold }}>{SUIT_TEXT[suit]}</Text>;
}

/** A hand written out in four suit lines (used off the table, in quizzes). */
export function HandView({ hand, compact, showHcp, label, style }: { hand: string | Card[]; compact?: boolean; showHcp?: boolean; label?: string; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  let cards: Card[] = [];
  try {
    cards = typeof hand === 'string' ? parseHand(hand) : hand;
  } catch {
    return <Text style={{ color: c.bad }}>{String(hand)}</Text>;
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
            <Text style={{ fontFamily: font.number, fontSize: s, color: c.ink, letterSpacing: compact ? 0.5 : 2, lineHeight: s * 1.45 }}>{cs.length ? cs.map((x) => rankText(x.rank)).join(' ') : t('hand.void')}</Text>
          </View>
        );
      })}
      {showHcp ? <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, marginTop: 4 }}>{t(hcp(cards) === 1 ? 'bid.pointOne' : 'bid.points', { n: hcp(cards) })}</Text> : null}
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
    label = textSuits(callText(call));
    red = p.type === 'bid' && isRed(p.strain!);
  } catch {
    /* raw */
  }
  const ink = color ?? c.ink;
  if (red) return <Text style={{ fontFamily: font.semibold, fontSize: s, color: ink }}>{label[0]}<Text style={{ color: c.heart }}>{label.slice(1)}</Text></Text>;
  return <Text style={{ fontFamily: font.semibold, fontSize: s, color: ink }}>{label}</Text>;
}

/** Auction grid, columns West North East South. */
/**
 * `large`: the bidding-screen version. It carries the board facts in its top band (board, dealer, vulnerability),
 * marks the dealer, shows vulnerable seats in red as on a real board, and leaves an outlined slot where your call goes.
 */
/** `you`: the seat marked You in the large view (South unless a live room seats you elsewhere; null marks nobody). */
/** `dense`: the large view with tighter spacing, for a small phone held sideways. */
/** `who`: a second line under a seat's name, saying who sits there (a friend's name, or Computer) at a live table. */
/** `onPick`: makes each call tappable (to ask what it means); `picked` is the call number shown as chosen. */
/** A call as a player writes it on the sheet: the level and letters by hand, the suit drawn beside it. */
function WrittenCall({ call, size: s }: { call: string; size: number }) {
  let label = call;
  let suit = '';
  let red = false;
  try {
    const p = parseCall(call);
    label = textSuits(callText(call));
    if (p.type === 'bid' && p.strain !== 'NT') {
      suit = label.slice(1);
      label = label[0];
      red = isRed(p.strain!);
    }
  } catch {
    /* raw */
  }
  return (
    <Text style={{ fontFamily: font.hand, fontSize: s, lineHeight: s + 4, color: paper.pen }}>
      {label}
      {suit ? <Text style={{ fontFamily: font.regular, fontSize: s - 6, color: red ? paper.penRed : paper.pen }}>{suit}</Text> : null}
    </Text>
  );
}

export function AuctionView({ a, large, dense, board, vul, explain = false, you = 'S', who, onPick, picked, fill, written, maxLines }: { /** a short screen: never taller than this many lines; a longer auction shows its latest rounds and the earlier ones scroll */ maxLines?: number; /** stretch to the height of the row it sits in */ fill?: boolean; /** at the table: paper, ruled lines, and the calls in handwriting, as a player keeps the auction */ written?: boolean | number; onPick?: (index: number) => void; picked?: number | null; who?: Partial<Record<string, string>>; a: AuctionDisplay; large?: boolean; dense?: boolean; board?: number; vul?: 'None' | 'NS' | 'EW' | 'Both'; explain?: boolean; you?: string | null }) {
  const c = useTheme();
  const order = ['W', 'N', 'E', 'S'];
  const names: Record<string, string> = { W: seatName('W'), N: seatName('N'), E: seatName('E'), S: seatName('S') };
  const pad = order.indexOf(a.dealer);
  const cells: (string | null)[] = [...Array(pad).fill(null), ...a.calls];
  const rows: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 4) rows.push(cells.slice(i, i + 4));
  const isVul = (seat: string) => vul === 'Both' || (vul === 'NS' && (seat === 'N' || seat === 'S')) || (vul === 'EW' && (seat === 'E' || seat === 'W'));
  const callSize = large ? (dense ? size.body + 2 : size.heading + 3) : 17;
  // written down: blank ruled lines fill the sheet below what has been called so far
  const open = written ? Math.max(rows.length + 1, typeof written === 'number' ? written : 4) : rows.length;
  // capped: no blank line is kept under a long auction, so the latest round is the last thing on the sheet
  const capped = !!maxLines && open > maxLines;
  const lines = capped ? Math.max(rows.length, maxLines!) : open;
  const scroller = useRef<React.ElementRef<typeof ScrollView>>(null);
  const hand = callSize + 7; // the handwriting face runs small
  return (
    <View style={{ flexGrow: fill ? 1 : 0, backgroundColor: written ? (c.dark ? paper.dark : paper.light) : c.surface, borderRadius: radius.card, marginVertical: 8, overflow: 'hidden', borderWidth: 1, borderColor: written ? paper.edge : c.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: large ? (dense ? 5 : 10) : 6, borderBottomWidth: written ? 2 : explain ? 0 : 1, borderBottomColor: written ? paper.print : c.line }}>
        {order.map((seat) => {
          const red = large && isVul(seat);
          return (
            <View key={seat} style={{ flex: 1, alignItems: 'center' }}>
              {/* every seat gets the same slots, so names, red lines and labels line up across the row */}
              <View style={{ height: large ? 34 : 22, justifyContent: 'center', paddingHorizontal: 2, borderBottomWidth: large ? 3 : 0, borderBottomColor: red ? c.heart : 'transparent' }}>
                {large && seat === you ? (
                  <View style={{ backgroundColor: onFill(c), borderRadius: 999, paddingHorizontal: 12, height: 26, justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: onFillInk(c) }}>{t('seat.you')}</Text>
                  </View>
                ) : (
                  <Text style={{ fontFamily: font.semibold, fontSize: large ? size.small : size.tiny, color: red ? (written ? paper.penRed : c.heart) : written ? paper.print : seat === (you ?? 'S') ? c.ink : c.inkSoft }}>{names[seat]}</Text>
                )}
              </View>
              {large && who ? (
                <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: size.tiny, color: written ? paper.print : c.inkSoft, marginTop: 2, maxWidth: '96%' }}>{who[seat] ?? ' '}</Text>
              ) : null}
              {large ? (
                <View style={{ height: dense ? 18 : 22, justifyContent: 'center', marginTop: dense ? 1 : 4 }}>
                  {seat === a.dealer ? (
                    <View accessibilityLabel={t('seat.dealer')} style={{ backgroundColor: written ? 'rgba(86,103,138,0.14)' : c.surfaceAlt, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 }}>
                      <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, color: written ? paper.pen : c.ink }}>{t('seat.dealer')}</Text>
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      {large && explain ? (
        <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 4, borderBottomWidth: 1, borderBottomColor: written ? paper.rule : c.line }}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: written ? paper.pen : c.ink }}>{t('bid.explainBoard', { n: board ?? '' })}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: written ? paper.pen : c.ink, lineHeight: size.small * 1.4 }}>{t('bid.explainDealer', { seat: names[a.dealer] })}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: written ? paper.pen : c.ink, lineHeight: size.small * 1.4 }}>
            {vul === 'None' ? t('bid.explainNoVul') : t('bid.explainVul', { side: t(vul === 'NS' ? 'vul.NS' : vul === 'EW' ? 'vul.EW' : 'vul.both') })}
          </Text>
        </View>
      ) : null}
      {(() => {
        const sheet = (
      <View style={{ paddingVertical: written ? 0 : large ? 6 : 4 }}>
        {Array.from({ length: lines }, (_, i) => rows[i] ?? [null, null, null, null]).map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', paddingVertical: written ? 0 : large ? 6 : 3, minHeight: written ? hand * 1.75 : large ? callSize * (dense ? 1.4 : 1.7) : undefined, alignItems: written ? 'stretch' : 'center', borderBottomWidth: written ? 1 : 0, borderBottomColor: paper.rule }}>
            {[0, 1, 2, 3].map((j) => {
              const index = i * 4 + j - pad;
              const tappable = !!onPick && !!r[j] && r[j] !== '?';
              const chosen = tappable && picked === index;
              return (
              <Pressable key={j} disabled={!tappable} onPress={() => onPick?.(index)} accessibilityRole={tappable ? 'button' : undefined} accessibilityLabel={tappable ? t('bid.whatMeans', { call: callText(r[j]!) }) : undefined} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderLeftWidth: written && j ? 1 : 0, borderLeftColor: paper.rule }}>
                <View style={[{ paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10, backgroundColor: chosen ? (written ? 'rgba(86,103,138,0.14)' : c.surfaceAlt) : 'transparent' }, written && r[j] && r[j] !== '?' ? lean(i * 4 + j) : null]}>
                {r[j] === '?' ? (
                  <View accessibilityLabel={t('bid.yourCall')} style={{ width: callSize * 2.6, height: callSize * 1.5, borderRadius: 10, borderWidth: 2, borderColor: c.primary, borderStyle: 'dashed' }} />
                ) : written && r[j] === 'P' ? (
                  <Text style={{ fontFamily: font.hand, fontSize: hand - 2, lineHeight: hand + 2, color: paper.print }}>{t('call.pass')}</Text>
                ) : written && r[j] ? (
                  <WrittenCall call={r[j]!} size={hand} />
                ) : r[j] === 'P' ? (
                  <Text style={{ fontFamily: font.medium, fontSize: callSize - 4, color: c.inkSoft }}>{t('call.pass')}</Text>
                ) : r[j] ? (
                  <CallText call={r[j]!} size={callSize} />
                ) : (
                  <Text> </Text>
                )}
                </View>
              </Pressable>
              );
            })}
          </View>
        ))}
      </View>
        );
        if (!capped) return sheet;
        const row = (written ? hand * 1.75 : callSize * 1.7 + 12) + 1;
        return (
          <ScrollView ref={scroller} style={{ maxHeight: maxLines! * row }} onLayout={() => scroller.current?.scrollToEnd({ animated: false })} onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}>
            {sheet}
          </ScrollView>
        );
      })()}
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
/** `noPass`: at the table Pass has its own place beside "Your turn", away from the bids, so the box leaves it out. */
export function BidBox({ auction, onBid, result, glow, large, noPass, chosen }: { auction?: AuctionDisplay; onBid: (call: string) => void; result?: { picked: string; answer: string }; glow?: string; large?: boolean; noPass?: boolean; /** at the table a tap only chooses a call (a separate button places it): the chosen one is marked */ chosen?: string | null }) {
  const c = useTheme();
  const st = auctionState(auction);
  const minLevel = Math.max(1, Math.floor((st.last + 1) / 5) + 1);
  const glowLevel = glow && /^[1-7]/.test(glow) ? Number(glow[0]) : null;
  const [picked, setLevel] = useState(Math.min(glowLevel ?? minLevel, 7));
  // once the bidding has gone past the chosen level, the next level up is chosen for you
  const level = Math.min(Math.max(picked, minLevel), 7);
  const ringFor = (call: string) => (result ? (call === result.answer ? c.good : call === result.picked ? c.bad : undefined) : glow === call ? c.accent : undefined);
  const key = (call: string, label: React.ReactNode, enabled: boolean, extra?: object) => {
    const ring = ringFor(call);
    return (
      <Pressable
        key={call}
        testID={`call-${call}`}
        disabled={!enabled || !!result}
        onPress={() => onBid(call)}
        accessibilityRole="button"
        accessibilityLabel={call === 'P' ? t('call.pass') : call === 'X' ? t('call.doubleSpoken') : call === 'XX' ? t('call.redoubleSpoken') : callText(call)}
        aria-disabled={!enabled || !!result}
        aria-selected={chosen === undefined ? undefined : chosen === call}
        // a call you can't make is an empty outline at half strength: still readable in dark mode, clearly off
        style={[{ flex: 1, minHeight: 44, justifyContent: 'center', backgroundColor: !enabled ? 'transparent' : chosen === call ? c.surfaceAlt : c.surface, borderRadius: 12, paddingVertical: large ? 16 : 13, alignItems: 'center', opacity: enabled ? 1 : 0.5, borderWidth: ring || chosen === call ? 2.5 : 1, borderColor: chosen === call ? c.primary : ring ?? c.line }, extra]}
      >
        {label}
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 8 }}>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4, 5, 6, 7].map((l) => (
          <Pressable
            key={l}
            testID={`bid-level-${l}`}
            onPress={() => setLevel(l)}
            disabled={l < minLevel || !!result}
            accessibilityRole="radio"
            accessibilityLabel={t('bid.levelSpoken', { n: l })}
            aria-checked={l === level}
            aria-disabled={l < minLevel || !!result}
            style={{ flex: 1, minHeight: 44, justifyContent: 'center', paddingVertical: large ? 11 : 9, borderRadius: radius.chip, alignItems: 'center', backgroundColor: l === level ? c.primary : l < minLevel ? 'transparent' : c.surfaceAlt, opacity: l < minLevel ? 0.5 : 1, borderWidth: glowLevel === l && l !== level ? 2 : l < minLevel ? 1 : 0, borderColor: glowLevel === l && l !== level ? c.accent : c.line }}>
            <Text style={{ fontFamily: font.semibold, fontSize: large ? size.body + 1 : size.small, color: l === level ? c.onPrimary : c.ink }}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {STRAINS.map((s) =>
          key(
            `${level}${s}`,
            <Text style={{ fontFamily: font.semibold, fontSize: large ? size.heading + 1 : size.body, lineHeight: Math.round((large ? size.heading + 1 : size.body) * 1.25), color: s !== 'NT' && isRed(s) ? c.heart : c.ink }}>
              {level}
              {textSuits(strainText(s))}
            </Text>,
            bidRank(level, s) > st.last,
          ),
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {noPass ? null : key('P', <Text style={{ fontFamily: font.semibold, fontSize: large ? size.body + 1 : size.body - 1, color: c.ink }}>{t('call.pass')}</Text>, true, { flex: 2 })}
        {key('X', <Text style={{ fontFamily: font.semibold, fontSize: large ? size.body + 1 : size.body - 1, color: c.ink }}>{t('call.double')}</Text>, st.canDouble)}
        {key('XX', <Text style={{ fontFamily: font.semibold, fontSize: large ? size.body + 1 : size.body - 1, color: c.ink }}>{t('call.redouble')}</Text>, st.canRedouble)}
      </View>
    </View>
  );
}

/** One playing card. */
/** A card's size at Standard text; Settings > Text size scales the whole card, so its rank and suit grow with the words around it. */
const CARD_W = { normal: 46, small: 32 };
const CARD_H = { normal: 66, small: 46 };
/** room a card's corner takes across at Standard text: its padding and the widest rank ("10") */
const CORNER_W = { normal: 27, small: 20 };

/** `scale`: how big to draw the card, 1 at Standard; by default it follows Settings > Text size */
export function CardFace({ card, onPress, disabled, dimmed, ring, small, back, lifted, style, scale }: { card?: Card; onPress?: () => void; disabled?: boolean; dimmed?: boolean; ring?: string; small?: boolean; back?: boolean; lifted?: boolean; style?: StyleProp<ViewStyle>; scale?: number }) {
  const c = useTheme();
  const k = scale ?? textScale();
  const kind = small ? 'small' : 'normal';
  const w = Math.round(CARD_W[kind] * k);
  const h = Math.round(CARD_H[kind] * k);
  if (back || !card) return <View {...decorative} style={[{ width: w, height: h, borderRadius: radius.playingCard, backgroundColor: c.cardBack, borderWidth: 2, borderColor: c.cardFace }, style]} />;
  const red = isRed(card.suit);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={cardSpoken(card)}
      aria-disabled={onPress ? !!disabled : undefined}
      style={({ pressed }) => [
        { width: w, height: h, borderRadius: radius.playingCard, backgroundColor: c.cardFace, borderWidth: ring ? 2.5 : 1, borderColor: ring ?? 'rgba(0,0,0,0.14)', paddingTop: (small ? 3 : 5) * k, paddingLeft: (small ? 4 : 6) * k, transform: [{ translateY: pressed || lifted ? -8 : 0 }] },
        style,
      ]}
    >
      {/* the card is drawn to size, so the phone's own text size must not grow its corner past the edge */}
      <Text allowFontScaling={false} style={{ fontFamily: font.number, fontSize: (small ? 14 : 18) * k, color: red ? c.cardRed : c.cardInk, lineHeight: (small ? 16 : 20) * k }}>{rankText(card.rank)}</Text>
      <Text allowFontScaling={false} style={{ fontSize: (small ? 13 : 16) * k, color: red ? c.cardRed : c.cardInk, lineHeight: (small ? 15 : 19) * k }}>{SUIT_TEXT[card.suit]}</Text>
      {dimmed ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: radius.playingCard - 1, backgroundColor: c.dark ? 'rgba(11,11,13,0.55)' : 'rgba(255,255,255,0.6)' }} /> : null}
    </Pressable>
  );
}

/** Suit order on a fanned hand alternates colors so suits are easy to tell apart. */
const FAN_ORDER: Suit[] = ['S', 'H', 'C', 'D'];

/** A hand fanned in one overlapping row, the way you hold cards. */
export function FanHand({ cards, onPick, isEnabled, isDimmed, ringFor, small, maxWidth }: { cards: Card[]; onPick?: (c: Card) => void; isEnabled?: (c: Card) => boolean; isDimmed?: (c: Card) => boolean; ringFor?: (c: Card) => string | undefined; small?: boolean; maxWidth?: number }) {
  const { width } = useWindowDimensions();
  const avail = Math.min(maxWidth ?? 520, width - 40);
  const kind = small ? 'small' : 'normal';
  const sorted = FAN_ORDER.flatMap((s) => suitCards(cards, s));
  const stepFor = (w: number) => (sorted.length > 1 ? Math.min(w + 4, (avail - w) / (sorted.length - 1)) : 0);
  // the cards grow with Settings > Text size as far as each one's corner still shows clear of the next card;
  // on a narrow phone a long hand keeps its Standard size rather than hide its ranks
  const k = Math.max(1, Math.min(textScale(), stepFor(CARD_W[kind]) / CORNER_W[kind]));
  const w = Math.round(CARD_W[kind] * k);
  const step = stepFor(w);
  // a hand to look at, not play from, is read as one line, suit by suit, instead of thirteen separate cards
  const whole = !onPick ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel: handSpoken(cards) } : {};
  return (
    <View {...whole} style={{ flexDirection: 'row', justifyContent: 'center', paddingTop: 10 }}>
      {sorted.map((cd, i) => (
        <View key={cardId(cd)} {...(onPick ? {} : decorative)} style={{ marginLeft: i === 0 ? 0 : step - w }}>
          <CardFace card={cd} small={small} scale={k} onPress={onPick ? () => onPick(cd) : undefined} disabled={isEnabled ? !isEnabled(cd) : false} dimmed={isDimmed?.(cd)} ring={ringFor?.(cd)} />
        </View>
      ))}
    </View>
  );
}

/** Kept for quiz screens: rows by suit. */
export function CardHand({ cards, onPick, isEnabled, isDimmed, ringFor, small }: { cards: Card[]; onPick?: (c: Card) => void; isEnabled?: (c: Card) => boolean; isDimmed?: (c: Card) => boolean; ringFor?: (c: Card) => string | undefined; small?: boolean }) {
  const whole = !onPick ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel: handSpoken(cards) } : {};
  return (
    <View {...whole} style={{ gap: 6, alignItems: 'center' }}>
      {SUITS.map((s) => {
        const cs = suitCards(cards, s);
        if (!cs.length) return null;
        return (
          <View key={s} {...(onPick ? {} : decorative)} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 }}>
            {cs.map((cd) => (
              <CardFace key={cardId(cd)} card={cd} small={small} onPress={onPick ? () => onPick(cd) : undefined} disabled={isEnabled ? !isEnabled(cd) : false} dimmed={isDimmed?.(cd)} ring={ringFor?.(cd)} />
            ))}
          </View>
        );
      })}
    </View>
  );
}
