/**
 * Back to the start screen from any game screen: a back arrow and the word Home, always on one line.
 * `label` is what a screen reader says (for example "Leave the table"); the button itself always reads Home.
 */
import { Pressable, Text } from 'react-native';
import { IconBack } from './icons';
import { font, radius, size, softFill, useTheme } from './theme';
import { t } from '../i18n';
import { useBack } from './back';

export function HomeButton({ onPress, label = t('common.home'), compact }: { onPress: () => void; label?: string; compact?: boolean }) {
  const c = useTheme();
  // at a table, the back button leaves the way this button does (asking first where there is something to lose)
  useBack(onPress);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ minHeight: 44, minWidth: 44, borderRadius: radius.chip, backgroundColor: softFill(c), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: compact ? 10 : 14, opacity: pressed ? 0.8 : 1 })}
    >
      <IconBack color={c.ink} size={20} />
      {compact ? null : <Text numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>{label}</Text>}
    </Pressable>
  );
}
