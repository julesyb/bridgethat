/**
 * The opening screen, big and simple: the Hand mark in the family's corner brackets, the wordmark,
 * then four equal rows: play the computer, play with friends, Learn and Practice.
 */
import { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Wordmark } from '../ui/Wordmark';
import { HandMark } from '../ui/HandMark';
import { Avatar } from '../ui/Avatar';
import { Brackets } from '../ui/Brackets';
import { font, radius, size, TILE, TILE_INK, useTheme } from '../ui/theme';
import { GlyphLearn, GlyphPlay, IconChevron, IconPerson, IconRepeat } from '../ui/icons';
import { useProgress } from '../progress';
import { lessonDone, nextUp, pathUnits } from '../content/curriculum';
import type { NavIntent } from '../nav';
import { t } from '../i18n';

/** One row on Home: icon tile, title, one line under it, an arrow. All four rows look the same. */
function BigButton({ glyph, title, sub, onPress, progress }: { glyph: ReactNode; title: string; sub: string; onPress: () => void; progress?: number }) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 14,
        paddingHorizontal: 16,
        minHeight: 72,
        borderRadius: radius.card,
        backgroundColor: hovered || pressed ? c.surfaceAlt : c.surface,
        borderWidth: 1,
        borderColor: c.line,
      })}
    >
      <View style={{ width: 44, height: 44, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft }}>{glyph}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>{title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 2 }}>
          {sub}
        </Text>
        {progress !== undefined ? (
          <View style={{ height: 4, borderRadius: 2, backgroundColor: c.line, marginTop: 8, overflow: 'hidden' }}>
            <View style={{ width: `${Math.max(4, progress * 100)}%`, height: '100%', borderRadius: 2, backgroundColor: c.primary }} />
          </View>
        ) : null}
      </View>
      <IconChevron color={c.inkSoft} size={18} />
    </Pressable>
  );
}

/** `resumable`: an unfinished hand against the computer is waiting; Play with computer carries it on. */
export function Home({ go, resumable }: { go: (a: NavIntent) => void; resumable?: boolean }) {
  const c = useTheme();
  const { p } = useProgress();
  const up = nextUp(p);
  const unitLessons = up.type === 'done' ? [] : (pathUnits(p.path).find((u) => u.unit.id === up.unit.id)?.lessons ?? []);
  const unitShare = unitLessons.length ? unitLessons.filter((l) => lessonDone(p, l.id)).length / unitLessons.length : 1;
  const fresh = up.type === 'lesson' && up.unit.number === 1 && !Object.keys(p.lessons).length;
  const learnSub = fresh ? t('home.learnFirst') : up.type === 'lesson' ? t('home.next', { title: up.lesson.title }) : up.type === 'test' ? t('home.nextTest', { n: up.unit.number }) : t('home.allDone');

  return (
    <Screen tabs={false}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => go({ type: 'me' })} accessibilityLabel={t('home.you')} style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
          {p.avatar ? <Avatar seed={p.avatar} size={40} /> : <IconPerson color={c.ink} />}
        </Pressable>
      </View>

      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <Brackets color={c.primary} arm={26} weight={3.5} pad={16}>
          <HandMark size={104} tile={TILE} ink={TILE_INK} />
        </Brackets>
        <View style={{ marginTop: 18 }}>
          <Wordmark size={36} />
        </View>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4 }}>{t('home.tagline')}</Text>
      </View>

      <View style={{ gap: 10, marginTop: 30 }}>
        <BigButton glyph={<GlyphPlay size={24} color={c.primary} />} title={t('home.withComputer')} sub={resumable ? t('home.continue') : t('home.computerSub')} onPress={() => go({ type: 'computer' })} />
        <BigButton glyph={<IconPerson size={24} color={c.primary} />} title={t('home.withFriends')} sub={t('home.friendsSub')} onPress={() => go({ type: 'friends' })} />
        <BigButton glyph={<GlyphLearn size={24} color={c.primary} />} title={t('home.learn')} sub={learnSub} progress={fresh ? undefined : unitShare} onPress={() => go({ type: 'learn' })} />
        <BigButton glyph={<IconRepeat size={22} color={c.primary} />} title={t('home.practice')} sub={t('home.practiceSub')} onPress={() => go({ type: 'practice' })} />
      </View>
    </Screen>
  );
}
