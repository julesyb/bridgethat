import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn, Title } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { HandView } from '../ui/bridge';
import { useProgress, type PathMode } from '../progress';

function Option({ title, sub, on, onPress }: { title: string; sub: string; on: boolean; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={[{ backgroundColor: c.surface, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 2, borderColor: on ? c.primary : 'transparent' }, { borderColor: on ? c.primary : c.line, borderWidth: on ? 2 : 1 }]}>
      <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>{title}</Text>
      <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4, lineHeight: 22 }}>{sub}</Text>
    </Pressable>
  );
}

export function Onboarding() {
  const c = useTheme();
  const { update } = useProgress();
  const [step, setStep] = useState(0);
  const [path, setPath] = useState<PathMode>('quick');
  const [exp, setExp] = useState<'new' | 'some' | 'plays'>('new');
  const [goal, setGoal] = useState(50);

  const finish = () => update((p) => ({ ...p, onboarded: true, path, dailyGoal: goal, placement: exp === 'new' ? 'skipped' : 'pending' }));

  return (
    <Screen tabs={false}>
      {step === 0 ? (
        <View style={{ alignItems: 'center', paddingTop: 30 }}>
          <Title plain="Learn bridge," size={38} style={{ textAlign: 'center' }} />
          <Title em="one trick at a time" size={34} style={{ textAlign: 'center' }} />
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, textAlign: 'center', marginTop: 14, lineHeight: 26 }}>
            Bite-sized lessons that go all the way to expert strategy, then real hands to practice on. Free forever. No ads, no paywall.
          </Text>
          <View style={{ marginVertical: 28 }}>
            <HandView hand="AKJ74.KQ3.A82.95" showHcp />
          </View>
          <View style={{ width: '100%' }}>
            <Btn title="Get started" onPress={() => setStep(1)} />
          </View>
        </View>
      ) : step === 1 ? (
        <View style={{ paddingTop: 20 }}>
          <Title plain="Pick your" em="path" size={30} />
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginVertical: 12 }}>You can switch any time in Settings. Progress carries over.</Text>
          <Option title="Quick Start" sub="The essentials to sit down at a table and play a friendly game: rules, points, core bidding, simple play and scoring." on={path === 'quick'} onPress={() => setPath('quick')} />
          <Option title="Deep Dive" sub="Every lesson, micro step by micro step. Bidding, conventions, declarer play, defense, laws and expert technique. Finish it and you'll be a strong player." on={path === 'deep'} onPress={() => setPath('deep')} />
          <Btn title="Next" onPress={() => setStep(2)} />
        </View>
      ) : step === 2 ? (
        <View style={{ paddingTop: 20 }}>
          <Title plain="How much bridge" em="do you know?" size={28} />
          <View style={{ height: 14 }} />
          <Option title="I'm brand new" sub="Start from what a trick is. Lessons unlock one by one." on={exp === 'new'} onPress={() => setExp('new')} />
          <Option title="I know a little" sub="Take a quick placement quiz and skip what you already know." on={exp === 'some'} onPress={() => setExp('some')} />
          <Option title="I already play" sub="Placement quiz first. You can also test out of any unit later." on={exp === 'plays'} onPress={() => setExp('plays')} />
          <Btn title="Next" onPress={() => setStep(3)} />
        </View>
      ) : (
        <View style={{ paddingTop: 20 }}>
          <Title plain="Set a" em="daily goal" size={30} />
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginVertical: 12 }}>A little every day beats a lot once a week. Your streak counts any day you earn XP.</Text>
          <Option title="Casual: 30 XP" sub="About 5 minutes. One lesson." on={goal === 30} onPress={() => setGoal(30)} />
          <Option title="Regular: 50 XP" sub="About 10 minutes. A lesson and a review." on={goal === 50} onPress={() => setGoal(50)} />
          <Option title="Serious: 100 XP" sub="About 20 minutes. For the road to expert." on={goal === 100} onPress={() => setGoal(100)} />
          <Btn title={exp === 'new' ? "Let's play" : 'Start placement quiz'} onPress={finish} />
        </View>
      )}
    </Screen>
  );
}
