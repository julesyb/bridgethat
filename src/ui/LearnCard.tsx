/**
 * The Learn card of a skill lesson: one rule and the hand it is about.
 *
 *   12+ points: open.          the rule, large, ink only
 *   9 or fewer: pass.
 *
 *   [K][Q][9][7][4] [A][6]...   the hand, flat, suits grouped
 *
 *   12 points. Open.            one line, secondary ink
 *
 * Everything sits on one left edge, spaced on an 8-point scale. No boxes, no ornaments:
 * the cards are the only colour on the page. A list body ("- 22+: 2♣") is a two-column table.
 */
import { useState } from 'react';
import { Text, View, type TextStyle } from 'react-native';
import { font, size, useTheme } from './theme';
import { FadeIn } from './motion';
import { AuctionView } from './bridge';
import { PlayingCard } from './GameTable';
import type { AuctionDisplay } from '../content/types';
import { type Suit, parseHand, suitCards } from '../engine/cards';

/** U+FE0E asks for the text form of ♥ and ♦, not the emoji. */
const TEXT_GLYPH = '︎';

export interface LearnCardProps {
  title?: string;
  body: string;
  hand?: string;
  auction?: AuctionDisplay;
}

export function LearnCard({ title, body, hand, auction }: LearnCardProps) {
  const c = useTheme();
  const rows = body
    .split('\n')
    .filter((l) => l.trimStart().startsWith('- '))
    .map((l) => l.trimStart().slice(2));
  const isList = rows.length > 1;

  return (
    <FadeIn>
      {title ? <Plain text={title} style={{ fontFamily: font.display, fontSize: size.title + 2, lineHeight: Math.round((size.title + 2) * 1.25), letterSpacing: -0.3, color: c.ink }} /> : null}
      {auction ? (
        <View style={{ marginTop: 24 }}>
          <AuctionView a={auction} />
        </View>
      ) : null}
      {hand ? (
        <View style={{ marginTop: 32 }}>
          <HandRow hand={hand} />
        </View>
      ) : null}
      {isList ? (
        <View style={{ marginTop: 32 }}>
          {rows.map((r, i) => {
            const at = r.search(/\s?:\s/);
            const left = at < 0 ? r : r.slice(0, at);
            const right = at < 0 ? '' : r.slice(at).replace(/^\s?:\s/, '');
            return (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 16, paddingVertical: 14, borderTopWidth: 1, borderTopColor: c.line, borderBottomWidth: i === rows.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
                <Plain text={left} style={{ flex: 1, fontFamily: font.regular, fontSize: size.body, lineHeight: size.body * 1.4, color: c.inkSoft }} />
                <Plain text={right} style={{ flex: 1, fontFamily: font.semibold, fontSize: size.body, lineHeight: size.body * 1.4, color: c.ink, textAlign: 'right' }} />
              </View>
            );
          })}
        </View>
      ) : body ? (
        <Plain text={body} style={{ marginTop: hand ? 16 : 24, fontFamily: font.regular, fontSize: size.body, lineHeight: size.body * 1.5, color: c.inkSoft }} />
      ) : null}
    </FadeIn>
  );
}

/** Lesson text without its ** marks; red suit symbols in red. Emphasis comes from size and position, not colour. */
function Plain({ text, style }: { text: string; style: TextStyle }) {
  const c = useTheme();
  return (
    <Text style={style}>
      {text
        .replace(/\*\*/g, '')
        // a call stays on the line with the word before it: "open 1♥", never "open / 1♥"
        .replace(/ ([1-7](?:♣|♦|♥|♠|NT|SA))/g, '\u00A0$1')
        .split(/([♥♦♠♣])/g)
        .map((g, j) => (g === '♥' || g === '♦' ? <Text key={j} style={{ color: c.heart }}>{g + TEXT_GLYPH}</Text> : g === '♠' || g === '♣' ? g + TEXT_GLYPH : g))}
    </Text>
  );
}

const ORDER: Suit[] = ['S', 'H', 'C', 'D']; // black, red, black, red

/**
 * A hand laid flat in one row, suits grouped with a small gap between them, sized to fit the width it is given.
 * Used on the Learn card and for the hand in a skill lesson's Do questions, so the two look the same.
 */
export function HandRow({ hand }: { hand: string }) {
  const [width, setWidth] = useState(0);
  let cards;
  try {
    cards = parseHand(hand);
  } catch {
    return null;
  }
  const groups = ORDER.map((s) => suitCards(cards, s)).filter((g) => g.length);
  const n = cards.length;
  const gaps = groups.length - 1;
  const suitGap = 8;
  // cards overlap so the whole hand fits; each shows at least its corner (rank and suit)
  const w = Math.min(56, Math.max(40, width / 6));
  const step = n > 1 ? Math.min(w * 0.62, (width - w - gaps * suitGap) / (n - 1)) : 0;
  const h = Math.round(w * 1.4);

  let x = 0;
  const placed = groups.flatMap((g, gi) =>
    g.map((cd, ci) => {
      const left = x;
      x += step;
      if (ci === g.length - 1 && gi < gaps) x += suitGap;
      return { cd, left };
    }),
  );

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: h }}>
      {width > 0
        ? placed.map(({ cd, left }) => (
            <View key={`${cd.suit}${cd.rank}`} style={{ position: 'absolute', left, top: 0 }}>
              <PlayingCard card={cd} w={w} h={h} />
            </View>
          ))
        : null}
    </View>
  );
}
