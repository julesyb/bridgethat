import { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { font, radius, size, useTheme } from './theme';
import { IconChevron } from './icons';

/** A menu row: icon tile, title, an optional line under it, an arrow. Used on Home and the Play screen. */
export function MenuRow({ glyph, title, sub, onPress, progress }: { glyph: ReactNode; title: string; sub?: string; onPress: () => void; progress?: number }) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={sub ? `${title}. ${sub}` : title}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 14,
        paddingHorizontal: 16,
        minHeight: 72,
        borderRadius: radius.card,
        backgroundColor: hovered || pressed ? c.surfaceAlt : c.surface,
        borderWidth: 1,
        borderColor: c.line,
      })}
    >
      <View style={{ width: 44, height: 44, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft }}>{glyph}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>{title}</Text>
        {sub ? (
          <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 2 }}>
            {sub}
          </Text>
        ) : null}
        {progress !== undefined ? (
          <View style={{ height: 4, borderRadius: 2, backgroundColor: c.line, marginTop: 8, overflow: 'hidden' }}>
            <View style={{ width: `${Math.max(4, progress * 100)}%`, height: '100%', borderRadius: 2, backgroundColor: c.primary }} />
          </View>
        ) : null}
      </View>
      <IconChevron color={c.inkSoft} size={18} />
    </Pressable>
  );
}
