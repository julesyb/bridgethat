/**
 * The two transitions the app uses, so nothing ever snaps or blinks:
 * FadeIn for a screen or a block of content appearing, SlideUp for a sheet rising from the bottom.
 * Short and calm (150 to 280ms). Give FadeIn a `key` that changes when its content changes.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { motion } from './theme';

const native = Platform.OS !== 'web';

/** The system's Reduce motion setting. When on, things still change but without sliding or flying. */
let reduced = false;
AccessibilityInfo.isReduceMotionEnabled?.().then((v) => (reduced = !!v)).catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => (reduced = !!v));
/** A duration that drops to zero when Reduce motion is on. */
export const dur = (ms: number) => (reduced ? 0 : ms);

export function FadeIn({ children, style, rise = 8, duration = motion.base, delay = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; rise?: number; duration?: number; delay?: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: dur(duration), delay: dur(delay), easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [t, duration, delay]);
  return (
    <Animated.View style={[{ opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) }] }, style]}>
      {children}
    </Animated.View>
  );
}

export function SlideUp({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: dur(motion.card), easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [t]);
  return (
    <Animated.View style={[style, { transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [400, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}
