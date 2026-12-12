/**
 * The opening screen, big and simple: the Hand mark in the family's corner brackets, the wordmark,
 * then Play (which opens to With computer and With friends) and Learn underneath it.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Wordmark } from '../ui/Wordmark';
import { HandMark } from '../ui/HandMark';
import { Avatar } from '../ui/Avatar';
import { Brackets } from '../ui/Brackets';
import { font, radius, size, TILE, TILE_INK, useTheme } from '../ui/theme';
import { GlyphLearn, GlyphPlay, IconChevron, IconPerson, IconRepeat } from '../ui/icons';
import { FadeIn } from '../ui/motion';
import { useProgress } from '../progress';
import { lessonDone, nextUp, pathUnits } from '../content/curriculum';
import type { NavIntent } from '../nav';
import { t } from '../i18n';

function BigButton({ glyph, title, sub, onPress, primary, progress, open }: { glyph: ReactNode; title: string; sub: string; onPress: () => void; primary?: boolean; progress?: number; open?: boolean }) {
  const c = useTheme();
  const fg = primary ? c.onPrimary : c.ink;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
      accessibilityState={open === undefined ? undefined : { expanded: open }}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingVertical: 18,
        paddingHorizontal: 20,
        minHeight: 84,
        borderRadius: radius.card + 4,
        backgroundColor: primary ? c.primary : hovered ? c.surfaceAlt : c.surface,
        borderWidth: primary ? 0 : 1.5,
        borderColor: c.lineControl,
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      <View style={{ width: 52, height: 52, borderRadius: radius.card, alignItems: 'center', justifyContent: 'center', backgroundColor: primary ? c.onPrimarySoft : c.primarySoft }}>{glyph}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.display, fontSize: size.title - 3, color: fg }}>{title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: size.small, color: fg, opacity: primary ? 0.85 : 0.7, marginTop: 1 }}>
          {sub}
        </Text>
        {progress !== undefined ? (
          <View style={{ height: 5, borderRadius: 3, backgroundColor: primary ? c.onPrimarySoft : c.line, marginTop: 8, overflow: 'hidden' }}>
            <View style={{ width: `${Math.max(4, progress * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: primary ? c.onPrimary : c.primary }} />
          </View>
        ) : null}
      </View>
      {open !== undefined ? (
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <IconChevron color={fg} size={22} />
        </View>
      ) : null}
    </Pressable>
  );
}

/** One of the two choices under Play: a slim row of plain text with an arrow, clearly smaller than Play itself. */
function PlayChoice({ title, sub, onPress, first }: { title: string; sub: string; onPress: () => void; first?: boolean }) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 56,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.line,
        backgroundColor: pressed || hovered ? c.surfaceAlt : 'transparent',
      })}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 1 }}>{sub}</Text>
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
  const [playOpen, setPlayOpen] = useState(!!resumable);
  // a game left part way opens Play, so Continue is one tap away (the saved game loads just after Home appears)
  useEffect(() => {
    if (resumable) setPlayOpen(true);
  }, [resumable]);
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

      <View style={{ gap: 12, marginTop: 30 }}>
        <BigButton primary open={playOpen} glyph={<GlyphPlay color={c.onPrimary} />} title={t('home.play')} sub={resumable ? t('home.continue') : t('home.playSub')} onPress={() => setPlayOpen((o) => !o)} />
        {playOpen ? (
          <FadeIn rise={-6} style={{ marginHorizontal: 12, marginTop: -4, backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
            <PlayChoice first title={t('home.withComputer')} sub={resumable ? t('home.continue') : t('home.computerSub')} onPress={() => go({ type: 'computer' })} />
            <PlayChoice title={t('home.withFriends')} sub={t('home.friendsSub')} onPress={() => go({ type: 'friends' })} />
          </FadeIn>
        ) : null}
        <BigButton glyph={<GlyphLearn color={c.primary} />} title={t('home.learn')} sub={learnSub} progress={fresh ? undefined : unitShare} onPress={() => go({ type: 'learn' })} />
        <BigButton glyph={<IconRepeat size={28} color={c.primary} />} title={t('home.practice')} sub={t('home.practiceSub')} onPress={() => go({ type: 'practice' })} />
      </View>
    </Screen>
  );
}
