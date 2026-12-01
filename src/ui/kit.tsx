/** Shared UI primitives in the Bridge That look: cream cards, navy ink, chunky gold buttons. */
import type { ReactNode } from 'react';
import { Pressable, StyleProp, Text, TextStyle, View, ViewStyle, StyleSheet } from 'react-native';
import { font, useTheme } from './theme';

export function T({ style, children, ...rest }: { style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number }) {
  const c = useTheme();
  return (
    <Text style={[{ color: c.ink, fontFamily: font.regular, fontSize: 17, lineHeight: 24 }, style]} {...rest}>
      {children}
    </Text>
  );
}

/** "Bridge That" style title: plain serif word(s) then gold italic word(s). */
export function Title({ plain, gold, size = 28, after, style }: { plain?: string; gold?: string; size?: number; after?: string; style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  return (
    <Text style={[{ fontFamily: font.serif, fontSize: size, color: c.ink, lineHeight: size * 1.25 }, style]}>
      {plain}
      {gold ? <Text style={{ fontFamily: font.serifItalic, color: c.goldText }}>{plain ? ' ' : ''}{gold}</Text> : null}
      {after ? ` ${after}` : ''}
    </Text>
  );
}

export function Eyebrow({ children, gold, style }: { children: ReactNode; gold?: boolean; style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  return (
    <Text style={[{ fontFamily: font.semibold, fontSize: 13, letterSpacing: 1.6, textTransform: 'uppercase', color: gold ? c.goldText : c.muted, marginTop: 22, marginBottom: 8, marginHorizontal: 2 }, style]}>
      {children}
    </Text>
  );
}

export function Card({ children, style, pad = 16 }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: number }) {
  const c = useTheme();
  return <View style={[{ backgroundColor: c.surface, borderRadius: 14, padding: pad }, shadow(c.dark), style]}>{children}</View>;
}

export function shadow(dark: boolean): ViewStyle {
  return dark
    ? {}
    : { shadowColor: '#1C1B22', shadowOpacity: 0.07, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 };
}

export function Btn({ title, onPress, kind = 'gold', disabled, small, style }: { title: string; onPress: () => void; kind?: 'gold' | 'ghost' | 'green' | 'dark'; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const bg = disabled ? '#77737F' : kind === 'gold' ? c.gold : kind === 'green' ? c.good : kind === 'dark' ? c.ink : c.surface;
  const edge = disabled ? '#4B2E0A' : kind === 'gold' ? c.goldDeep : kind === 'green' ? '#1D5C32' : kind === 'dark' ? '#000' : c.line;
  const fg = kind === 'ghost' ? c.ink : kind === 'green' ? '#fff' : kind === 'dark' ? c.bg : '#1C1B22';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { backgroundColor: bg, borderRadius: 14, paddingVertical: small ? 10 : 15, paddingHorizontal: 18, alignItems: 'center', borderBottomWidth: pressed ? 1 : 4, borderBottomColor: edge, marginTop: pressed ? 3 : 0, opacity: disabled ? 0.8 : 1 },
        style,
      ]}
    >
      <Text style={{ color: fg, fontFamily: font.bold, fontSize: small ? 15 : 19, letterSpacing: 1.4, textTransform: 'uppercase' }}>{title}</Text>
    </Pressable>
  );
}

export type ChoiceState = 'idle' | 'right' | 'wrong' | 'dim';

export function Choice({ label, onPress, state = 'idle', style, children }: { label?: string; onPress?: () => void; state?: ChoiceState; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const c = useTheme();
  const bg = state === 'right' ? c.goodSoft : state === 'wrong' ? c.badSoft : c.surface;
  const border = state === 'right' ? c.good : state === 'wrong' ? c.bad : 'transparent';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        { backgroundColor: bg, borderWidth: 2, borderColor: pressed && state === 'idle' ? c.gold : border, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 14, alignItems: 'center', opacity: state === 'dim' ? 0.55 : 1 },
        shadow(c.dark),
        style,
      ]}
    >
      {children ?? <Rich text={label ?? ''} style={{ fontFamily: font.medium, fontSize: 18, textAlign: 'center' }} />}
    </Pressable>
  );
}

export function Seg<V extends string | number>({ options, value, onChange }: { options: { label: string; value: V }[]; value: V; onChange: (v: V) => void }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6, flexShrink: 1 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} style={{ flex: 1, backgroundColor: on ? c.gold : c.surface2, borderRadius: 9, paddingVertical: 9, paddingHorizontal: 6, alignItems: 'center', minWidth: 44 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 15, color: on ? '#1C1B22' : c.muted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Progress({ value, gold, height = 5 }: { value: number; gold?: boolean; height?: number }) {
  const c = useTheme();
  return (
    <View style={{ height, backgroundColor: c.line, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ height, width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: gold ? c.gold : c.ink }} />
    </View>
  );
}

export function Badge({ label, gold }: { label: string; gold?: boolean }) {
  const c = useTheme();
  return (
    <View style={{ backgroundColor: gold ? c.gold : c.surface2, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: font.bold, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: gold ? '#1C1B22' : c.muted }}>{label}</Text>
    </View>
  );
}

/**
 * Renders lesson text: paragraphs split on newlines, "- " bullets, **bold**, and red ♥ ♦.
 */
export function Rich({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  const base: TextStyle = { color: c.ink, fontFamily: font.regular, fontSize: 18, lineHeight: 26 };
  const flat = StyleSheet.flatten([base, style]);
  const lines = text.split('\n').filter((l, i, a) => !(l.trim() === '' && a[i - 1]?.trim() === ''));
  const inline = (s: string, key: string) => {
    const parts = s.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((p, i) => {
      const bold = p.startsWith('**') && p.endsWith('**');
      const body = bold ? p.slice(2, -2) : p;
      const segs = body.split(/([♥♦♠♣])/g);
      return (
        <Text key={`${key}-${i}`} style={bold ? { fontFamily: font.bold } : undefined}>
          {segs.map((g, j) =>
            g === '♥' || g === '♦' ? (
              <Text key={j} style={{ color: c.redSuit }}>{g}</Text>
            ) : g === '♠' || g === '♣' ? (
              <Text key={j} style={{ color: c.blackSuit }}>{g}</Text>
            ) : (
              g
            ),
          )}
        </Text>
      );
    });
  };
  if (lines.length <= 1) return <Text style={flat}>{inline(text, 'r')}</Text>;
  return (
    <View style={{ gap: 6 }}>
      {lines.map((l, i) => {
        if (l.trim() === '') return <View key={i} style={{ height: 2 }} />;
        if (l.trimStart().startsWith('- '))
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 8, paddingLeft: 4 }}>
              <Text style={flat}>{'•'}</Text>
              <Text style={[flat, { flex: 1 }]}>{inline(l.trimStart().slice(2), `l${i}`)}</Text>
            </View>
          );
        return <Text key={i} style={flat}>{inline(l, `l${i}`)}</Text>;
      })}
    </View>
  );
}

export function Row({ children, style, gap = 10 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Divider() {
  const c = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.line, marginVertical: 2 }} />;
}
