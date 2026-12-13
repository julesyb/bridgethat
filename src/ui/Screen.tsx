import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space, useTheme } from './theme';
import { useLayout } from './layout';
import { Header } from './Header';

/**
 * A scrolling page. Tab pages have no header; pass `onBack` (and a title) for a pushed sub-page.
 * The Header owns the top safe-area inset when there is one.
 */
export function Screen({ children, tabs = true, title, onBack, wideContent }: { children: ReactNode; tabs?: boolean; title?: string; onBack?: () => void; wideContent?: boolean }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { wide, big } = useLayout();
  const max = space.maxContent * (big ? 1.25 : 1);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {onBack ? <Header title={title} onBack={onBack} maxWidth={wideContent && wide ? max * 1.6 : max} /> : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: onBack ? 4 : insets.top + 18, paddingHorizontal: space.page, paddingBottom: tabs && !onBack ? 120 : 48 }}>
        <View style={{ maxWidth: wideContent && wide ? max * 1.6 : max, width: '100%', alignSelf: 'center', paddingTop: wide && !onBack ? 24 : 0 }}>{children}</View>
      </ScrollView>
    </View>
  );
}
