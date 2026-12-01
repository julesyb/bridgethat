/** UI primitives. Every color, font, size and radius comes from theme.ts. */
import type { ReactNode } from 'react';
import { Pressable, StyleProp, Text, TextStyle, View, ViewStyle, StyleSheet } from 'react-native';
import { font, radius, size, space, useTheme } from './theme';

export function T({ style, children, ...rest }: { style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number }) {
  const c = useTheme();
  return (
    <Text style={[{ color: c.ink, fontFamily: font.regular, fontSize: size.body, lineHeight: size.body * 1.45 }, style]} {...rest}>
      {children}
    </Text>
  );
}

/** Heading. `gold`/`em` text is drawn in the primary color for a little emphasis. */
export function Title({ plain, gold, em, size: s = size.display, after, style }: { plain?: string; gold?: string; em?: string; size?: number; after?: string; style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  const emph = em ?? gold;
  return (
    <Text style={[{ fontFamily: font.display, fontSize: s, color: c.ink, lineHeight: s * 1.22, letterSpacing: -0.3 }, style]}>
      {plain}
      {emph ? <Text style={{ color: c.primary }}>{plain ? ' ' : ''}{emph}</Text> : null}
      {after ? ` ${after}` : ''}
    </Text>
  );
}

/** Section label: small, sentence case. */
export function Eyebrow({ children, gold, style }: { children: ReactNode; gold?: boolean; style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  return <Text style={[{ fontFamily: font.medium, fontSize: size.small, color: gold ? c.primary : c.inkSoft, marginTop: space.section, marginBottom: 10, marginHorizontal: 4 }, style]}>{children}</Text>;
}

export function Card({ children, style, pad = 18 }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: number }) {
  const c = useTheme();
  return <View style={[{ backgroundColor: c.surface, borderRadius: radius.card, padding: pad, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: c.line }, style]}>{children}</View>;
}

/** Flat design: no drop shadows. Kept so components can opt in later from one place. */
export function shadow(_dark: boolean): ViewStyle {
  return {};
}

export type BtnKind = 'gold' | 'primary' | 'ghost' | 'green' | 'dark' | 'secondary';

export function Btn({ title, onPress, kind = 'primary', disabled, small, style }: { title: string; onPress: () => void; kind?: BtnKind; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const k = kind === 'gold' || kind === 'dark' ? 'primary' : kind;
  const bg = k === 'primary' ? c.primary : k === 'green' ? c.good : k === 'secondary' ? c.surfaceAlt : 'transparent';
  const fg = k === 'primary' || k === 'green' ? c.onPrimary : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { backgroundColor: bg, borderRadius: radius.button, paddingVertical: small ? 11 : 16, paddingHorizontal: 22, alignItems: 'center', borderWidth: k === 'ghost' ? 1.5 : 0, borderColor: c.line, opacity: disabled ? 0.4 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
        style,
      ]}
    >
      <Text style={{ color: fg, fontFamily: font.semibold, fontSize: small ? size.small : size.body }}>{title}</Text>
    </Pressable>
  );
}

export type ChoiceState = 'idle' | 'right' | 'wrong' | 'dim';

export function Choice({ label, onPress, state = 'idle', style, children }: { label?: string; onPress?: () => void; state?: ChoiceState; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const c = useTheme();
  const bg = state === 'right' ? c.goodSoft : state === 'wrong' ? c.badSoft : c.surface;
  const border = state === 'right' ? c.good : state === 'wrong' ? c.bad : c.line;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        { backgroundColor: bg, borderWidth: 1.5, borderColor: pressed && state === 'idle' ? c.primary : border, borderRadius: 16, paddingVertical: 15, paddingHorizontal: 16, alignItems: 'center', opacity: state === 'dim' ? 0.5 : 1 },
        style,
      ]}
    >
      {children ?? <Rich text={label ?? ''} style={{ fontFamily: font.medium, fontSize: size.body, textAlign: 'center' }} />}
    </Pressable>
  );
}

/** Segmented control: a soft track with the selected option raised in white. */
export function Seg<V extends string | number>({ options, value, onChange }: { options: { label: string; value: V }[]; value: V; onChange: (v: V) => void }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.surfaceAlt, borderRadius: radius.chip, padding: 3, flexShrink: 1 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} accessibilityState={{ selected: on }} style={{ flex: 1, backgroundColor: on ? c.surface : 'transparent', borderRadius: radius.chip, paddingVertical: 8, paddingHorizontal: 8, alignItems: 'center', minWidth: 44 }}>
            <Text style={{ fontFamily: on ? font.semibold : font.regular, fontSize: size.small, color: on ? c.ink : c.inkSoft }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Progress({ value, height = 6 }: { value: number; gold?: boolean; height?: number }) {
  const c = useTheme();
  return (
    <View style={{ height, backgroundColor: c.primarySoft, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ height, width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: c.primary, borderRadius: height }} />
    </View>
  );
}

export function Badge({ label, gold }: { label: string; gold?: boolean }) {
  const c = useTheme();
  return (
    <View style={{ backgroundColor: gold ? c.accentSoft : c.surfaceAlt, borderRadius: radius.chip, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: gold ? c.accent : c.inkSoft }}>{label}</Text>
    </View>
  );
}

/** Lesson text: newlines, "- " bullets, **bold**, colored suit symbols. */
export function Rich({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  const base: TextStyle = { color: c.ink, fontFamily: font.regular, fontSize: size.body, lineHeight: size.body * 1.5 };
  const flat = StyleSheet.flatten([base, style]);
  const lines = text.split('\n').filter((l, i, a) => !(l.trim() === '' && a[i - 1]?.trim() === ''));
  const inline = (s: string, key: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => {
      const bold = p.startsWith('**') && p.endsWith('**');
      const body = bold ? p.slice(2, -2) : p;
      return (
        <Text key={`${key}-${i}`} style={bold ? { fontFamily: font.semibold } : undefined}>
          {body.split(/([♥♦♠♣])/g).map((g, j) =>
            g === '♥' || g === '♦' ? <Text key={j} style={{ color: c.heart }}>{g}</Text> : g === '♠' || g === '♣' ? <Text key={j} style={{ color: c.spade }}>{g}</Text> : g,
          )}
        </Text>
      );
    });
  if (lines.length <= 1) return <Text style={flat}>{inline(text, 'r')}</Text>;
  return (
    <View style={{ gap: 8 }}>
      {lines.map((l, i) => {
        if (l.trim() === '') return <View key={i} style={{ height: 2 }} />;
        if (l.trimStart().startsWith('- '))
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 10, paddingLeft: 2 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.accent, marginTop: ((flat?.lineHeight as number) ?? 24) / 2 - 3 }} />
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
  return <View style={{ height: StyleSheet.hairlineWidth * 2, backgroundColor: c.line }} />;
}
