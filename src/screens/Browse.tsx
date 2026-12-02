import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Card, Rich, Seg } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { glossary } from '../content/glossary';
import { units } from '../content/index';
import { useProgress } from '../progress';
import { lessonUnlocked, lessonDone } from '../content/curriculum';
import { IconCheck, IconLock } from '../ui/icons';
import { t } from '../i18n';

export function Browse({ openLesson, onBack }: { openLesson: (id: string) => void; onBack: () => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const [tab, setTab] = useState<'glossary' | 'lessons'>('glossary');
  const [q, setQ] = useState('');
  const terms = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? glossary.filter((g) => g.term.toLowerCase().includes(s) || g.definition.toLowerCase().includes(s)) : glossary;
  }, [q]);

  return (
    <Screen title={t('browse.title')} onBack={onBack}>
      <View style={{ marginTop: 12, marginBottom: 12 }}>
        <Seg options={[{ label: t('browse.glossary'), value: 'glossary' as const }, { label: t('browse.allLessons'), value: 'lessons' as const }]} value={tab} onChange={setTab} />
      </View>
      {tab === 'glossary' ? (
        <>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t('browse.search')}
            placeholderTextColor={c.inkSoft}
            style={{ backgroundColor: c.surface, borderRadius: 12, borderWidth: 1, borderColor: c.line, padding: 12, fontSize: size.body, fontFamily: font.regular, color: c.ink, marginBottom: 8 }}
          />
          <Text style={{ fontFamily: font.regular, color: c.inkSoft, fontSize: size.tiny, marginBottom: 6 }}>{t(terms.length === 1 ? 'browse.termOne' : 'browse.terms', { n: terms.length })}</Text>
          <Card>
            {terms.map((g, i) => (
              <View key={g.term} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                <Text style={{ fontFamily: font.bold, fontSize: size.body, color: c.ink }}>{g.term}</Text>
                <Rich text={g.definition} style={{ fontSize: size.small, color: c.inkSoft, lineHeight: 22 }} />
              </View>
            ))}
          </Card>
        </>
      ) : (
        units.map((u) => (
          <View key={u.id} style={{ marginBottom: 14 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, color: c.inkSoft, marginBottom: 6, marginTop: 8 }}>
              {t('learn.module', { n: u.number })} · {u.title}
            </Text>
            <Card pad={4}>
              {u.lessons.map((l, i) => {
                const open = lessonUnlocked(p, l.id);
                return (
                  <Pressable key={l.id} disabled={!open} onPress={() => openLesson(l.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, opacity: open ? 1 : 0.5 }}>
                    <View style={{ width: 22, alignItems: 'center' }}>{lessonDone(p, l.id) ? <IconCheck color={c.good} size={18} /> : open ? null : <IconLock color={c.inkSoft} size={16} />}</View>
                    <View style={{ flex: 1 }}>
                      <Rich text={l.title} style={{ fontFamily: font.semibold, fontSize: size.small }} />
                    </View>
                    {l.core ? <Text style={{ fontFamily: font.bold, fontSize: 10, color: c.primary }}>{t('browse.quick')}</Text> : null}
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
