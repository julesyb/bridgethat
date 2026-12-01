import { Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Card, Eyebrow, Progress as Bar, Title } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { dayOffset, levelInfo, liveStreak, useProgress } from '../progress';
import { lessonKeys, pathUnits, lessonDone, unitTestPassed } from '../content/curriculum';
import { mastery } from '../srs';
import { Tile } from '../ui/Tile';
import { IconBrowse, IconSettings } from '../ui/icons';

function Stat({ v, l }: { v: string | number; l: string }) {
  const c = useTheme();
  return (
    <View style={[{ flex: 1, backgroundColor: c.surface, borderRadius: 14, padding: 14, minWidth: '45%' }, { borderWidth: 1, borderColor: c.line }]}>
      <Text style={{ fontFamily: font.display, fontSize: size.title + 3, color: c.ink }}>{v}</Text>
      <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>{l}</Text>
    </View>
  );
}

export function Stats({ openGlossary, openSettings }: { openGlossary?: () => void; openSettings?: () => void }) {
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
      <Title plain="Me" />
      <View style={{ marginTop: 14 }}>
        {openSettings ? <Tile icon={<IconSettings color={c.primary} />} title="Settings" sub="Text size, sound, path, daily goal" onPress={openSettings} /> : null}
        {openGlossary ? <Tile icon={<IconBrowse color={c.primary} />} title="Glossary and all lessons" sub="Every bridge term, in plain English" onPress={openGlossary} /> : null}
      </View>
      <Card style={{ marginTop: 14 }}>
        <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>Level {lv.level}</Text>
        <Text style={{ fontFamily: font.regular, color: c.inkSoft, marginBottom: 8 }}>{lv.into} / {lv.need} XP to level {lv.level + 1}</Text>
        <Bar value={lv.into / lv.need} height={8} />
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
        <Stat v={liveStreak(p)} l="Day streak" />
        <Stat v={p.bestStreak} l="Best streak" />
        <Stat v={p.xp} l="Total XP" />
        <Stat v={p.answered ? `${Math.round((p.correct / p.answered) * 100)}%` : '–'} l="Accuracy" />
        <Stat v={`${allLessons.filter((l) => lessonDone(p, l.id)).length}/${allLessons.length}`} l="Lessons" />
        <Stat v={`${units.filter((u) => unitTestPassed(p, u.unit.id)).length}/${units.length}`} l="Modules passed" />
        <Stat v={learned} l="Questions seen" />
        <Stat v={solid} l="Long-term memory" />
      </View>

      <Eyebrow>Last 7 days</Eyebrow>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 120 }}>
          {days.map((d) => (
            <View key={d.d} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: 4 }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{d.xp || ''}</Text>
              <View style={{ width: '100%', height: `${Math.max(2, (d.xp / maxXp) * 80)}%`, backgroundColor: d.xp >= p.dailyGoal ? c.primary : c.line, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
              <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>{dayName(d.d)}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Eyebrow>Mastery by module</Eyebrow>
      <Card>
        {units.map(({ unit, lessons }) => {
          const m = mastery(p, lessons.flatMap(lessonKeys));
          return (
            <View key={unit.id} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink, flex: 1 }} numberOfLines={1}>{unit.number}. {unit.title}</Text>
                <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{Math.round(m * 100)}%</Text>
              </View>
              <Bar value={m} gold height={6} />
            </View>
          );
        })}
        <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>Mastery grows as you answer questions correctly again days later. That's what makes it stick.</Text>
      </Card>
    </Screen>
  );
}
