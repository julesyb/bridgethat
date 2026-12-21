/**
 * The card table as a picture: green felt in a rounded panel on the dark game screen. Everything inside it takes
 * the board's colours; everything around it the dark screen's.
 */
import { useState, type ReactNode } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { board, ThemeContext } from './theme';
import { useLayout } from './layout';
import { CHIP_BLEED } from './tableLayout';

export const FELT_RADIUS = 24;

/**
 * `open`: the table inside draws the felt and cuts it to the rounded edge itself, so its seat chips can sit across
 * that edge; this panel then neither paints nor cuts anything
 */
export function Felt({ children, style, open }: { children: ReactNode; style?: StyleProp<ViewStyle>; open?: boolean }) {
  // the shading is drawn at the panel's measured size: on iOS a percentage size kept the first layout's
  // size when the panel grew around its cards, leaving a lighter box in one corner
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  return (
    <ThemeContext.Provider value={board}>
      <View onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; setBox((b) => (b && b.w === w && b.h === h ? b : { w, h })); }} style={[{ flex: 1, borderRadius: FELT_RADIUS, ...(open ? null : { overflow: 'hidden' as const, backgroundColor: board.table }) }, style]}>
        {/* the felt: lighter in the middle, darker towards the edges */}
        {box && !open ? <Svg key={`${box.w}x${box.h}`} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0 }} width={box.w} height={box.h} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="feltPanel" cx="50" cy="50" r="75" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.14} />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="1" stopColor="#000000" stopOpacity={0.26} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#feltPanel)" />
        </Svg> : null}
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

/** Tablets and desktops put the details beside the table instead of above it. */
export function useSideLayout() {
  const { width, height, slim } = useLayout();
  // a short screen (a phone held sideways, a low window) has no width to give a panel: there the details are one row above the table.
  // A tablet held upright keeps its width for the table too: the cards are only as big as the width lets them be
  return width >= 760 && width > height && !slim;
}

/**
 * The game screen: the table, and its details (contract, score, controls) beside it on wide screens or above it
 * on phones. `children` is the table itself; it is put on the felt here.
 */
export function TableFrame({ side, details, children, edgeChips, top }: { side: ReactNode; details: ReactNode; children: ReactNode; /** the table's small seat chips sit across the felt's edge (the play screens): keep room around it for them */ edgeChips?: boolean; /** the details always go above the table, never in a panel beside it (the play screens), so the table gets the full width */ top?: boolean }) {
  const insets = useSafeAreaInsets();
  const { width, height, slim } = useLayout();
  const sideways = useSideLayout();
  const wide = sideways && !top;
  // the play table's name chips sit across the felt's edge: keep room around it for them
  const open = !!edgeChips;
  const ring = open ? CHIP_BLEED + 2 : 0;
  if (wide)
    return (
      <View style={{ flex: 1, flexDirection: 'row', paddingTop: insets.top + Math.max(12, ring), paddingBottom: insets.bottom + Math.max(12, ring), paddingLeft: insets.left + Math.max(12, ring) }}>
        {/* the table takes all the room it can; only on a very wide screen is it held back, so West and East don't end up far apart */}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ flex: 1, width: '100%', maxWidth: Math.round(height * 1.75) }}>
            <Felt open={open}>{children}</Felt>
          </View>
        </View>
        <ScrollView style={{ width: Math.min(340, Math.max(250, width * 0.24)), flexGrow: 0 }} contentContainerStyle={{ paddingLeft: 20, paddingRight: insets.right + 20, gap: 18 }}>
          {side}
        </ScrollView>
      </View>
    );
  return (
    <View style={{ flex: 1 }}>
      {details}
      <View style={{ flex: 1, paddingLeft: insets.left + Math.max(slim ? 6 : 8, ring), paddingRight: insets.right + Math.max(slim ? 6 : 8, ring), paddingTop: Math.max(slim ? 4 : 6, ring), paddingBottom: insets.bottom + Math.max(slim ? 6 : 8, ring) }}>
        <Felt open={open}>{children}</Felt>
      </View>
    </View>
  );
}
