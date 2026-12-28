/** UI primitives. Every color, font, size and radius comes from theme.ts. */
import { useState, type ReactNode } from 'react';
import { TEXT_GLYPH } from './glyph';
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

/** Heading. `em` text is drawn in the primary color for a little emphasis. */
export function Title({ plain, em, size: s = size.display, style }: { plain?: string; em?: string; size?: number; style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  const emph = em;
  return (
    <Text style={[{ fontFamily: font.display, fontSize: s, color: c.ink, lineHeight: s * 1.2, letterSpacing: s >= 24 ? -0.6 : -0.3 }, style]}>
      {plain}
      {emph ? <Text style={{ color: c.primary }}>{plain ? ' ' : ''}{emph}</Text> : null}
    </Text>
  );
}

/** Section label: small, sentence case. */
export function Eyebrow({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  return <Text style={[{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, marginTop: space.section, marginBottom: 10, marginHorizontal: 4 }, style]}>{children}</Text>;
}

export function Card({ children, style, pad = 18 }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: number }) {
  const c = useTheme();
  return <View style={[{ backgroundColor: c.surface, borderRadius: radius.card, padding: pad, borderWidth: 1, borderColor: c.line }, style]}>{children}</View>;
}

/** The family has two buttons: one primary per screen, everything else ghost. */
export type BtnKind = 'primary' | 'ghost';

export function Btn({ title, onPress, kind = 'primary', disabled, small, style }: { title: string; onPress: () => void; kind?: BtnKind; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  // primary: the one solid accent on the screen. ghost: a quiet surface with a 1px border (Linear's secondary button)
  // off: an outline with soft text instead of a faded fill, so it stays readable in dark mode
  const bg = disabled ? 'transparent' : kind === 'primary' ? c.primary : c.surface;
  const fg = disabled ? c.inkSoft : kind === 'primary' ? c.onPrimary : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      aria-disabled={!!disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { backgroundColor: bg, borderRadius: 999, paddingVertical: small ? 9 : 13, paddingHorizontal: 18, alignItems: 'center', minHeight: small ? 44 : 48, justifyContent: 'center', borderWidth: kind === 'ghost' || disabled ? 1 : 0, borderColor: c.lineControl, opacity: disabled ? 0.75 : pressed ? 0.82 : 1 },
        style,
      ]}
    >
      <Text style={{ color: fg, fontFamily: font.medium, fontSize: small ? size.small : size.body, letterSpacing: -0.1 }}>{title}</Text>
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
        { backgroundColor: pressed && state === 'idle' ? c.surfaceAlt : bg, borderWidth: 1, borderColor: pressed && state === 'idle' ? c.lineControl : border, borderRadius: radius.card, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center', opacity: state === 'dim' ? 0.5 : 1 },
        style,
      ]}
    >
      {children ?? <Rich text={label ?? ''} style={{ fontFamily: font.medium, fontSize: size.body, textAlign: 'center' }} />}
    </Pressable>
  );
}

/** Segmented control: a pill track with the selected option filled in ink. Each option's width follows the length of
 * its word, so a longer word ("Standard", bold when picked) never runs past its pill, and nothing moves when you pick one. */
export function Seg<V extends string | number>({ options, value, onChange }: { options: { label: string; value: V }[]; value: V; onChange: (v: V) => void }) {
  const c = useTheme();
  // at a large text size the words may not all fit across: they come down to the size that does, never below tiny
  const [trackW, setTrackW] = useState(0);
  const chars = options.reduce((n, o) => n + o.label.length, 0);
  const fit = trackW ? Math.floor((trackW - 10 - options.length * 14) / (chars * 0.54)) : size.small;
  const fs = Math.max(size.tiny, Math.min(size.small, fit));
  // and where even that is too wide (the largest text on a small phone), the options sit two to a line
  const wrap = fit < size.tiny && options.length > 2;
  return (
    <View onLayout={(e) => setTrackW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: wrap ? 'wrap' : 'nowrap', backgroundColor: c.surface, borderRadius: wrap ? 26 : 999, padding: 4, flexShrink: 1, borderWidth: 1, borderColor: c.line }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} accessibilityRole="tab" aria-selected={on} style={{ flexGrow: wrap ? 1 : o.label.length + 6, flexShrink: 1, flexBasis: wrap ? '50%' : 0, backgroundColor: on ? c.ink : 'transparent', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', minWidth: 44, minHeight: 42 }}>
            <Text style={{ fontFamily: on ? font.semibold : font.regular, fontSize: fs, color: on ? c.bg : c.inkSoft, textAlign: 'center' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A thin bar: neutral track, the accent only for what is done. */
export function Progress({ value, height = 4 }: { value: number; height?: number }) {
  const c = useTheme();
  return (
    <View style={{ height, backgroundColor: c.surfaceAlt, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ height, width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: c.primary, borderRadius: height }} />
    </View>
  );
}

/** Small pill label. `accent` draws it in the coach/highlight color. */
export function Badge({ label, accent }: { label: string; accent?: boolean }) {
  const c = useTheme();
  return (
    <View style={{ backgroundColor: accent ? c.accentSoft : c.surfaceAlt, borderRadius: radius.small, borderWidth: 1, borderColor: c.line, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: accent ? c.accent : c.inkSoft }}>{label}</Text>
    </View>
  );
}

/** Lesson text: newlines, "- " bullets, **bold**, colored suit symbols. */
/** Text with **bold** runs and coloured suits (always in their text form, never emoji). */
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
            g === '♥' || g === '♦' ? <Text key={j} style={{ color: c.heart }}>{g + TEXT_GLYPH}</Text> : g === '♠' || g === '♣' ? <Text key={j} style={{ color: c.spade }}>{g + TEXT_GLYPH}</Text> : g.replace(/^\uFE0E/, ''),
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

export function Divider() {
  const c = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth * 2, backgroundColor: c.line }} />;
}
