import { Text } from 'react-native';
import { font, useTheme } from './theme';

/** The "That" family wordmark: the app's word in ink, "that" muted. */
export function Wordmark({ size = 28 }: { size?: number }) {
  const c = useTheme();
  return (
    <Text accessibilityRole="header" accessibilityLabel="Bridge That" style={{ fontFamily: font.bold, fontSize: size, color: c.ink, letterSpacing: -0.5 }}>
      bridge<Text style={{ fontFamily: font.medium, color: c.inkSoft }}>that</Text>
    </Text>
  );
}
