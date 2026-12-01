/** Your progress, in a bridge player's terms. No points or streak pressure: lessons, hands, and what you remember. */
import { Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Card, Eyebrow, Progress as Bar } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { Tile } from '../ui/Tile';
import { IconBrowse, IconSettings } from '../ui/icons';
import { dayOffset, useProgress } from '../progress';
import { lessonKeys, pathUnits, lessonDone, unitTestPassed, pct } from '../content/curriculum';
import { mastery } from '../srs';

function Stat({ v, l }: { v: string | number; l: string }) {
  const c = useTheme();
  return (
    <View style={{ flex: 1, minWidth: '45%', backgroundColor: c.surface, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: c.line }}>
      <Text style={{ fontFamily: font.display, fontSize: size.title + 3, color: c.ink }}>{v}</Text>
      <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>{l}</Text>
    </View>
  );
}

export function Stats({ openGlossary, openSettings, onBack }: { openGlossary: () => void; openSettings: () => void; onBack: () => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const units = pathUnits('deep');
  const allLessons = units.flatMap((u) => u.lessons);
  const week = [-6, -5, -4, -3, -2, -1, 0].map((n) => ({ d: dayOffset(n), on: (p.xpByDay[dayOffset(n)] ?? 0) > 0 }));
  const dayName = (d: string) => ['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(d + 'T12:00:00').getDay()];
  const remembered = Object.values(p.items).filter((r) => r.box >= 3).length;

  return (
    <Screen title="Your progress" onBack={onBack}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat v={`${allLessons.filter((l) => lessonDone(p, l.id)).length} of ${allLessons.length}`} l="Lessons done" />
        <Stat v={`${units.filter((u) => unitTestPassed(p, u.unit.id)).length} of ${units.length}`} l="Modules passed" />
        <Stat v={`${p.record.won}`} l="Hands won" />
        <Stat v={`${p.record.lost}`} l="Hands lost" />
        {p.record.tied ? <Stat v={`${p.record.tied}`} l="Tied with a friend" /> : null}
        <Stat v={p.hands.played ? `${p.hands.made} of ${p.hands.played}` : '0'} l="Contracts made" />
        <Stat v={p.answered ? pct(p.correct / p.answered) : '–'} l="Answers right" />
        <Stat v={remembered} l="Ideas you know for good" />
        <Stat v={week.filter((d) => d.on).length} l="Days practiced this week" />
      </View>

      <Eyebrow>This week</Eyebrow>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {week.map((d) => (
            <View key={d.d} style={{ alignItems: 'center', gap: 6 }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: d.on ? c.primary : c.surfaceAlt }} />
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{dayName(d.d)}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Eyebrow>By module</Eyebrow>
      <Card>
        {units.map(({ unit, lessons }) => {
          const m = mastery(p, lessons.flatMap(lessonKeys));
          return (
            <View key={unit.id} style={{ marginBottom: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink, flex: 1 }} numberOfLines={1}>
                  {unit.number}. {unit.title}
                </Text>
                <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>{pct(m)}</Text>
              </View>
              <Bar value={m} height={6} />
            </View>
          );
        })}
        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>An idea counts as known once you've answered it right again days later.</Text>
      </Card>

      <View style={{ marginTop: 22 }}>
        <Tile icon={<IconSettings color={c.primary} />} title="Settings" sub="Text size, sound, coach tips, path" onPress={openSettings} />
        <Tile icon={<IconBrowse color={c.primary} />} title="Glossary and all lessons" sub="Every bridge term, in plain English" onPress={openGlossary} />
      </View>
    </Screen>
  );
}
