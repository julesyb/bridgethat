/** Play: the computer or friends, as two big picture tiles. */
import { View } from 'react-native';
import { Screen } from '../ui/Screen';
import { GLOW_BLUE, GLOW_GREEN, TableArt, Tile } from '../ui/Tiles';
import type { NavIntent } from '../nav';
import { t } from '../i18n';

export function PlayMenu({ go, onBack }: { go: (a: NavIntent) => void; onBack: () => void }) {
  return (
    <Screen title={t('home.play')} backLabel={t('common.home')} onBack={onBack}>
      <View style={{ gap: 12 }}>
        <Tile
          title={t('home.withComputer')}
          sub={t('home.computerSub')}
          glow={GLOW_GREEN}
          height={200}
          onPress={() => go({ type: 'computer' })}
          art={<TableArt felt="#0E3322" seats={[{ label: 'N', color: '#E8EAED' }, { label: 'W', color: '#E8EAED' }, { label: 'E', color: '#E8EAED' }]} />}
        />
        <Tile
          title={t('home.withFriends')}
          sub={t('home.friendsSub')}
          glow={GLOW_BLUE}
          height={200}
          onPress={() => go({ type: 'friends' })}
          art={<TableArt felt="#161D4D" seats={[{ label: '', color: '#F2A65A' }, { label: '', color: '#8EC5FF' }, { label: '', color: '#F28FB0' }]} />}
        />
      </View>
    </Screen>
  );
}
