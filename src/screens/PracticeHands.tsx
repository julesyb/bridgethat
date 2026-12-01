/** Learn > Practice hands: real deals with the coach beside you, then a debrief. */
import { Text, View } from 'react-native';
import { Btn, Card } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { useProgress, today } from '../progress';
import type { NavIntent } from '../nav';

export function PracticeHands({ go }: { go: (a: NavIntent) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const todays = p.dailyHands?.[today()];
  return (
    <View style={{ gap: 14 }}>
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, lineHeight: size.body * 1.4 }}>
        Play a full hand with the coach beside you: a plan before trick one, tips as you go, and a debrief afterwards showing which cards made the difference.
      </Text>
      <Btn title="Deal a practice hand" onPress={() => go({ type: 'play', level: 'beginner', coached: true })} />
      <Card pad={20}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>Today's hand</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4, marginBottom: 14, lineHeight: size.small * 1.4 }}>
          {todays !== undefined ? `You took ${todays} tricks today. A new deal arrives tomorrow.` : 'One deal a day, the same for every player, like the bridge column in the paper.'}
        </Text>
        <Btn title={todays !== undefined ? 'Play it again' : "Play today's hand"} kind="secondary" onPress={() => go({ type: 'play', level: 'intermediate', daily: true, coached: true })} />
      </Card>
    </View>
  );
}
