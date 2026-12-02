/**
 * The opening screen, big and simple: the Hand mark in the family's corner brackets, the wordmark,
 * and three large buttons. Learn shows your next lesson; your record (played, won, lost) and Today's hand sit underneath.
 */
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Wordmark } from '../ui/Wordmark';
import { HandMark } from '../ui/HandMark';
import { Avatar } from '../ui/Avatar';
import { Brackets } from '../ui/Brackets';
import { font, radius, size, TILE, useTheme } from '../ui/theme';
import { GlyphComputer, GlyphFriends, GlyphLearn, IconPerson } from '../ui/icons';
import { useProgress } from '../progress';
import { lessonDone, nextUp, pathUnits } from '../content/curriculum';
import type { NavIntent } from '../nav';

function BigButton({ glyph, title, sub, onPress, primary, progress }: { glyph: ReactNode; title: string; sub: string; onPress: () => void; primary?: boolean; progress?: number }) {
  const c = useTheme();
  const fg = primary ? c.onPrimary : c.ink;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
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
      <View style={{ width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: primary ? c.onPrimarySoft : c.primarySoft }}>{glyph}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.display, fontSize: size.title - 3, color: fg }}>{title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: size.small, color: fg, opacity: primary ? 0.85 : 0.7, marginTop: 1 }}>
          {sub}
        </Text>
        {progress !== undefined ? (
          <View style={{ height: 5, borderRadius: 3, backgroundColor: c.onPrimarySoft, marginTop: 8, overflow: 'hidden' }}>
            <View style={{ width: `${Math.max(4, progress * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: c.onPrimary }} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

export function Home({ go }: { go: (a: NavIntent) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const up = nextUp(p);
  const unitLessons = up.type === 'done' ? [] : (pathUnits(p.path).find((u) => u.unit.id === up.unit.id)?.lessons ?? []);
  const unitShare = unitLessons.length ? unitLessons.filter((l) => lessonDone(p, l.id)).length / unitLessons.length : 1;
  const fresh = up.type === 'lesson' && up.unit.number === 1 && !Object.keys(p.lessons).length;
  const learnSub = fresh ? 'Start with your first lesson' : up.type === 'lesson' ? `Next: ${up.lesson.title}` : up.type === 'test' ? `Next: the module ${up.unit.number} test` : 'All modules done';
  const rec = p.record;
  const played = rec.won + rec.lost + rec.tied;

  return (
    <Screen tabs={false}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => go({ type: 'me' })} accessibilityLabel="Your progress and settings" style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
          {p.avatar ? <Avatar seed={p.avatar} size={40} /> : <IconPerson color={c.ink} />}
        </Pressable>
      </View>

      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <Brackets color={c.primary} arm={26} weight={3.5} pad={16}>
          <HandMark size={104} tile={TILE} />
        </Brackets>
        <View style={{ marginTop: 18 }}>
          <Wordmark size={36} />
        </View>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4 }}>Learn bridge. Play bridge.</Text>
      </View>

      <View style={{ gap: 12, marginTop: 30 }}>
        <BigButton primary glyph={<GlyphLearn color={c.onPrimary} />} title="Learn" sub={learnSub} progress={fresh ? undefined : unitShare} onPress={() => go({ type: 'learn' })} />
        <BigButton glyph={<GlyphComputer color={c.primary} />} title="Play with computer" sub="Bid and play a full hand" onPress={() => go({ type: 'computer' })} />
        <BigButton glyph={<GlyphFriends color={c.primary} />} title="Play with friends" sub="Share a game PIN" onPress={() => go({ type: 'friends' })} />
      </View>

      {/* your record: hands your side won, lost, and ties against a friend's challenge */}
      <View style={{ marginTop: 26, alignItems: 'center', gap: 14 }}>
        {played ? (
          <View accessibilityLabel={`Your record: ${played} hands played, ${rec.won} won, ${rec.lost} lost${rec.tied ? `, ${rec.tied} tied` : ''}`} style={{ flexDirection: 'row', alignSelf: 'stretch', borderWidth: 1, borderColor: c.line, borderRadius: radius.card, backgroundColor: c.surface }}>
            {[
              ['Played', played],
              ['Won', rec.won],
              ['Lost', rec.lost],
              ...(rec.tied ? [['Tied', rec.tied]] : []),
            ].map(([label, n], i) => (
              <View key={label as string} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
                <Text style={{ fontFamily: font.number, fontSize: size.title, color: label === 'Won' ? c.primary : c.ink }}>{n}</Text>
                <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{label}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>Play a hand and your record starts here.</Text>
        )}
        <Pressable
          onPress={() => go({ type: 'play', level: 'intermediate', daily: true, coached: true })}
          accessibilityRole="button"
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ borderWidth: 1, borderColor: c.line, borderRadius: radius.chip, minHeight: 44, justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 14, backgroundColor: pressed || hovered ? c.surfaceAlt : 'transparent' })}
        >
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink }}>Today's hand {'\u203a'}</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
