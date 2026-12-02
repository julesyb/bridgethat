/**
 * Play with computer: carry on the game you left, or pick how strong the computer is and start a new one.
 * The first time, you also choose the game (Chicago rounds or single hands); after that it is a line with Change,
 * which opens Settings.
 */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { font, radius, size, useTheme } from '../ui/theme';
import { LEVELS, type Level } from '../engine/robots';
import { useProgress } from '../progress';
import type { SavedHand } from '../savedHand';
import { t } from '../i18n';

type Game = 'chicago' | 'single';
const GAMES: { id: Game; title: 'game.chicago' | 'game.single'; sub: 'game.chicagoSub' | 'game.singleSub' }[] = [
  { id: 'chicago', title: 'game.chicago', sub: 'game.chicagoSub' },
  { id: 'single', title: 'game.single', sub: 'game.singleSub' },
];

export function ComputerLevel({ onPick, onBack, saved, onContinue, onSettings }: { onPick: (level: Level) => void; onBack: () => void; saved?: SavedHand | null; onContinue?: () => void; onSettings?: () => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  // first time: the game is chosen here, once (Chicago unless you pick otherwise)
  const firstTime = !p.game;
  const [game, setGame] = useState<Game>(p.game ?? 'chicago');
  return (
    <Screen title={t('level.title')} onBack={onBack}>
      {firstTime ? (
        <View style={{ gap: 10, marginTop: 4, marginBottom: 18 }}>
          <Text style={{ fontFamily: font.display, fontSize: size.heading, color: c.ink }}>{t('game.title')}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, lineHeight: size.small * 1.45 }}>{t('game.once')}</Text>
          {GAMES.map((g) => {
            const on = game === g.id;
            return (
              <Pressable
                key={g.id}
                onPress={() => setGame(g.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: radius.card + 4, borderWidth: on ? 2.5 : 1.5, borderColor: on ? c.primary : c.lineControl, backgroundColor: c.surface }}
              >
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 7 : 2, borderColor: on ? c.primary : c.lineControl, marginTop: 1 }} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontFamily: font.semibold, fontSize: size.body + 1, color: c.ink }}>{t(g.title)}</Text>
                  <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, lineHeight: size.small * 1.4 }}>{t(g.sub)}</Text>
                </View>
              </Pressable>
            );
          })}
          <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.inkSoft, marginTop: 10 }}>{t('game.pickLevel')}</Text>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4, padding: 14, borderRadius: radius.card, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>{t('game.label')}</Text>
            <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{t(p.game === 'chicago' ? 'game.chicago' : 'game.single')}</Text>
          </View>
          {onSettings ? (
            <Pressable onPress={onSettings} accessibilityRole="button" hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.primary }}>{t('game.change')}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
      {saved && onContinue ? (
        <>
          <Pressable
            onPress={onContinue}
            accessibilityRole="button"
            accessibilityLabel={t('level.continue')}
            style={({ pressed }) => ({ marginTop: 8, borderRadius: radius.card + 4, backgroundColor: c.primary, paddingVertical: 18, paddingHorizontal: 20, transform: [{ scale: pressed ? 0.985 : 1 }] })}
          >
            <Text style={{ fontFamily: font.display, fontSize: size.title - 2, color: c.onPrimary }}>{t('level.continue')}</Text>
            <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.onPrimary, opacity: 0.9, marginTop: 4 }}>
              {[
                t('bid.explainBoard', { n: saved.fresh.board }),
                saved.level ? t(`level.${saved.level}`) : null,
                saved.session.hands ? t('level.scoreLine', { we: saved.session.we, they: saved.session.they }) : null,
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </Text>
          </Pressable>
          <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.inkSoft, marginTop: 24 }}>{t('level.newGame')}</Text>
        </>
      ) : null}
      <View style={{ gap: 12, marginTop: 8 }}>
        {LEVELS.map((l) => {
          const last = l.id === p.robots;
          return (
            <Pressable
              key={l.id}
              onPress={() => {
                update((x) => ({ ...x, robots: l.id, game: x.game ?? game }));
                onPick(l.id);
              }}
              accessibilityRole="button"
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                minHeight: 76,
                borderRadius: radius.card + 4,
                borderWidth: last ? 2.5 : 1.5,
                borderColor: last ? c.primary : c.lineControl,
                backgroundColor: hovered ? c.surfaceAlt : c.surface,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ scale: pressed ? 0.985 : 1 }],
              })}
            >
              <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>{t(`level.${l.id}`)}</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
