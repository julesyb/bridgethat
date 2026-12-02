/** Back to the start screen from any game screen. A house with the word Home, so nobody wonders whether it closes the app. */
import { Pressable, Text } from 'react-native';
import { IconHome } from './icons';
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
      <IconHome color={c.ink} size={20} />
      {compact ? null : <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>{label}</Text>}
    </Pressable>
  );
}
