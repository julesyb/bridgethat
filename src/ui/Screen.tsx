import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, size, space, useTheme } from './theme';
import { useLayout } from './layout';
import { Header } from './Header';

/**
 * A scrolling page. Tab pages have no header; pass `onBack` (and a title) for a pushed sub-page.
 * The Header owns the top safe-area inset when there is one.
 * `backLabel`: the back arrow names the page you came from and the title is drawn large under it.
 * `footer`: pinned under the scroll area, for one big action. It rides up above the keyboard on iOS.
 */
export function Screen({ children, tabs = true, title, onBack, wideContent, backLabel, footer }: { children: ReactNode; tabs?: boolean; title?: string; onBack?: () => void; wideContent?: boolean; backLabel?: string; footer?: ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { wide, big } = useLayout();
  const max = space.maxContent * (big ? 1.25 : 1);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      {onBack ? <Header title={backLabel ?? title} soft={!!backLabel} onBack={onBack} maxWidth={wideContent && wide ? max * 1.6 : max} /> : null}
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: onBack ? 4 : insets.top + 18, paddingHorizontal: space.page, paddingBottom: tabs && !onBack ? 120 : 48 }}>
        <View style={{ maxWidth: wideContent && wide ? max * 1.6 : max, width: '100%', alignSelf: 'center', paddingTop: wide && !onBack ? 24 : 0 }}>
          {backLabel && title ? <Text accessibilityRole="header" style={{ fontFamily: font.display, fontSize: Math.round(size.display * 1.15), color: c.ink, letterSpacing: -0.6, marginTop: 2, marginBottom: 18 }}>{title}</Text> : null}
          {children}
        </View>
      </ScrollView>
      {footer ? (
        <View style={{ paddingHorizontal: space.page, paddingTop: 10, paddingBottom: insets.bottom + 18 }}>
          <View style={{ maxWidth: max, width: '100%', alignSelf: 'center' }}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
