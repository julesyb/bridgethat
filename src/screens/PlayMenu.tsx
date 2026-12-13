/** Play: the computer or friends. One choice, then you are playing. */
import { Screen } from '../ui/Screen';
import { MenuRow } from '../ui/MenuRow';
import { GlyphPlay, IconPerson } from '../ui/icons';
import { useTheme } from '../ui/theme';
import { View } from 'react-native';
import type { NavIntent } from '../nav';
import { t } from '../i18n';

export function PlayMenu({ go, onBack, resumable }: { go: (a: NavIntent) => void; onBack: () => void; resumable?: boolean }) {
  const c = useTheme();
  return (
    <Screen title={t('home.play')} onBack={onBack}>
      <View style={{ gap: 10, marginTop: 8 }}>
        <MenuRow glyph={<GlyphPlay size={24} color={c.primary} />} title={t('home.withComputer')} sub={resumable ? t('home.continue') : t('home.computerSub')} onPress={() => go({ type: 'computer' })} />
        <MenuRow glyph={<IconPerson size={24} color={c.primary} />} title={t('home.withFriends')} sub={t('home.friendsSub')} onPress={() => go({ type: 'friends' })} />
      </View>
    </Screen>
  );
}
