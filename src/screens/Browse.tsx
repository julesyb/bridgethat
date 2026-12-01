import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Card, Rich, Seg, Title } from '../ui/kit';
import { font, useTheme } from '../ui/theme';
import { glossary } from '../content/glossary';
import { units } from '../content/index';
import { useProgress } from '../progress';
import { lessonUnlocked, lessonDone } from '../content/curriculum';
import { IconCheck, IconLock } from '../ui/icons';

export function Browse({ openLesson }: { openLesson: (id: string) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const [tab, setTab] = useState<'glossary' | 'lessons'>('glossary');
  const [q, setQ] = useState('');
  const terms = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? glossary.filter((g) => g.term.toLowerCase().includes(s) || g.definition.toLowerCase().includes(s)) : glossary;
  }, [q]);

  return (
    <Screen>
      <Title plain="Browse" size={30} />
      <View style={{ marginTop: 12, marginBottom: 12 }}>
        <Seg options={[{ label: 'GLOSSARY', value: 'glossary' as const }, { label: 'ALL LESSONS', value: 'lessons' as const }]} value={tab} onChange={setTab} />
      </View>
      {tab === 'glossary' ? (
        <>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search terms..."
            placeholderTextColor={c.muted}
            style={{ backgroundColor: c.surface, borderRadius: 12, borderWidth: 1, borderColor: c.line, padding: 12, fontSize: 17, fontFamily: font.regular, color: c.ink, marginBottom: 8 }}
          />
          <Text style={{ fontFamily: font.regular, color: c.muted, fontSize: 14, marginBottom: 6 }}>{terms.length} terms</Text>
          <Card>
            {terms.map((g, i) => (
              <View key={g.term} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                <Text style={{ fontFamily: font.bold, fontSize: 17, color: c.ink }}>{g.term}</Text>
                <Rich text={g.definition} style={{ fontSize: 16, color: c.muted, lineHeight: 22 }} />
              </View>
            ))}
          </Card>
        </>
      ) : (
        units.map((u) => (
          <View key={u.id} style={{ marginBottom: 14 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 13, letterSpacing: 1.6, color: c.muted, textTransform: 'uppercase', marginBottom: 6, marginTop: 8 }}>
              Unit {u.number} · {u.title}
            </Text>
            <Card pad={4}>
              {u.lessons.map((l, i) => {
                const open = lessonUnlocked(p, l.id);
                return (
                  <Pressable key={l.id} disabled={!open} onPress={() => openLesson(l.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, opacity: open ? 1 : 0.5 }}>
                    <View style={{ width: 22, alignItems: 'center' }}>{lessonDone(p, l.id) ? <IconCheck color={c.good} size={18} /> : open ? null : <IconLock color={c.muted} size={16} />}</View>
                    <View style={{ flex: 1 }}>
                      <Rich text={l.title} style={{ fontFamily: font.semibold, fontSize: 16 }} />
                    </View>
                    {l.core ? <Text style={{ fontFamily: font.bold, fontSize: 10, letterSpacing: 1, color: c.goldText }}>QUICK</Text> : null}
                  </Pressable>
                );
              })}
            </Card>
          </View>
        ))
      )}
    </Screen>
  );
}
