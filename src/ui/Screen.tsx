import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';

export function Screen({ children, tabs = true }: { children: ReactNode; tabs?: boolean }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 16, paddingBottom: tabs ? 110 : 40 }}>
      <View style={{ maxWidth: 560, width: '100%', alignSelf: 'center' }}>{children}</View>
    </ScrollView>
  );
}
