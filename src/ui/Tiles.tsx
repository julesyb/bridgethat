/**
 * Big picture tiles for the top-level screens: a rounded panel with a soft radial glow,
 * a large title, an optional line under it, art on the right and an optional pill button.
 */
import type { ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { font, size, useTheme } from './theme';
import { decorative } from './a11y';

export const TILE_RADIUS = 24;

/** Glow colours: [bright corner, middle, edge]. */
export const GLOW_GREEN: [string, string, string] = ['#2A8F5C', '#14472E', '#0B2418'];
export const GLOW_BLUE: [string, string, string] = ['#3B4DB8', '#1E2766', '#111633'];
export const GLOW_RED: [string, string, string] = ['#B8423F', '#5C1F1E', '#2A0F0F'];

let gid = 0;

export function Tile({ title, sub, chip, art, glow, height, onPress, action, children, label }: { title: string; sub?: string; chip?: string; art?: ReactNode; glow?: [string, string, string]; height?: number; onPress: () => void; action?: ReactNode; children?: ReactNode; label?: string }) {
  const c = useTheme();
  const id = `g${(gid = (gid + 1) % 1e6)}`;
  // on a glow the text is always light; on a plain surface it follows the theme
  const ink = glow ? '#F7F8F8' : c.ink;
  const soft = glow ? 'rgba(255,255,255,0.72)' : c.inkSoft;
  const spoken = label ?? (sub ? `${title}. ${sub}` : title);
  // A tile with its own button inside can't be one big button too: a screen reader would only ever find the
  // outer one. Then the title is the tile's button, and the inner button sits beside it.
  const split = !!action;
  return (
    <Pressable
      onPress={onPress}
      accessible={!split}
      focusable={!split}
      accessibilityRole={split ? undefined : 'button'}
      accessibilityLabel={split ? undefined : spoken}
      style={({ pressed }) => ({ flexGrow: 1, borderRadius: TILE_RADIUS, overflow: 'hidden', minHeight: height, backgroundColor: glow ? glow[2] : c.surface, borderWidth: glow ? 0 : 1, borderColor: c.line, opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })}
    >
      {glow ? (
        <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={id} cx="85" cy="0" r="120" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={glow[0]} />
              <Stop offset="0.55" stopColor={glow[1]} />
              <Stop offset="1" stopColor={glow[2]} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
        </Svg>
      ) : null}
      {art ? <View {...decorative} style={{ position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' }} pointerEvents="none">{art}</View> : null}
      {/* above the art, so with large text the title and button sit over it rather than under it */}
      <View style={{ padding: 22, flex: 1, zIndex: 1 }}>
        {chip ? (
          <View style={{ alignSelf: 'flex-start', backgroundColor: c.primarySoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, color: c.primary }}>{chip}</Text>
          </View>
        ) : null}
        <Text
          onPress={split ? onPress : undefined}
          accessible={split}
          accessibilityRole={split ? 'button' : undefined}
          accessibilityLabel={split ? spoken : undefined}
          style={{ fontFamily: font.display, fontSize: Math.round(size.display * 0.93), color: ink, letterSpacing: -0.5 }}
        >
          {title}
        </Text>
        {sub ? <Text importantForAccessibility={split ? 'no' : undefined} accessibilityElementsHidden={split} aria-hidden={split || undefined} style={{ fontFamily: font.regular, fontSize: size.small, color: soft, marginTop: 4 }}>{sub}</Text> : null}
        {children}
        {action ? <View style={{ marginTop: 'auto', paddingTop: 18, alignItems: 'flex-start' }}>{action}</View> : null}
      </View>
    </Pressable>
  );
}

/** A rounded pill button. `light` is white on dark tiles; `primary` is the green. */
export function Pill({ title, onPress, kind = 'primary', big, style }: { title: string; onPress: () => void; kind?: 'primary' | 'light' | 'ghost'; big?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const bg = kind === 'light' ? '#FFFFFF' : kind === 'ghost' ? c.surface : c.primary;
  const fg = kind === 'light' ? '#0B0B0D' : kind === 'ghost' ? c.ink : c.onPrimary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      hitSlop={4}
      style={({ pressed }) => [{ backgroundColor: bg, borderWidth: kind === 'ghost' ? 1 : 0, borderColor: c.lineControl, borderRadius: 999, paddingVertical: big ? 16 : 11, paddingHorizontal: big ? 24 : 20, minHeight: big ? 56 : 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 }, style]}
    >
      <Text style={{ fontFamily: font.semibold, fontSize: big ? size.heading : size.body, color: fg }}>{title}</Text>
    </Pressable>
  );
}

/** Four cards fanned out: A♠ K♥ Q♦ J♣. */
export function CardFan({ w = 190 }: { w?: number }) {
  const cards: [number, string, string, string][] = [
    [-30, 'A', '♠', '#0B0B0D'],
    [-10, 'K', '♥', '#E5484D'],
    [10, 'Q', '♦', '#E5484D'],
    [30, 'J', '♣', '#0B0B0D'],
  ];
  return (
    <Svg width={w} height={w * 0.95} viewBox="0 0 200 190">
      <G transform="translate(96 200)">
        {cards.map(([r, l, s, col]) => (
          <G key={l} transform={`rotate(${r})`}>
            <Rect x={-34} y={-150} width={68} height={96} rx={8} fill="#FFFFFF" stroke="rgba(0,0,0,0.12)" />
            <SvgText x={-25} y={-129} fontSize={16} fontFamily={font.semibold} fill={col}>
              {l}
            </SvgText>
            <SvgText x={-25} y={-112} fontSize={14} fill={col}>
              {s}
            </SvgText>
          </G>
        ))}
      </G>
    </Svg>
  );
}

/** A table seen from above with a seat on each side. You are always at the bottom, in green. */
export function TableArt({ seats, felt }: { seats: { label: string; color: string }[]; felt: string }) {
  const pos = [
    [85, 18],
    [24, 75],
    [146, 75],
  ];
  return (
    <Svg width={150} height={132} viewBox="0 0 170 150">
      <Rect x={35} y={30} width={100} height={90} rx={18} fill={felt} stroke="rgba(255,255,255,0.15)" />
      {seats.slice(0, 3).map((s, i) => (
        <G key={i}>
          <Circle cx={pos[i][0]} cy={pos[i][1]} r={16} fill={s.color} />
          <SvgText x={pos[i][0]} y={pos[i][1] + 4.5} fontSize={13} fontFamily={font.semibold} fill="#0B0B0D" textAnchor="middle">
            {s.label}
          </SvgText>
        </G>
      ))}
      <Circle cx={85} cy={132} r={16} fill="#3FB37A" />
    </Svg>
  );
}
