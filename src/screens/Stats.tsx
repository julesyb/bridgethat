import { Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Card, Eyebrow, Progress as Bar, Title, shadow } from '../ui/kit';
import { font, useTheme } from '../ui/theme';
import { dayOffset, levelInfo, liveStreak, useProgress } from '../progress';
import { lessonKeys, pathUnits, lessonDone, unitTestPassed } from '../content/curriculum';
import { mastery } from '../srs';

function Stat({ v, l }: { v: string | number; l: string }) {
  const c = useTheme();
  return (
    <View style={[{ flex: 1, backgroundColor: c.surface, borderRadius: 14, padding: 14, minWidth: '45%' }, shadow(c.dark)]}>
      <Text style={{ fontFamily: font.serif, fontSize: 28, color: c.ink }}>{v}</Text>
      <Text style={{ fontFamily: font.semibold, fontSize: 12, letterSpacing: 1.2, color: c.muted, textTransform: 'uppercase' }}>{l}</Text>
    </View>
  );
}

export function Stats() {
  const c = useTheme();
  const { p } = useProgress();
  const lv = levelInfo(p.xp);
  const units = pathUnits('deep');
  const allLessons = units.flatMap((u) => u.lessons);
  const days = [-6, -5, -4, -3, -2, -1, 0].map((n) => ({ d: dayOffset(n), xp: p.xpByDay[dayOffset(n)] ?? 0 }));
  const maxXp = Math.max(p.dailyGoal, ...days.map((d) => d.xp));
  const dayName = (d: string) => ['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(d + 'T12:00:00').getDay()];
  const learned = Object.keys(p.items).length;
  const solid = Object.values(p.items).filter((r) => r.box >= 3).length;

  return (
    <Screen>
      <Title plain="Your" gold="stats" size={30} />
      <Card style={{ marginTop: 14 }}>
        <Text style={{ fontFamily: font.serif, fontSize: 22, color: c.ink }}>Level {lv.level}</Text>
        <Text style={{ fontFamily: font.regular, color: c.muted, marginBottom: 8 }}>{lv.into} / {lv.need} XP to level {lv.level + 1}</Text>
        <Bar value={lv.into / lv.need} gold height={8} />
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
        <Stat v={liveStreak(p)} l="Day streak" />
        <Stat v={p.bestStreak} l="Best streak" />
        <Stat v={p.xp} l="Total XP" />
        <Stat v={p.answered ? `${Math.round((p.correct / p.answered) * 100)}%` : '–'} l="Accuracy" />
        <Stat v={`${allLessons.filter((l) => lessonDone(p, l.id)).length}/${allLessons.length}`} l="Lessons" />
        <Stat v={`${units.filter((u) => unitTestPassed(p, u.unit.id)).length}/${units.length}`} l="Units passed" />
        <Stat v={learned} l="Questions seen" />
        <Stat v={solid} l="Long-term memory" />
      </View>

      <Eyebrow>Last 7 days</Eyebrow>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 120 }}>
          {days.map((d) => (
            <View key={d.d} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: 4 }}>
              <Text style={{ fontFamily: font.medium, fontSize: 11, color: c.muted }}>{d.xp || ''}</Text>
              <View style={{ width: '100%', height: `${Math.max(2, (d.xp / maxXp) * 80)}%`, backgroundColor: d.xp >= p.dailyGoal ? c.gold : c.line, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
              <Text style={{ fontFamily: font.semibold, fontSize: 12, color: c.muted }}>{dayName(d.d)}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Eyebrow>Mastery by unit</Eyebrow>
      <Card>
        {units.map(({ unit, lessons }) => {
          const m = mastery(p, lessons.flatMap(lessonKeys));
          return (
            <View key={unit.id} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ fontFamily: font.semibold, fontSize: 15, color: c.ink, flex: 1 }} numberOfLines={1}>{unit.number}. {unit.title}</Text>
                <Text style={{ fontFamily: font.medium, fontSize: 14, color: c.muted }}>{Math.round(m * 100)}%</Text>
              </View>
              <Bar value={m} gold height={6} />
            </View>
          );
        })}
        <Text style={{ fontFamily: font.regular, fontSize: 13, color: c.muted }}>Mastery grows as you answer questions correctly again days later. That's what makes it stick.</Text>
      </Card>
    </Screen>
  );
}
