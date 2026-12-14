/**
 * The card table as a picture: green felt in a rounded panel on the dark game screen. Everything inside it takes
 * the board's colours; everything around it the dark screen's.
 */
import type { ReactNode } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { board, ThemeContext } from './theme';
import { useLayout } from './layout';

export const FELT_RADIUS = 24;

export function Felt({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <ThemeContext.Provider value={board}>
      <View style={[{ flex: 1, borderRadius: FELT_RADIUS, overflow: 'hidden', backgroundColor: board.table }, style]}>
        {/* the felt: lighter in the middle, darker towards the edges */}
        <Svg pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="feltPanel" cx="50" cy="50" r="75" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.14} />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="1" stopColor="#000000" stopOpacity={0.26} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#feltPanel)" />
        </Svg>
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

/** Tablets, desktops and phones held sideways put the details beside the table instead of above it. */
export function useSideLayout() {
  const { width, landscape, short } = useLayout();
  return width >= 760 || (landscape && short);
}

/**
 * The game screen: the table, and its details (contract, score, controls) beside it on wide screens or above it
 * on phones. `children` is the table itself; it is put on the felt here.
 */
export function TableFrame({ side, details, children }: { side: ReactNode; details: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width, height, slim } = useLayout();
  const wide = useSideLayout();
  if (wide)
    return (
      <View style={{ flex: 1, flexDirection: 'row', paddingTop: insets.top + (slim ? 6 : 12), paddingBottom: insets.bottom + (slim ? 6 : 12), paddingLeft: insets.left + (slim ? 6 : 12) }}>
        {/* the table takes all the room it can; only on a very wide screen is it held back, so West and East don't end up far apart */}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ flex: 1, width: '100%', maxWidth: slim ? undefined : Math.round(height * 1.75) }}>
            <Felt>{children}</Felt>
          </View>
        </View>
        {/* a phone held sideways or a short window has no width to spare: the panel is slim there, and the table gets the rest */}
        <ScrollView style={{ width: slim ? 116 + insets.right : Math.min(340, Math.max(250, width * 0.24)), flexGrow: 0 }} contentContainerStyle={{ paddingLeft: slim ? 10 : 20, paddingRight: insets.right + (slim ? 10 : 20), gap: 18 }}>
          {side}
        </ScrollView>
      </View>
    );
  return (
    <View style={{ flex: 1 }}>
      {details}
      <View style={{ flex: 1, paddingHorizontal: 8, paddingTop: 6, paddingBottom: insets.bottom + 8 }}>
        <Felt>{children}</Felt>
      </View>
    </View>
  );
}
