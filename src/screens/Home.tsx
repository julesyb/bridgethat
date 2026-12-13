/**
 * The opening screen, big and simple: the Hand mark in the family's corner brackets, the wordmark,
 * then two choices: Play and Learn.
 */
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Wordmark } from '../ui/Wordmark';
import { HandMark } from '../ui/HandMark';
import { Avatar } from '../ui/Avatar';
import { Brackets } from '../ui/Brackets';
import { font, size, TILE, TILE_INK, useTheme } from '../ui/theme';
import { GlyphLearn, GlyphPlay, IconPerson } from '../ui/icons';
import { MenuRow } from '../ui/MenuRow';
import { useProgress } from '../progress';
import { lessonDone, nextUp, pathUnits } from '../content/curriculum';
import type { NavIntent } from '../nav';
import { t } from '../i18n';

/** `resumable`: an unfinished hand against the computer is waiting; Play says so, and the computer option carries it on. */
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
        <MenuRow glyph={<GlyphPlay size={24} color={c.primary} />} title={t('home.play')} sub={resumable ? t('home.continue') : t('home.playSub')} onPress={() => go({ type: 'playMenu' })} />
        <MenuRow glyph={<GlyphLearn size={24} color={c.primary} />} title={t('home.learn')} sub={learnSub} progress={fresh ? undefined : unitShare} onPress={() => go({ type: 'learn' })} />
      </View>
    </Screen>
  );
}
