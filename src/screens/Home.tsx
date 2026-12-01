import { Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn, Card, Progress as Bar, Rich, Row, Title } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { StreakPill } from '../ui/StreakPill';
import { Door, Tile } from '../ui/Tile';
import { IconCards, IconFriends, IconLearn, IconModes, IconRepeat } from '../ui/icons';
import { useProgress, today } from '../progress';
import { nextUp, pathUnits, lessonDone } from '../content/curriculum';
import { dueCount, type Difficulty } from '../session';

export type HomeAction =
  | { type: 'lesson'; id: string }
  | { type: 'test'; unitId: string }
  | { type: 'testOut'; unitId: string }
  | { type: 'review' }
  | { type: 'round'; count: number; diff: Difficulty }
  | { type: 'daily' }
  | { type: 'tab'; tab: string }
  | { type: 'play' }
  | { type: 'drill'; drill: import('../content/types').DrillId };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function Home({ go }: { go: (a: HomeAction) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const up = nextUp(p);
  const due = dueCount(p);
  const todayXp = p.xpByDay[today()] ?? 0;
  let unitProgress = 0;
  if (up.type !== 'done') {
    const pu = pathUnits(p.path).find((u) => u.unit.id === up.unit.id);
    if (pu) unitProgress = pu.lessons.filter((l) => lessonDone(p, l.id)).length / pu.lessons.length;
  }
  const fresh = up.type === 'lesson' && unitProgress === 0 && up.unit.number === 1;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Title plain="Bridge" em="That" size={size.title + 3} />
        <StreakPill />
      </Row>
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6 }}>{greeting()}. {todayXp >= p.dailyGoal ? 'Daily goal done. Lovely.' : `${p.dailyGoal - todayXp} XP to today's goal.`}</Text>
      <View style={{ marginTop: 10 }}>
        <Bar value={todayXp / p.dailyGoal} height={8} />
      </View>

      <Card style={{ marginTop: 22 }} pad={20}>
        {up.type === 'done' ? (
          <>
            <Title plain="Every module done" size={size.title} />
            <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6 }}>Keep it sharp with practice and real hands.</Text>
          </>
        ) : (
          <>
            <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.primary }}>
              {fresh ? 'Start here' : `Module ${up.unit.number} · ${up.unit.title}`}
            </Text>
            <Rich text={up.type === 'lesson' ? up.lesson.title : 'Module Final Test'} style={{ fontFamily: font.display, fontSize: size.title, marginTop: 4, lineHeight: size.title * 1.25 }} />
            <Rich text={up.type === 'lesson' ? up.lesson.summary : 'Pass with 80% to open the next module. Earlier skills are mixed in.'} style={{ color: c.inkSoft, fontSize: size.small, marginTop: 4 }} />
            {!fresh ? (
              <View style={{ marginTop: 14 }}>
                <Bar value={unitProgress} />
              </View>
            ) : null}
            <View style={{ marginTop: 16 }}>
              <Btn title={fresh ? 'Take your seat' : up.type === 'lesson' ? 'Continue' : 'Take the test'} onPress={() => go(up.type === 'lesson' ? { type: 'lesson', id: up.lesson.id } : { type: 'test', unitId: up.unit.id })} />
            </View>
          </>
        )}
      </Card>

      {due > 0 ? (
        <View style={{ marginTop: 12 }}>
          <Tile icon={<IconRepeat color={c.primary} />} title={`Review ${due} question${due === 1 ? '' : 's'}`} sub="A few minutes keeps them for good." onPress={() => go({ type: 'review' })} />
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>
        <Door icon={<IconLearn color={c.primary} size={26} />} title="Learn" sub="Lessons at the table" onPress={() => go({ type: 'tab', tab: 'learn' })} />
        <Door icon={<IconModes color={c.primary} size={26} />} title="Practice" sub="Sharpen one skill" onPress={() => go({ type: 'tab', tab: 'practice' })} />
        <Door icon={<IconCards color={c.primary} size={26} />} title="Play the computer" sub="Real hands, robot opponents" onPress={() => go({ type: 'play' })} />
        <Door icon={<IconFriends color={c.primary} size={26} />} title="Play with friends" sub="Share a link" badge="Soon" onPress={() => go({ type: 'tab', tab: 'play' })} />
      </View>

      {p.daily[today()] === undefined ? (
        <View style={{ marginTop: 14 }}>
          <Tile icon={<Text style={{ fontFamily: font.bold, fontSize: size.heading, color: c.primary }}>10</Text>} title="Today's ten" sub="Ten fresh hands, new every day." onPress={() => go({ type: 'daily' })} />
        </View>
      ) : null}
    </Screen>
  );
}
