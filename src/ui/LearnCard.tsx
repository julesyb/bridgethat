/**
 * The Learn card of a skill lesson. One rule, set large, and the hand it is about.
 *
 *   RULE 1 OF 2 ───────────────
 *   12+ points: open.            the rule, key numbers in green
 *   9 or fewer: pass.
 *   ┌ felt ─────────────────────┐
 *   │ YOUR HAND          12 HCP │
 *   │   (the hand, dealt in)    │
 *   │ 12 points. Open  [1♠]     │  the example, ending on the call as a bidding card
 *   └───────────────────────────┘
 *
 * A body written as a list ("- 22+: 2♣") becomes a ruled chart instead: condition, leader dots, result.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Text, View, type TextStyle } from 'react-native';
import { font, size, useTheme } from './theme';
import { dur } from './motion';
import { AuctionView } from './bridge';
import { PlayingCard } from './GameTable';
import type { AuctionDisplay } from '../content/types';
import { type Card, type Suit, parseHand, hcp, suitCards } from '../engine/cards';
import { t } from '../i18n';

const native = Platform.OS !== 'web';
const TEXT_GLYPH = '\uFE0E';
/** A call written in lesson text: 1♠, 2NT, 3♦ (or 1SA in French). */
const CALL = /^[1-7](?:♣|♦|♥|♠|NT|SA)$/;
const TRAILING_CALL = /^([\s\S]*?)\s*([1-7](?:♣|♦|♥|♠|NT|SA))\.?$/;

export interface LearnCardProps {
  title?: string;
  body: string;
  hand?: string;
  auction?: AuctionDisplay;
  /** 1-based place among the lesson's Learn cards, and how many there are */
  n: number;
  total: number;
}

export function LearnCard({ title, body, hand, auction, n, total }: LearnCardProps) {
  const c = useTheme();
  const rows = body.split('\n').filter((l) => l.trimStart().startsWith('- '));
  const isList = rows.length > 1;
  const cards = useMemo(() => {
    try {
      return hand ? parseHand(hand) : null;
    } catch {
      return null;
    }
  }, [hand]);

  return (
    <View style={{ gap: 22 }}>
      <Rise delay={0}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, letterSpacing: 1.8, color: c.brandText, textTransform: 'uppercase' }}>
            {total > 1 ? t('learn.rule', { n, total }) : t('learn.ruleOne')}
          </Text>
          <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
          <Text style={{ fontSize: size.tiny, letterSpacing: 4, color: c.inkFaint }}>
            <Text>{'♠' + TEXT_GLYPH}</Text>
            <Text style={{ color: c.heart }}>{'♥' + TEXT_GLYPH}</Text>
            <Text style={{ color: c.heart }}>{'♦' + TEXT_GLYPH}</Text>
            <Text>{'♣' + TEXT_GLYPH}</Text>
          </Text>
        </View>
      </Rise>

      {title ? (
        <Rise delay={60}>
          <Marked text={title} style={{ fontFamily: font.display, fontSize: size.title + 4, lineHeight: (size.title + 4) * 1.22, letterSpacing: -0.4, color: c.ink }} />
        </Rise>
      ) : null}

      {auction ? (
        <Rise delay={120}>
          <AuctionView a={auction} />
        </Rise>
      ) : null}

      {cards ? (
        <Rise delay={140}>
          <Felt cards={cards} example={isList ? undefined : body} />
        </Rise>
      ) : isList ? (
        <Rise delay={140}>
          <Chart rows={rows.map((r) => r.trimStart().slice(2))} />
        </Rise>
      ) : (
        <Rise delay={140}>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ width: 3, borderRadius: 2, backgroundColor: c.brand }} />
            <Marked text={body} style={{ flex: 1, fontFamily: font.medium, fontSize: size.body + 1, lineHeight: (size.body + 1) * 1.45, color: c.inkSoft }} />
          </View>
        </Rise>
      )}
    </View>
  );
}

/* ------------------------------------------------------------------ */

/** Text where **marked** words turn green and red suit symbols turn red. */
function Marked({ text, style }: { text: string; style: TextStyle }) {
  const c = useTheme();
  const suits = (s: string, key: string, _bold: boolean) =>
    s.split(/([♥♦♠♣])/g).map((g, j) =>
      // suits keep their own colours, even inside a green phrase; U+FE0E keeps ♥ and ♦ as text, not emoji
      g === '♥' || g === '♦' ? (
        <Text key={`${key}${j}`} style={{ color: c.heart }}>{g + TEXT_GLYPH}</Text>
      ) : g === '♠' || g === '♣' ? (
        <Text key={`${key}${j}`} style={{ color: c.spade }}>{g + TEXT_GLYPH}</Text>
      ) : (
        g
      ),
    );
  return (
    <Text style={style}>
      {text.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <Text key={i} style={{ color: c.brandText, fontFamily: style.fontFamily === font.display ? font.display : font.semibold }}>
            {suits(p.slice(2, -2), `b${i}`, true)}
          </Text>
        ) : (
          <Text key={i}>{suits(p, `p${i}`, false)}</Text>
        ),
      )}
    </Text>
  );
}

/** A call as a card from the bidding box: white face, the suit in its colour. */
function BidCard({ call, scale = 1 }: { call: string; scale?: number }) {
  const c = useTheme();
  const level = call[0];
  const strain = call.slice(1);
  const red = strain === '♥' || strain === '♦';
  const fs = 17 * scale;
  return (
    <View
      style={{
        backgroundColor: c.cardFace,
        borderRadius: 7 * scale,
        paddingHorizontal: 11 * scale,
        paddingVertical: 4 * scale,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.12)',
        borderBottomWidth: 3,
        borderBottomColor: 'rgba(0,0,0,0.18)',
        shadowColor: '#000',
        shadowOpacity: 0.16,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
        elevation: 2,
      }}
    >
      <Text style={{ fontFamily: font.number, fontSize: fs, lineHeight: fs * 1.2, color: c.cardInk }}>
        {level}
        <Text style={{ color: red ? c.cardRed : c.cardInk }}>{strain.length === 1 ? strain + TEXT_GLYPH : strain}</Text>
      </Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */

const ORDER: Suit[] = ['S', 'H', 'C', 'D']; // black, red, black, red: no two same-colour suits side by side

/** The hand on a strip of the table's green felt, with its point count and the example under it. */
export function HandFelt({ hand, example, showHcp = true }: { hand: string; example?: string; showHcp?: boolean }) {
  const cards = useMemo(() => {
    try {
      return parseHand(hand);
    } catch {
      return null;
    }
  }, [hand]);
  return cards ? <Felt cards={cards} example={example} showHcp={showHcp} /> : null;
}

function Felt({ cards, example, showHcp = true }: { cards: Card[]; example?: string; showHcp?: boolean }) {
  const c = useTheme();
  const m = example?.match(TRAILING_CALL);
  // the fan is sized to the felt it lies on, so it never spills over on a wide screen
  const [inner, setInner] = useState(0);
  return (
    <View onLayout={(e) => setInner(e.nativeEvent.layout.width - 32)} style={{ backgroundColor: c.table, borderRadius: 24, paddingTop: 14, paddingBottom: 18, paddingHorizontal: 16, borderWidth: 1, borderColor: c.tableRim, overflow: 'hidden' }}>
      {/* a faint inner rim, like the edge of a real table */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 6, right: 6, top: 6, bottom: 6, borderRadius: 19, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 }}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, letterSpacing: 1.6, color: 'rgba(11,11,13,0.62)', textTransform: 'uppercase' }}>{t('learn.yourHand')}</Text>
        {showHcp ? (
          <View style={{ backgroundColor: 'rgba(255,255,255,0.55)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
            <Text style={{ fontFamily: font.number, fontSize: size.tiny + 1, color: c.tableInk }}>{t('learn.hcp', { n: hcp(cards) })}</Text>
          </View>
        ) : null}
      </View>
      {inner > 0 ? <Fan cards={cards} avail={inner} /> : null}
      {example ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 4 }}>
          <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.tableInk, textAlign: 'center' }}>{m ? m[1] : example}</Text>
          {m ? <BidCard call={m[2]} /> : null}
        </View>
      ) : null}
    </View>
  );
}

/** The hand dealt out from the middle into a gentle arc, one card after another. */
function Fan({ cards, avail: room }: { cards: Card[]; avail: number }) {
  const sorted = ORDER.flatMap((s) => suitCards(cards, s));
  const n = sorted.length;
  const avail = Math.min(room, 520);
  const w = Math.max(42, Math.min(64, avail / 5));
  const h = w * 1.42;
  const step = n > 1 ? Math.min(w * 0.7, (avail - w) / (n - 1)) : 0;
  const span = w + step * (n - 1);
  const mid = (n - 1) / 2;
  const deal = useRef(sorted.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.stagger(
      dur(38),
      deal.map((v) => Animated.timing(v, { toValue: 1, duration: dur(320), easing: Easing.out(Easing.cubic), useNativeDriver: native })),
    ).start();
  }, [deal]);

  return (
    <View style={{ height: h * 1.2, width: span, alignSelf: 'center', marginTop: 16, marginBottom: 6 }}>
      {sorted.map((cd, i) => {
        const k = n > 1 ? (i - mid) / mid : 0; // -1 at the left end, 1 at the right
        const x = i * step;
        const lift = k * k * h * 0.1; // the ends sit lower: an arc, as held in the hand
        const rot = k * 10;
        const v = deal[i];
        return (
          <Animated.View
            key={`${cd.suit}${cd.rank}`}
            style={{
              position: 'absolute',
              left: x,
              top: lift,
              opacity: v,
              transform: [
                { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [span / 2 - w / 2 - x, 0] }) },
                { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }) },
                { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${rot}deg`] }) },
              ],
            }}
          >
            <PlayingCard card={cd} w={w} h={h} />
          </Animated.View>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ */

/** A list body as a chart: condition on the left, dotted leader, result on the right. A bare call shows as a bidding card. */
function Chart({ rows }: { rows: string[] }) {
  const c = useTheme();
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: 20, borderWidth: 1, borderColor: c.line, paddingVertical: 6, paddingHorizontal: 18 }}>
      {rows.map((r, i) => {
        const at = r.search(/\s?:\s/);
        const left = at < 0 ? r : r.slice(0, at);
        const right = at < 0 ? '' : r.slice(at).replace(/^\s?:\s/, '');
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
            <Marked text={left} style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink, flexShrink: 0, maxWidth: '48%' }} />
            <View style={{ flex: 1, minWidth: 16, overflow: 'hidden', height: 4, flexDirection: 'row', gap: 4, alignItems: 'center' }}>
              {Array.from({ length: 40 }, (_, k) => (
                <View key={k} style={{ width: 2, height: 2, borderRadius: 1, backgroundColor: c.inkFaint, opacity: 0.6 }} />
              ))}
            </View>
            {CALL.test(right) ? (
              <BidCard call={right} scale={0.9} />
            ) : (
              <Marked text={right} style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkSoft, textAlign: 'right', flexShrink: 1 }} />
            )}
          </View>
        );
      })}
    </View>
  );
}

/** Content rising into place, staggered by `delay`. */
function Rise({ children, delay }: { children: ReactNode; delay: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: dur(360), delay: dur(delay), easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [v, delay]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>{children}</Animated.View>;
}
