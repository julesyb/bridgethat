/**
 * The Bridge That mark, "the Hand", drawn live: two cards behind at -22 and +22 degrees, one upright on top
 * with a thin tile-coloured gap, a frame line and a spade. On first show the back cards fan out from behind,
 * like a hand being spread (skipped when the device asks for reduced motion).
 */
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const SPADE = 'M50 8C62 24 92 38 92 62c0 15-15 23-28 13l7 22H29l7-22C23 85 8 77 8 62 8 38 38 24 50 8z';

export function HandMark({ size = 96, tile = '#5B8CFF', ink = '#0B0B0D', animate = true }: { size?: number; tile?: string; ink?: string; animate?: boolean }) {
  const t = useRef(new Animated.Value(animate ? 0 : 1)).current;
  useEffect(() => {
    if (!animate) return;
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!alive) return;
        if (reduce) t.setValue(1);
        else Animated.timing(t, { toValue: 1, duration: 520, delay: 180, easing: Easing.out(Easing.back(1.4)), useNativeDriver: Platform.OS !== 'web' }).start();
      });
    return () => {
      alive = false;
    };
  }, [animate, t]);

  const S = size;
  const W = S * 0.256;
  const H = S * 0.383;
  const r = S * 0.026;
  const cx = S / 2;
  const cy = S * 0.485;
  const back = (dir: 1 | -1) => (
    <Animated.View
      style={{
        position: 'absolute',
        left: cx - W / 2,
        top: cy + S * 0.03 - H / 2,
        width: W,
        height: H,
        borderRadius: r,
        backgroundColor: ink,
        transform: [
          { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, dir * S * 0.2] }) },
          { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${dir * 22}deg`] }) },
        ],
      }}
    />
  );
  const gap = S * 0.02;
  return (
    <View accessibilityRole="image" accessibilityLabel="Bridge That" style={{ width: S, height: S, borderRadius: S * 0.24, backgroundColor: tile, overflow: 'hidden' }}>
      {back(-1)}
      {back(1)}
      <View style={{ position: 'absolute', left: cx - W / 2 - gap, top: cy - H / 2 - gap, width: W + 2 * gap, height: H + 2 * gap, borderRadius: r + gap, backgroundColor: tile, padding: gap }}>
        <View style={{ flex: 1, borderRadius: r, backgroundColor: ink, padding: S * 0.022 }}>
          <View style={{ flex: 1, borderRadius: r * 0.6, borderWidth: Math.max(1, S * 0.011), borderColor: tile, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={W * 0.5} height={W * 0.5} viewBox="0 0 100 100">
              <Path d={SPADE} fill={tile} />
            </Svg>
          </View>
        </View>
      </View>
    </View>
  );
}
