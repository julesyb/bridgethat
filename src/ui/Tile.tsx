import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { font, radius, size, useTheme } from './theme';
import { Badge } from './kit';
import { IconChevron, IconLock } from './icons';

function IconBox({ children }: { children: ReactNode }) {
  const c = useTheme();
  return <View style={{ width: 48, height: 48, borderRadius: radius.card, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>{children}</View>;
}

/** A big, simple list row: icon, title, one line of help, chevron. Minimum 64pt tall. */
export function Tile({ icon, title, sub, onPress, disabled, badge }: { icon?: ReactNode; title: string; sub?: string; onPress?: () => void; disabled?: boolean; badge?: string }) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: pressed ? c.surfaceAlt : c.surface, borderRadius: radius.card, padding: 16, minHeight: 72, marginBottom: 10, borderWidth: 1, borderColor: c.line, opacity: disabled ? 0.55 : 1 })}
    >
      {icon ? <IconBox>{disabled ? <IconLock color={c.inkSoft} /> : icon}</IconBox> : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{title}</Text>
        {sub ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, lineHeight: size.small * 1.35, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      {badge ? (
        <Badge label={badge} accent />
      ) : onPress && !disabled ? (
        <IconChevron color={c.inkSoft} />
      ) : null}
    </Pressable>
  );
}

