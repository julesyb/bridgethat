import { Text, View } from 'react-native';
import { Btn, Eyebrow } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { Tile } from '../ui/Tile';
import { IconRepeat } from '../ui/icons';
import { useProgress } from '../progress';
import type { DrillId } from '../content/types';
import { DRILL_INFO } from '../engine/drills';
import { drillLesson, drillUnlocked } from '../content/curriculum';
import { dueCount } from '../session';
import type { NavIntent } from '../nav';

const GROUPS: { title: string; help: string; drills: DrillId[] }[] = [
  { title: 'Counting', help: 'The habits every good player has.', drills: ['hcp', 'balanced', 'tricksNeeded', 'winners'] },
  { title: 'Bidding', help: 'Find the right call, fast.', drills: ['opening', 'respond1NT', 'respondMajor', 'overcall'] },
  { title: 'Card play', help: 'What to lead and when.', drills: ['leadcard'] },
  { title: 'Scoring', help: 'Know what a contract is worth.', drills: ['score'] },
];

const GLYPH: Record<string, string> = { Counting: '#', Bidding: '1♣', 'Card play': '♠', Scoring: '+' };

export function PracticeBody({ go }: { go: (a: NavIntent) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const due = dueCount(p);
  return (
    <View>
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4, lineHeight: size.body * 1.4 }}>Fresh hands every time. Each skill opens once you've learned it.</Text>
      <View style={{ marginTop: 14 }}>
        <Btn title="Mixed practice: 10 hands" onPress={() => go({ type: 'round', count: 10, diff: 'medium' })} />
      </View>

      <View style={{ marginTop: 12 }}>
        <Tile icon={<IconRepeat color={c.primary} />} title="Review" sub={due ? `${due} due now` : 'Nothing due. Questions return as you learn.'} disabled={!due} onPress={() => go({ type: 'review' })} />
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
    </View>
  );
}
