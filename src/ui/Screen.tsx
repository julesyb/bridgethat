import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space, useTheme } from './theme';
import { Header } from './Header';

/**
 * A scrolling page. Tab pages have no header; pass `onBack` (and a title) for a pushed sub-page.
 * The Header owns the top safe-area inset when there is one.
 */
export function Screen({ children, tabs = true, title, onBack }: { children: ReactNode; tabs?: boolean; title?: string; onBack?: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {onBack ? <Header title={title} onBack={onBack} /> : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: onBack ? 6 : insets.top + 18, paddingHorizontal: space.page, paddingBottom: tabs && !onBack ? 120 : 48 }}>
        <View style={{ maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>{children}</View>
      </ScrollView>
    </View>
  );
}
