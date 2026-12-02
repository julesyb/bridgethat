/**
 * Back to the start screen from any game screen: a back arrow and the word Home, always on one line.
 * `label` is what a screen reader says (for example "Leave the table"); the button itself always reads Home.
 */
import { Pressable, Text } from 'react-native';
import { IconBack } from './icons';
import { font, radius, size, useTheme } from './theme';
import { t } from '../i18n';

export function HomeButton({ onPress, label = t('common.home'), compact }: { onPress: () => void; label?: string; compact?: boolean }) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ height: 44, minWidth: 44, borderRadius: radius.chip, backgroundColor: 'rgba(255,255,255,0.55)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: compact ? 10 : 14, opacity: pressed ? 0.8 : 1 })}
    >
      <IconBack color={c.ink} size={20} />
      {compact ? null : <Text numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>{t('common.home')}</Text>}
    </Pressable>
  );
}
