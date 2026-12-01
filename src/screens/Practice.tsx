import { useState } from 'react';
import { Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn, Card, Eyebrow, Seg, Title } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { Tile } from '../ui/Tile';
import { IconCalendar, IconRepeat } from '../ui/icons';
import { useProgress, today } from '../progress';
import type { DrillId } from '../content/types';
import { DRILL_INFO } from '../engine/drills';
import { drillLesson, drillUnlocked } from '../content/curriculum';
import { dueCount, type Difficulty } from '../session';
import type { HomeAction } from './Home';

const GROUPS: { title: string; help: string; drills: DrillId[] }[] = [
  { title: 'Counting', help: 'The habits every good player has.', drills: ['hcp', 'balanced', 'tricksNeeded', 'winners'] },
  { title: 'Bidding', help: 'Find the right call, fast.', drills: ['opening', 'respond1NT', 'respondMajor', 'overcall'] },
  { title: 'Card play', help: 'What to lead and when.', drills: ['leadcard'] },
  { title: 'Scoring', help: 'Know what a contract is worth.', drills: ['score'] },
];

const GLYPH: Record<string, string> = { Counting: '#', Bidding: '1♣', 'Card play': '♠', Scoring: '+' };

export function Practice({ go }: { go: (a: HomeAction) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const [count, setCount] = useState(10);
  const [diff, setDiff] = useState<Difficulty>('medium');
  const due = dueCount(p);
  return (
    <Screen>
      <Title plain="Practice" em="skills" />
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6 }}>Fresh hands every time. Each skill opens once you've learned it.</Text>

      <Card style={{ marginTop: 18 }} pad={18}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>Mixed round</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 2, marginBottom: 14 }}>A bit of everything you know.</Text>
        <Seg options={[5, 10, 15, 20].map((n) => ({ label: `${n} hands`, value: n }))} value={count} onChange={setCount} />
        <View style={{ height: 10 }} />
        <Seg options={[{ label: 'Easy', value: 'easy' as Difficulty }, { label: 'Medium', value: 'medium' as Difficulty }, { label: 'Hard', value: 'hard' as Difficulty }]} value={diff} onChange={setDiff} />
        <View style={{ marginTop: 16 }}>
          <Btn title="Start" onPress={() => go({ type: 'round', count, diff })} />
        </View>
      </Card>

      <View style={{ marginTop: 12 }}>
        <Tile icon={<IconRepeat color={c.primary} />} title="Review" sub={due ? `${due} due now` : 'Nothing due. Questions return as you learn.'} disabled={!due} onPress={() => go({ type: 'review' })} />
        <Tile icon={<IconCalendar color={c.primary} />} title="Today's ten" sub={p.daily[today()] !== undefined ? `You scored ${p.daily[today()]} of 10 today` : 'Ten fresh hands, new every day'} onPress={() => go({ type: 'daily' })} />
      </View>

      {GROUPS.map((g) => (
        <View key={g.title}>
          <Eyebrow>{g.title} {'·'} {g.help}</Eyebrow>
          {g.drills.map((d) => {
            const info = DRILL_INFO[d];
            const open = drillUnlocked(p, d);
            const st = p.drills[d];
            return (
              <Tile
                key={d}
                icon={<Text style={{ fontFamily: font.bold, fontSize: size.body, color: c.primary }}>{GLYPH[g.title]}</Text>}
                title={info.title}
                sub={open ? (st ? `${info.blurb} ${Math.round((st.correct / st.played) * 100)}% right so far.` : info.blurb) : `Opens after the lesson "${drillLesson(d)?.title ?? ''}"`}
                disabled={!open}
                onPress={() => go({ type: 'drill', drill: d })}
              />
            );
          })}
        </View>
      ))}
    </Screen>
  );
}
