/**
 * The two switches a player may want mid-game, right on the game screen: Hint (off unless you turn it on)
 * and Sound. Each is a round button that shows its state; no trip to Settings.
 */
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useLayout } from './layout';
import { font, onFill, onFillInk, radius, size, softFill, useTheme } from './theme';
import { IconBulb, IconRepeat, IconSound, IconUndo } from './icons';
import { useProgress } from '../progress';
import { cue } from './feedback';
import { t } from '../i18n';

export function GameControls({ compact }: { /** icons only: the header above the table on a phone */ compact?: boolean } = {}) {
  const c = useTheme();
  const { big, slim } = useLayout();
  const { p, update } = useProgress();
  const d = big ? 52 : 44;
  // on phones the bulb stands alone so the contract in the middle has room; in the one-row header of a short screen too
  const narrow = !!compact || slim || useWindowDimensions().width < 420;
  const btn = (on: boolean) => ({ width: d, height: d, borderRadius: radius.chip, backgroundColor: on ? onFill(c) : softFill(c), alignItems: 'center' as const, justifyContent: 'center' as const });
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Pressable
        onPress={() => update((x) => ({ ...x, tips: !x.tips }))}
        accessibilityRole="switch"
        aria-checked={p.tips}
        accessibilityLabel={t('common.hints')}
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
        aria-checked={p.sounds}
        accessibilityLabel={t('common.sound')}
        style={({ pressed }) => [btn(false), { opacity: pressed ? 0.8 : 1 }]}
      >
        <IconSound color={c.ink} off={!p.sounds} />
      </Pressable>
    </View>
  );
}

/** The space between Redeal and the button next to it, wider than the usual 8 so a tap meant for Undo or Home does not throw the hand in. */
export const REDEAL_GAP = 28;

/** Settings > Allow redeal: throw the hand in for a new one. `label` shows the word beside the icon where there is room. */
export function RedealButton({ onPress, label }: { onPress: () => void; label?: boolean }) {
  const c = useTheme();
  const { big } = useLayout();
  const d = big ? 52 : 44;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('bid.redeal')}
      style={({ pressed }) => ({ height: d, minWidth: d, maxWidth: '100%', borderRadius: radius.chip, backgroundColor: softFill(c), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: label ? 14 : 0, opacity: pressed ? 0.8 : 1 })}
    >
      <IconRepeat color={c.ink} size={20} />
      {label ? <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>{t('bid.redeal')}</Text> : null}
    </Pressable>
  );
}

/** Settings > Allow undo: take back your last call or card. Dimmed while there is nothing of yours to take back. */
export function UndoButton({ onPress, disabled, label, onFelt }: { onPress: () => void; disabled?: boolean; label?: boolean; /** on the green table: a white button, like Claim */ onFelt?: boolean }) {
  const c = useTheme();
  const { big } = useLayout();
  const d = big ? 52 : 44;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={t('play.undo')}
      style={({ pressed }) => ({ height: d, minWidth: d, maxWidth: '100%', borderRadius: radius.chip, backgroundColor: onFelt ? '#FFFFFF' : softFill(c), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: label ? 14 : 0, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 })}
    >
      <IconUndo color={onFelt ? '#111114' : c.ink} size={20} />
      {label ? <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>{t('play.undo')}</Text> : null}
    </Pressable>
  );
}
