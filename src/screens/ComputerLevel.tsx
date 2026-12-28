/**
 * Play with the computer: carry on the game you left, or set up a new one.
 * Game type and level are both visible at once; one Deal button at the bottom starts it.
 */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Seg } from '../ui/kit';
import { Pill } from '../ui/Tiles';
import { font, size, useTheme } from '../ui/theme';
import { LEVELS, type Level } from '../engine/robots';
import { useProgress } from '../progress';
import type { SavedHand } from '../savedHand';
import { t } from '../i18n';
import Svg, { Path } from 'react-native-svg';

type Game = 'chicago' | 'rubber';

function Label({ children }: { children: string }) {
  const c = useTheme();
  return <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, marginBottom: 10, marginTop: 22 }}>{children}</Text>;
}

export function ComputerLevel({ onPick, onBack, saved, onContinue }: { onPick: (level: Level) => void; onBack: () => void; saved?: SavedHand | null; onContinue?: () => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  const game: Game = p.game === 'rubber' ? 'rubber' : 'chicago';
  const [level, setLevel] = useState<Level>(p.robots ?? 'intermediate');
  const meta = saved ? [t('bid.explainBoard', { n: saved.fresh.board }), saved.level ? t(`level.${saved.level}`) : null].filter(Boolean).join(' · ') : '';
  const deal = () => {
    update((x) => ({ ...x, robots: level, game }));
    onPick(level);
  };
  // the four level names share one size, small enough for the longest to fit its tile on a narrow phone, in any
  // language (iOS could shrink each to fit, the web can't)
  const [rowW, setRowW] = useState(0);
  const longest = Math.max(...LEVELS.map((l) => t(`level.${l.id}`).length));
  const tileText = rowW ? (rowW - 3 * 8) / 4 - 2 * 4 - 2 : Infinity;
  const labelSize = Math.max(size.tiny, Math.min(size.body, Math.floor(tileText / (longest * 0.62))));
  return (
    <Screen title={t('home.withComputer')} backLabel={t('home.play')} onBack={onBack} footer={<Pill big title={t('level.deal')} onPress={deal} />}>
      {saved && onContinue ? (
        <Pressable
          onPress={onContinue}
          accessibilityRole="button"
          accessibilityLabel={`${t('level.continue')}. ${meta}`}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? c.surfaceAlt : c.surface, borderRadius: 18, borderWidth: 1, borderColor: c.line, paddingVertical: 14, paddingHorizontal: 16 })}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{t('level.continue')}</Text>
            <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 2 }}>{meta}</Text>
          </View>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={16} height={16} viewBox="0 0 24 24">
              <Path d="M8 5v14l11-7z" fill={c.bg} />
            </Svg>
          </View>
        </Pressable>
      ) : null}

      <Label>{saved ? t('level.newGame') : t('game.label')}</Label>
      <Seg<Game>
        options={[
          { label: t('game.chicago'), value: 'chicago' },
          { label: t('game.rubber'), value: 'rubber' },
        ]}
        value={game}
        onChange={(g) => update((x) => ({ ...x, game: g }))}
      />

      <Label>{t('game.pickLevel')}</Label>
      <View onLayout={(e) => setRowW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', gap: 8 }}>
        {LEVELS.map((l, i) => {
          const on = l.id === level;
          return (
            <Pressable
              key={l.id}
              onPress={() => setLevel(l.id)}
              accessibilityRole="radio"
              aria-selected={on}
              accessibilityLabel={t(`level.${l.id}`)}
              style={({ pressed }) => ({ flex: 1, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4, borderRadius: 16, borderWidth: 1, borderColor: on ? c.primary : c.line, backgroundColor: on ? c.primarySoft : pressed ? c.surfaceAlt : c.surface })}
            >
              <Text numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: labelSize, color: on ? c.primary : c.ink }}>{t(`level.${l.id}`)}</Text>
              <View style={{ flexDirection: 'row', gap: 4, marginTop: 8 }}>
                {[0, 1, 2, 3].map((d) => (
                  <View key={d} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: d <= i ? c.primary : c.lineControl, opacity: d <= i ? 1 : 0.5 }} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
