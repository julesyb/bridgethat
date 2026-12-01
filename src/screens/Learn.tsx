import { Pressable, Text, View, Alert, Platform } from 'react-native';
import { Screen } from '../ui/Screen';
import { Rich, Row, Seg, Title, shadow } from '../ui/kit';
import { font, useTheme } from '../ui/theme';
import { IconCheck, IconLock, IconStar } from '../ui/icons';
import { useProgress, type PathMode } from '../progress';
import { lessonDone, lessonUnlocked, lessonKeys, pathUnits, unitTestPassed, unitTestUnlocked, unitUnlocked } from '../content/curriculum';
import { mastery } from '../srs';
import type { HomeAction } from './Home';

function notify(msg: string) {
  if (Platform.OS === 'web') window.alert(msg);
  else Alert.alert('Locked', msg);
}

export function Learn({ go }: { go: (a: HomeAction) => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  const units = pathUnits(p.path);
  let currentMarked = false;

  return (
    <Screen>
      <Title plain="Your" gold="path" size={30} />
      <Text style={{ fontFamily: font.regular, color: c.muted, fontSize: 16, marginTop: 4, marginBottom: 12 }}>
        Learn a skill, test it, keep going. Each unit ends with a Final Test that brings back earlier skills too.
      </Text>
      <Seg
        options={[{ label: 'QUICK START', value: 'quick' as PathMode }, { label: 'DEEP DIVE', value: 'deep' as PathMode }]}
        value={p.path}
        onChange={(v) => update((x) => ({ ...x, path: v }))}
      />
      <Text style={{ fontFamily: font.regular, color: c.muted, fontSize: 14, marginTop: 8 }}>
        {p.path === 'quick' ? 'The essentials to sit down and play a friendly game.' : 'Every lesson, from first trick to squeezes. The road to being genuinely strong.'}
      </Text>

      {units.map(({ unit, lessons }) => {
        const done = lessons.filter((l) => lessonDone(p, l.id)).length;
        const open = unitUnlocked(p, unit.id);
        const m = mastery(p, lessons.flatMap(lessonKeys));
        return (
          <View key={unit.id} style={{ opacity: open ? 1 : 0.7 }}>
            <View style={{ backgroundColor: unit.color, borderRadius: 16, padding: 16, marginTop: 22, marginBottom: 12 }}>
              <Text style={{ fontFamily: font.bold, fontSize: 12, letterSpacing: 1.6, color: '#fff', opacity: 0.85, textTransform: 'uppercase' }}>Unit {unit.number}</Text>
              <Text style={{ fontFamily: font.serif, fontSize: 21, color: '#fff', marginVertical: 2 }}>{unit.title}</Text>
              <Rich text={unit.subtitle} style={{ fontSize: 15, color: '#fff', opacity: 0.92 }} />
              <View style={{ height: 4, backgroundColor: 'rgba(255,255,255,.25)', borderRadius: 2, marginTop: 10 }}>
                <View style={{ height: 4, width: `${(done / lessons.length) * 100}%`, backgroundColor: '#fff', borderRadius: 2 }} />
              </View>
              <Text style={{ fontFamily: font.medium, fontSize: 13, color: '#fff', opacity: 0.85, marginTop: 6 }}>
                {done}/{lessons.length} lessons{m > 0 ? ` · ${Math.round(m * 100)}% mastered` : ''}
                {unitTestPassed(p, unit.id) ? ' · Final Test passed' : ''}
              </Text>
              {!open ? (
                <Pressable onPress={() => go({ type: 'testOut', unitId: unit.id })} style={{ alignSelf: 'flex-start', marginTop: 10, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14 }}>
                  <Text style={{ fontFamily: font.bold, fontSize: 13, letterSpacing: 1, color: '#1C1B22' }}>ALREADY KNOW THIS? TEST OUT</Text>
                </Pressable>
              ) : null}
            </View>
            {lessons.map((l, idx) => {
              const isDone = lessonDone(p, l.id);
              const unlocked = lessonUnlocked(p, l.id);
              const current = !isDone && unlocked && !currentMarked;
              if (current) currentMarked = true;
              return (
                <Pressable
                  key={l.id}
                  onPress={() => (unlocked ? go({ type: 'lesson', id: l.id }) : notify(open ? 'Finish the lesson before this one first.' : 'Pass the previous unit’s Final Test to open this unit.'))}
                  style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.surface, borderRadius: 14, padding: 12, marginBottom: 10, opacity: unlocked ? 1 : 0.55, borderWidth: 2, borderColor: current ? c.gold : 'transparent' }, shadow(c.dark)]}
                >
                  <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: unlocked ? (isDone ? unit.color : c.gold) : c.line }}>
                    {isDone ? <IconCheck color="#fff" /> : unlocked ? <Text style={{ fontFamily: font.bold, fontSize: 19, color: '#1C1B22' }}>{idx + 1}</Text> : <IconLock color={c.muted} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Rich text={l.title} style={{ fontFamily: font.bold, fontSize: 17, lineHeight: 21 }} />
                    <Rich text={l.summary} style={{ fontSize: 14, lineHeight: 19, color: c.muted, marginTop: 2 }} />
                  </View>
                </Pressable>
              );
            })}
            {(() => {
              const tOpen = unitTestUnlocked(p, unit.id);
              const passed = unitTestPassed(p, unit.id);
              const best = p.unitTests[unit.id]?.best;
              const current = tOpen && !passed && !currentMarked;
              if (current) currentMarked = true;
              return (
                <Pressable
                  onPress={() => (tOpen ? go({ type: 'test', unitId: unit.id }) : notify('Finish every lesson in this unit to unlock its Final Test.'))}
                  style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.ink, borderRadius: 14, padding: 14, opacity: tOpen ? 1 : 0.5, borderWidth: 2, borderColor: current ? c.gold : 'transparent' }, shadow(c.dark)]}
                >
                  <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: passed ? c.gold : 'rgba(255,255,255,0.12)' }}>
                    <IconStar color={passed ? '#1C1B22' : c.gold} size={22} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: font.serif, fontSize: 17, color: c.bg }}>Unit {unit.number} Final Test</Text>
                    <Text style={{ fontFamily: font.regular, fontSize: 14, color: c.bg, opacity: 0.75 }}>
                      {passed ? `Passed · best ${Math.round((best ?? 0) * 100)}%` : best !== undefined ? `Best ${Math.round(best * 100)}% · need 80%` : 'Mixed review, 80% to pass'}
                    </Text>
                  </View>
                </Pressable>
              );
            })()}
          </View>
        );
      })}
      <Row style={{ marginTop: 24, justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.regular, color: c.muted, fontSize: 14, textAlign: 'center' }}>Already play? Settings has "Unlock everything".</Text>
      </Row>
    </Screen>
  );
}
