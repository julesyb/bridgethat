import { useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { PracticeBody } from './Practice';
import { PracticeHands } from './PracticeHands';
import { Screen } from '../ui/Screen';
import { Card, Progress as Bar, Rich, Seg } from '../ui/kit';
import { font, radius, size, useTheme } from '../ui/theme';
import { IconCheck, IconLock, IconStar } from '../ui/icons';
import { useProgress, PATH_OPTIONS } from '../progress';
import { PASS_MARK, pct, nextUp, lessonDone, lessonUnlocked, lessonKeys, pathUnits, unitTestPassed, unitTestUnlocked, unitUnlocked } from '../content/curriculum';
import { mastery } from '../srs';
import type { NavIntent } from '../nav';

function notify(msg: string) {
  if (Platform.OS === 'web') window.alert(msg);
  else Alert.alert('Not yet', msg);
}

export function Learn({ go, onBack }: { go: (a: NavIntent) => void; onBack: () => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  const [section, setSection] = useState<'modules' | 'skills' | 'hands'>('modules');
  const units = pathUnits(p.path);
  // the one row to highlight: the next lesson, or a module test that's ready
  const up = nextUp(p);
  const currentId = up.type === 'lesson' ? up.lesson.id : up.type === 'test' ? `test:${up.unit.id}` : null;

  return (
    <Screen title="Learn" onBack={onBack}>
      <Seg options={[{ label: 'Modules', value: 'modules' as const }, { label: 'Skills', value: 'skills' as const }, { label: 'Practice hands', value: 'hands' as const }]} value={section} onChange={setSection} />
      {section !== 'modules' ? (
        <View style={{ marginTop: 14 }}>{section === 'skills' ? <PracticeBody go={go} /> : <PracticeHands go={go} />}</View>
      ) : (
      <>
      <Text style={{ fontFamily: font.regular, color: c.inkSoft, fontSize: size.body, marginTop: 14, marginBottom: 14, lineHeight: size.body * 1.4 }}>
        Each module is taught at the table, then checked with a short test that brings back what you learned before.
      </Text>
      <Seg options={PATH_OPTIONS} value={p.path} onChange={(v) => update((x) => ({ ...x, path: v }))} />

      {units.map(({ unit, lessons }) => {
        const done = lessons.filter((l) => lessonDone(p, l.id)).length;
        const open = unitUnlocked(p, unit.id);
        const m = mastery(p, lessons.flatMap(lessonKeys));
        const passed = unitTestPassed(p, unit.id);
        return (
          <View key={unit.id} style={{ marginTop: 26 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.small, color: open ? c.primary : c.inkSoft }}>Module {unit.number}</Text>
              <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>
                {done} of {lessons.length}
                {m > 0 ? ` \u00b7 ${pct(m)} remembered` : ''}
              </Text>
            </View>
            <Text style={{ fontFamily: font.display, fontSize: size.title, color: open ? c.ink : c.inkSoft }}>{unit.title}</Text>
            <Rich text={unit.subtitle} style={{ fontSize: size.small, color: c.inkSoft, marginTop: 2 }} />
            <View style={{ marginTop: 10, marginBottom: 12 }}>
              <Bar value={done / lessons.length} />
            </View>
            {!open ? (
              <Pressable onPress={() => go({ type: 'testOut', unitId: unit.id })} style={{ alignSelf: 'flex-start', marginBottom: 12, backgroundColor: c.accentSoft, borderRadius: radius.chip, paddingVertical: 10, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.accent }}>Already know this? Test out</Text>
              </Pressable>
            ) : null}
            <Card pad={4}>
              {lessons.map((l, idx) => {
                const isDone = lessonDone(p, l.id);
                const unlocked = lessonUnlocked(p, l.id);
                const current = l.id === currentId;
                return (
                  <Pressable
                    key={l.id}
                    onPress={() => (unlocked ? go({ type: 'lesson', id: l.id }) : notify(open ? 'Finish the lesson before this one first.' : 'Pass the previous module\u2019s test, or test out of this one.'))}
                    accessibilityLabel={l.title}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, minHeight: 68, borderTopWidth: idx ? 1 : 0, borderTopColor: c.line, backgroundColor: current ? c.primarySoft : pressed ? c.surfaceAlt : 'transparent', borderRadius: current ? 16 : 0, opacity: unlocked ? 1 : 0.5 })}
                  >
                    <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: isDone ? c.primary : current ? c.surface : c.surfaceAlt, borderWidth: current ? 2 : 0, borderColor: c.primary }}>
                      {isDone ? <IconCheck color={c.onPrimary} size={18} /> : unlocked ? <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.primary }}>{idx + 1}</Text> : <IconLock color={c.inkSoft} size={16} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Rich text={l.title} style={{ fontFamily: font.semibold, fontSize: size.body, lineHeight: size.body * 1.25 }} />
                      {current ? <Rich text={l.summary} style={{ fontSize: size.small, color: c.inkSoft, lineHeight: size.small * 1.35, marginTop: 2 }} /> : null}
                    </View>
                  </Pressable>
                );
              })}
              {(() => {
                const tOpen = unitTestUnlocked(p, unit.id);
                const best = p.unitTests[unit.id]?.best;
                const current = currentId === `test:${unit.id}`;
                return (
                  <Pressable
                    onPress={() => (tOpen ? go({ type: 'test', unitId: unit.id }) : notify('Finish every lesson in this module to open its test.'))}
                    accessibilityLabel={`Module ${unit.number} test`}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, minHeight: 68, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: current ? c.accentSoft : 'transparent', borderRadius: current ? 16 : 0, opacity: tOpen ? 1 : 0.5 }}
                  >
                    <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: passed ? c.accent : c.accentSoft }}>
                      <IconStar color={passed ? c.onPrimary : c.accent} size={18} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>Module test</Text>
                      <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>
                        {passed ? `Passed \u00b7 best ${pct(best ?? 0)}` : best !== undefined ? `Best ${pct(best)}, need ${pct(PASS_MARK)}` : `Off the table. ${pct(PASS_MARK)} to pass.`}
                      </Text>
                    </View>
                  </Pressable>
                );
              })()}
            </Card>
          </View>
        );
      })}
      </>
      )}
    </Screen>
  );
}
