/**
 * A shower of suits for a grand slam made: spades, hearts, diamonds and clubs falling and turning over the screen
 * for a few seconds, then gone. It never takes a touch, so the buttons under it work the whole time.
 * With Reduce motion on, nothing falls: the words on the result say it instead.
 */
import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, View, useWindowDimensions } from 'react-native';
import { SUIT_TEXT } from './glyph';
import { dur } from './motion';
import { useTheme } from './theme';
import type { Suit } from '../engine/cards';

const native = Platform.OS !== 'web';
const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
/** the black suits take the page's own ink, so they show on Dark as well as Light */
const colors = (ink: string): Record<Suit, string[]> => ({ S: [ink, '#5B6AD0'], C: [ink, '#1E9E5E'], H: ['#E0314B', '#FF5C73'], D: ['#E0314B', '#E8A317'] });

type Piece = { suit: Suit; color: string; x: number; size: number; delay: number; fall: number; drift: number; spin: number };

/** `pieces`: how many suits fall. Keyed by its parent, it plays once each time it mounts. */
export function SuitShower({ pieces = 44 }: { pieces?: number }) {
  const { width, height } = useWindowDimensions();
  const ink = useTheme().ink;
  const t = useRef(new Animated.Value(0)).current;
  const total = 3600;
  const list = useMemo<Piece[]>(
    () =>
      Array.from({ length: pieces }, (_, i) => {
        const suit = SUITS[i % 4];
        const fall = 1800 + Math.random() * 1600;
        return {
          suit,
          color: colors(ink)[suit][Math.random() < 0.5 ? 0 : 1],
          x: Math.random() * width,
          size: 18 + Math.random() * 20,
          delay: Math.random() * (total - fall),
          fall,
          drift: (Math.random() - 0.5) * 120,
          spin: (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 360),
        };
      }),
    // a new shower only when the screen's width changes, not on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pieces, width],
  );
  const off = dur(total) === 0;
  useEffect(() => {
    if (off) return;
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: total, easing: Easing.linear, useNativeDriver: native }).start();
  }, [t, off]);
  if (off) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden', zIndex: 200, elevation: 20 }}>
      {list.map((p, i) => {
        // each piece moves only during its own slice of the shared clock
        const a = p.delay / total;
        const b = (p.delay + p.fall) / total;
        const range = (out: [number, number]) => t.interpolate({ inputRange: [0, a, b, 1], outputRange: [out[0], out[0], out[1], out[1]] });
        return (
          <Animated.Text
            key={i}
            style={{
              position: 'absolute',
              left: p.x,
              top: -p.size * 1.5,
              fontSize: p.size,
              color: p.color,
              opacity: t.interpolate({ inputRange: [0, a, a + 0.001, b - 0.04, b, 1], outputRange: [0, 0, 1, 1, 0, 0] }),
              transform: [{ translateY: range([0, height + p.size * 3]) }, { translateX: range([0, p.drift]) }, { rotate: range([0, p.spin]).interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] }) }],
            }}
          >
            {SUIT_TEXT[p.suit]}
          </Animated.Text>
        );
      })}
    </View>
  );
}
