/** The opening screen: three clear choices. Learn, Play with computer, Play with friends. */
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Wordmark } from '../ui/Wordmark';
import { font, radius, size, useTheme } from '../ui/theme';
import { IconCards, IconFriends, IconLearn, IconPerson } from '../ui/icons';
import { useProgress } from '../progress';
import { nextUp } from '../content/curriculum';
import { useLayout } from '../ui/layout';
import type { NavIntent } from '../nav';

function BigChoice({ icon, title, sub, onPress, primary }: { icon: ReactNode; title: string; sub: string; onPress: () => void; primary?: boolean }) {
  const c = useTheme();
  const { wide } = useLayout();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => ({
        flex: wide ? 1 : undefined,
        flexDirection: wide ? 'column' : 'row',
        alignItems: wide ? 'flex-start' : 'center',
        gap: 18,
        backgroundColor: primary ? c.primary : c.surface,
        borderRadius: radius.card + 4,
        padding: 22,
        minHeight: wide ? 220 : 112,
        borderWidth: primary ? 0 : 1,
        borderColor: c.line,
        opacity: pressed ? 0.9 : 1,
        transform: [{ scale: pressed ? 0.99 : 1 }],
      })}
    >
      <View style={{ width: 60, height: 60, borderRadius: 18, backgroundColor: primary ? 'rgba(255,255,255,0.18)' : c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.title, color: primary ? c.onPrimary : c.ink }}>{title}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: primary ? c.onPrimary : c.inkSoft, opacity: primary ? 0.9 : 1, marginTop: 2, lineHeight: size.small * 1.35 }}>{sub}</Text>
      </View>
    </Pressable>
  );
}

export function Home({ go }: { go: (a: NavIntent) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const { wide } = useLayout();
  const up = nextUp(p);
  const learnSub = up.type === 'lesson' ? (up.unit.number === 1 && !Object.keys(p.lessons).length ? 'Start with your first lesson at the table.' : `Next: ${up.lesson.title}`) : up.type === 'test' ? `Next: Module ${up.unit.number} test` : 'Every module done. Keep sharp with practice.';
  return (
    <Screen tabs={false} wideContent>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Wordmark />
        <Pressable onPress={() => go({ type: 'me' })} accessibilityLabel="Your progress and settings" style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
          <IconPerson color={c.ink} />
        </Pressable>
      </View>
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 8, marginBottom: 28 }}>What would you like to do?</Text>
      {/* side by side on iPad landscape and desktop, stacked on phones */}
      <View style={{ gap: 14, flexDirection: wide ? 'row' : 'column', alignItems: 'stretch' }}>
        <BigChoice primary icon={<IconLearn color={c.onPrimary} size={30} />} title="Learn" sub={learnSub} onPress={() => go({ type: 'learn' })} />
        <BigChoice icon={<IconCards color={c.primary} size={30} />} title="Play with computer" sub="A real hand at the table. Choose your level." onPress={() => go({ type: 'computer' })} />
        <BigChoice icon={<IconFriends color={c.primary} size={30} />} title="Play with friends" sub="One device at the table, or send a deal by link." onPress={() => go({ type: 'friends' })} />
      </View>
    </Screen>
  );
}
