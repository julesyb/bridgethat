import { createContext, useContext, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space, useTheme } from './theme';

/** True inside a pushed sub-page that already handles the top inset. */
export const InSubPage = createContext(false);

export function Screen({ children, tabs = true }: { children: ReactNode; tabs?: boolean }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const sub = useContext(InSubPage);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: sub ? 6 : insets.top + 18, paddingHorizontal: space.page, paddingBottom: tabs ? 120 : 48 }}>
      <View style={{ maxWidth: 600, width: '100%', alignSelf: 'center' }}>{children}</View>
    </ScrollView>
  );
}
