import { useState } from 'react';
import { Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn, Card, Eyebrow, Progress as Bar, Row, Seg, T, Title, Rich, Badge } from '../ui/kit';
import { font, useTheme } from '../ui/theme';
import { StreakPill } from '../ui/StreakPill';
import { HandView } from '../ui/bridge';
import { useProgress, today } from '../progress';
import { nextUp, pathUnits, lessonDone } from '../content/curriculum';
import { glossary } from '../content/glossary';
import { dueCount, type Difficulty } from '../session';
import { IconStar } from '../ui/icons';

export type HomeAction =
  | { type: 'lesson'; id: string }
  | { type: 'test'; unitId: string }
  | { type: 'testOut'; unitId: string }
  | { type: 'review' }
  | { type: 'round'; count: number; diff: Difficulty }
  | { type: 'daily' }
  | { type: 'tab'; tab: string };

const SAMPLE = 'KQ74.A52.J3.K984';

export function Home({ go }: { go: (a: HomeAction) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const [count, setCount] = useState(10);
  const [diff, setDiff] = useState<Difficulty>('medium');
  const up = nextUp(p);
  const due = dueCount(p);
  const todayXp = p.xpByDay[today()] ?? 0;
  const dailyDone = p.daily[today()] !== undefined;
  const dayNum = Math.floor(Date.now() / 86400000);
  const tip = glossary.length ? glossary[dayNum % glossary.length] : null;

  let unitProgress = 0;
  if (up.type !== 'done') {
    const pu = pathUnits(p.path).find((u) => u.unit.id === up.unit.id);
    if (pu) unitProgress = pu.lessons.filter((l) => lessonDone(p, l.id)).length / pu.lessons.length;
  }

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Title plain="Bridge" gold="That" size={32} />
        <StreakPill />
      </Row>

      <Card style={{ marginTop: 16 }}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ fontFamily: font.semibold, color: c.ink, fontSize: 16 }}>Daily goal</Text>
          <Text style={{ fontFamily: font.medium, color: c.muted, fontSize: 15 }}>
            {Math.min(todayXp, p.dailyGoal)} / {p.dailyGoal} XP
          </Text>
        </Row>
        <Bar value={todayXp / p.dailyGoal} gold height={8} />
      </Card>

      <Eyebrow gold>Up next</Eyebrow>
      {up.type === 'done' ? (
        <Card>
          <Title plain="Path" gold="complete" size={24} />
          <T style={{ color: c.muted, marginTop: 6 }}>You've finished every unit on this path. Keep the skills sharp with reviews, the daily challenge and Play a Hand.</T>
        </Card>
      ) : (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge label={`Unit ${up.unit.number} · ${up.unit.title}`} />
            {up.type === 'test' ? <IconStar color={c.gold} /> : null}
          </Row>
          <Title plain={up.type === 'lesson' ? up.lesson.title : 'Final Test'} size={22} style={{ marginTop: 10 }} />
          <Rich text={up.type === 'lesson' ? up.lesson.summary : `Show what you know from ${up.unit.title}. Earlier units get mixed back in. Pass with 80% to open the next unit.`} style={{ color: c.muted, fontSize: 16, marginTop: 4 }} />
          <View style={{ marginVertical: 14 }}>
            <Bar value={unitProgress} gold height={6} />
          </View>
          <Btn title={up.type === 'lesson' ? (unitProgress === 0 && up.unit.number === 1 ? 'Start learning' : 'Continue') : 'Take the test'} onPress={() => go(up.type === 'lesson' ? { type: 'lesson', id: up.lesson.id } : { type: 'test', unitId: up.unit.id })} />
        </Card>
      )}

      {due > 0 ? (
        <Card style={{ marginTop: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.bold, fontSize: 17, color: c.ink }}>Review</Text>
              <Text style={{ fontFamily: font.regular, fontSize: 15, color: c.muted }}>{due} question{due === 1 ? '' : 's'} due. Five minutes keeps them for good.</Text>
            </View>
            <Btn title="Review" small kind="dark" onPress={() => go({ type: 'review' })} />
          </Row>
        </Card>
      ) : null}

      <Eyebrow>Quick round</Eyebrow>
      <Card pad={0}>
        <Row style={{ padding: 14, justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: font.medium, fontSize: 16, color: c.ink, width: 80 }}>Cards</Text>
          <View style={{ flex: 1 }}>
            <Seg options={[5, 10, 15, 20].map((n) => ({ label: String(n), value: n }))} value={count} onChange={setCount} />
          </View>
        </Row>
        <View style={{ height: 1, backgroundColor: c.line }} />
        <Row style={{ padding: 14, justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: font.medium, fontSize: 16, color: c.ink, width: 80 }}>Difficulty</Text>
          <View style={{ flex: 1 }}>
            <Seg options={[{ label: 'EASY', value: 'easy' as Difficulty }, { label: 'MEDIUM', value: 'medium' as Difficulty }, { label: 'HARD', value: 'hard' as Difficulty }]} value={diff} onChange={setDiff} />
          </View>
        </Row>
      </Card>
      <Eyebrow>Count this hand</Eyebrow>
      <Card style={{ alignItems: 'center' }}>
        <HandView hand={SAMPLE} />
        <Text style={{ fontFamily: font.medium, color: c.muted, fontSize: 15, marginTop: 10 }}>Points, shape, opening bid: every round deals fresh hands.</Text>
      </Card>
      <View style={{ marginTop: 14 }}>
        <Btn title={'Play now  ▸'} onPress={() => go({ type: 'round', count, diff })} />
      </View>

      <Eyebrow gold>Daily challenge</Eyebrow>
      <Card>
        <Text style={{ fontFamily: font.bold, fontSize: 17, color: c.ink }}>{dailyDone ? `Today: ${p.daily[today()]} / 10` : 'Ten hands, same for everyone today'}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: 15, color: c.muted, marginTop: 2, marginBottom: 12 }}>
          {dailyDone ? 'Come back tomorrow for a new set. You can replay for practice.' : 'Bidding, leads and scoring, built from the skills you have unlocked.'}
        </Text>
        <Btn title={dailyDone ? 'Play again' : 'Start challenge'} kind={dailyDone ? 'ghost' : 'gold'} small onPress={() => go({ type: 'daily' })} />
      </Card>

      {tip ? (
        <>
          <Eyebrow gold>Term of the day</Eyebrow>
          <Card>
            <Text style={{ fontFamily: font.serif, fontSize: 20, color: c.ink, marginBottom: 4 }}>{tip.term}</Text>
            <Rich text={tip.definition} style={{ fontSize: 16, color: c.muted }} />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
