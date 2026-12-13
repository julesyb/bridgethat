/**
 * The two switches a player may want mid-game, right on the game screen: Hint (off unless you turn it on)
 * and Sound. Each is a round button that shows its state; no trip to Settings.
 */
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useLayout } from './layout';
import { font, onFill, onFillInk, radius, size, softFill, useTheme } from './theme';
import { IconBulb, IconSound } from './icons';
import { useProgress } from '../progress';
import { cue } from './feedback';
import { t } from '../i18n';

export function GameControls() {
  const c = useTheme();
  const { big } = useLayout();
  const { p, update } = useProgress();
  const d = big ? 52 : 44;
  // on narrow phones the bulb stands alone so the contract in the middle has room
  const narrow = useWindowDimensions().width < 420;
  const btn = (on: boolean) => ({ width: d, height: d, borderRadius: radius.chip, backgroundColor: on ? onFill(c) : softFill(c), alignItems: 'center' as const, justifyContent: 'center' as const });
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Pressable
        onPress={() => update((x) => ({ ...x, tips: !x.tips }))}
        accessibilityRole="switch"
        accessibilityState={{ checked: p.tips }}
        accessibilityLabel={p.tips ? t('common.hintsOn') : t('common.hintsOff')}
        style={({ pressed }) => ({ height: d, borderRadius: radius.chip, backgroundColor: p.tips ? onFill(c) : softFill(c), flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: narrow ? 0 : 12, paddingRight: narrow ? 0 : 16, width: narrow ? d : undefined, justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
      >
        <IconBulb color={p.tips ? onFillInk(c) : c.ink} size={22} />
        {narrow ? null : <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: p.tips ? onFillInk(c) : c.ink }}>{t('common.hints')}</Text>}
      </Pressable>
      <Pressable
        onPress={() => {
          const on = !p.sounds;
          update((x) => ({ ...x, sounds: on }));
          if (on) cue('right', { sounds: true, haptics: false });
        }}
        accessibilityRole="switch"
        accessibilityState={{ checked: p.sounds }}
        accessibilityLabel={p.sounds ? t('common.soundOn') : t('common.soundOff')}
        style={({ pressed }) => [btn(false), { opacity: pressed ? 0.8 : 1 }]}
      >
        <IconSound color={c.ink} off={!p.sounds} />
      </Pressable>
    </View>
  );
}
