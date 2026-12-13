import { useState, type ReactNode } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { PracticeHands } from './PracticeHands';
import { Screen } from '../ui/Screen';
import { Btn, Card, Progress as Bar, Rich, Seg } from '../ui/kit';
import { BridgeMap } from '../ui/BridgeMap';
import { PracticeBody } from './Practice';
import { font, radius, size, useTheme } from '../ui/theme';
import { IconCheck, IconChevron, IconLock, IconStar } from '../ui/icons';
import { useProgress, today } from '../progress';
import { SUIT_SYMBOL, isRed } from '../engine/cards';
import { seatName, strainText, t } from '../i18n';
import { replayHand } from '../engine/review';

const replayTricks = (h: Parameters<typeof replayHand>[0]) => replayHand(h).final.declarerTricks;
import { PASS_MARK, pct, nextUp, lessonDone, lessonUnlocked, lessonKeys, pathUnits, unitTestPassed, unitTestUnlocked, unitUnlocked } from '../content/curriculum';
import { mastery } from '../srs';
import type { NavIntent } from '../nav';

function notify(msg: string) {
  if (Platform.OS === 'web') window.alert(msg);
  else Alert.alert(t('learn.notYet'), msg);
}

/** A folded section: a tappable header, its content shown only when open. */
function Fold({ open, onToggle, eyebrow, badge, title, right, bar, children }: { open: boolean; onToggle: () => void; eyebrow?: string; badge?: ReactNode; title: string; right?: string; bar?: number; children: ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ marginTop: 10 }}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => ({ backgroundColor: pressed ? c.surfaceAlt : c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: open ? c.lineControl : c.line, paddingVertical: 14, paddingHorizontal: 16, minHeight: 64 })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {badge}
          <View style={{ flex: 1 }}>
            {eyebrow ? <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{eyebrow}</Text> : null}
            <Text style={{ fontFamily: font.display, fontSize: size.heading, color: c.ink }}>{title}</Text>
          </View>
          {right ? <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>{right}</Text> : null}
          <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
            <IconChevron color={c.inkSoft} />
          </View>
        </View>
        {bar !== undefined ? (
          <View style={{ marginTop: 10 }}>
            <Bar value={bar} />
          </View>
        ) : null}
      </Pressable>
      {open ? <View style={{ marginTop: 10 }}>{children}</View> : null}
    </View>
  );
}

export function Learn({ go, onBack }: { go: (a: NavIntent) => void; onBack: () => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const units = pathUnits(p.path);
  // the one row to highlight: the next lesson, or a module test that's ready
  const up = nextUp(p);
  const currentId = up.type === 'lesson' ? up.lesson.id : up.type === 'test' ? `test:${up.unit.id}` : null;
  // everything folded except the module you're working on
  const [openSet, setOpenSet] = useState<Set<string>>(() => new Set());
  const todays = (p.handLog ?? []).map((h, i) => ({ h, i })).filter(({ h }) => h.date === today()).reverse();
  const [tab, setTab] = useState<'lessons' | 'practice'>('lessons');
  const toggle = (id: string) =>
    setOpenSet((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Screen title={t('home.learn')} backLabel={t('common.home')} onBack={onBack}>
      <View style={{ marginBottom: 12 }}>
        <Seg options={[{ label: t('learn.lessons'), value: 'lessons' as const }, { label: t('learn.practice'), value: 'practice' as const }]} value={tab} onChange={setTab} />
      </View>
      {tab === 'practice' ? (
        <>
          <PracticeBody go={go} />
          <Fold open={openSet.has('hands')} onToggle={() => toggle('hands')} title={t('learn.practiceHands')}>
            <PracticeHands go={go} />
          </Fold>
        </>
      ) : (
        <>
      {(() => {
        const curIdx = up.type === 'done' ? null : units.findIndex((u) => u.unit.id === up.unit.id);
        const doneUnits = curIdx === null ? units.length : curIdx;
        const cur = curIdx === null ? null : units[curIdx];
        const lessonsDone = cur ? cur.lessons.filter((l) => lessonDone(p, l.id)).length : 0;
        const part = cur ? lessonsDone / (cur.lessons.length + 1) : 0;
        return (
          <>
            <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center' }}>
              <BridgeMap total={units.length} done={doneUnits} part={part} current={curIdx} />
            </View>
            {cur && up.type !== 'done' ? (
              <Card style={{ marginTop: 8, marginBottom: 6 }}>
                <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{t('learn.moduleOf', { n: (curIdx ?? 0) + 1, total: units.length })}</Text>
                <Text style={{ fontFamily: font.display, fontSize: size.heading, color: c.ink, marginTop: 2 }}>{cur.unit.title}</Text>
                {up.type === 'lesson' ? (
                  <Rich text={`${t('learn.lessonOf', { n: cur.lessons.findIndex((l) => l.id === up.lesson.id) + 1, total: cur.lessons.length })} \u00b7 ${up.lesson.title}`} style={{ fontSize: size.small, color: c.inkSoft, marginTop: 4 }} />
                ) : (
                  <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4 }}>{t('learn.moduleTest')}</Text>
                )}
                <View style={{ marginTop: 12 }}>
                  <Bar value={part} />
                </View>
                <Btn title={t('common.continue')} onPress={() => (up.type === 'lesson' ? go({ type: 'lesson', id: up.lesson.id }) : go({ type: 'test', unitId: up.unit.id }))} style={{ marginTop: 14 }} />
              </Card>
            ) : (
              <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkSoft, textAlign: 'center', marginTop: 8 }}>{t('learn.allDone')}</Text>
            )}
          </>
        );
      })()}
      {units.map(({ unit, lessons }, ui) => {
        const done = lessons.filter((l) => lessonDone(p, l.id)).length;
        const open = unitUnlocked(p, unit.id);
        const m = mastery(p, lessons.flatMap(lessonKeys));
        const passed = unitTestPassed(p, unit.id);
        const finished = done === lessons.length && passed;
        const here = up.type !== 'done' && up.unit.id === unit.id;
        const badge = (
          <View style={{ width: 28, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: finished ? c.primary : here ? c.primarySoft : c.surfaceAlt, borderWidth: here ? 1 : 0, borderColor: c.primary }}>
            {finished ? <IconCheck color={c.onPrimary} size={14} /> : <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, color: here ? c.primary : c.inkSoft }}>{ui + 1}</Text>}
          </View>
        );
        return (
          <Fold key={unit.id} open={openSet.has(unit.id)} onToggle={() => toggle(unit.id)} badge={badge} title={unit.title} right={finished ? undefined : `${t('learn.doneOf', { done, n: lessons.length })}${m > 0 ? ` \u00b7 ${t('learn.remembered', { pct: pct(m) })}` : ''}`}>
            <Rich text={unit.subtitle} style={{ fontSize: size.small, color: c.inkSoft, marginBottom: 10 }} />
            {!open ? (
              <Pressable onPress={() => go({ type: 'testOut', unitId: unit.id })} style={{ alignSelf: 'flex-start', marginBottom: 12, backgroundColor: c.accentSoft, borderRadius: radius.chip, paddingVertical: 10, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.accent }}>{t('learn.testOut')}</Text>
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
                    onPress={() => (unlocked ? go({ type: 'lesson', id: l.id }) : notify(t(open ? 'learn.finishPrevious' : 'learn.passPrevious')))}
                    accessibilityLabel={l.title}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, minHeight: 68, borderTopWidth: idx ? 1 : 0, borderTopColor: c.line, backgroundColor: current || pressed ? c.surfaceAlt : 'transparent', borderRadius: 0, opacity: unlocked ? 1 : 0.5 })}
                  >
                    <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: isDone ? c.primary : current ? c.surface : c.surfaceAlt, borderWidth: current ? 2 : 0, borderColor: c.primary }}>
                      {isDone ? <IconCheck color={c.onPrimary} size={18} /> : unlocked ? <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: current ? c.primary : c.inkSoft }}>{idx + 1}</Text> : <IconLock color={c.inkSoft} size={16} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Rich text={l.title} style={{ fontFamily: font.semibold, fontSize: size.body, lineHeight: size.body * 1.25 }} />
                      {l.core ? <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, marginTop: 2 }}>{t('learn.essential')}</Text> : null}
                      {current ? <Rich text={l.skill ? t('learn.skill', { skill: l.skill }) : l.summary} style={{ fontSize: size.small, color: c.inkSoft, lineHeight: size.small * 1.35, marginTop: 2 }} /> : null}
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
                    onPress={() => (tOpen ? go({ type: 'test', unitId: unit.id }) : notify(t('learn.finishModule')))}
                    accessibilityLabel={t('learn.moduleTestN', { n: unit.number })}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, minHeight: 68, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: current ? c.accentSoft : 'transparent', borderRadius: current ? 16 : 0, opacity: tOpen ? 1 : 0.5 }}
                  >
                    <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: passed ? c.accent : c.accentSoft }}>
                      <IconStar color={passed ? c.onPrimary : c.accent} size={18} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{t('learn.moduleTest')}</Text>
                      <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>
                        {passed ? t('learn.testPassed', { pct: pct(best ?? 0) }) : best !== undefined ? t('learn.testBest', { pct: pct(best), need: pct(PASS_MARK) }) : t('learn.testNew', { need: pct(PASS_MARK) })}
                      </Text>
                    </View>
                  </Pressable>
                );
              })()}
            </Card>
          </Fold>
        );
      })}
      <Fold open={openSet.has('today')} onToggle={() => toggle('today')} title={t('learn.today')} right={todays.length ? t('learn.played', { n: todays.length }) : undefined}>
        {todays.length ? (
          <Card pad={4}>
            {todays.map(({ h, i }, k) => {
              const d = h.setup.declarer ?? 'S';
              const need = h.setup.level + 6;
              const got = h.cards.length ? replayTricks(h) : 0;
              const res = got >= need ? (got === need ? t('play.made') : t('learn.madePlus', { n: got - need })) : t('play.down', { n: need - got });
              return (
                <Pressable key={i} onPress={() => go({ type: 'handReview', index: i })} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 64, borderTopWidth: k ? 1 : 0, borderTopColor: c.line, backgroundColor: pressed ? c.surfaceAlt : 'transparent' })}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>
                      {h.setup.board ? t('bid.explainBoard', { n: h.setup.board }) : t('learn.hand')}: {h.setup.level}
                      <Text style={{ color: h.setup.strain !== 'NT' && isRed(h.setup.strain) ? c.heart : c.ink }}>{h.setup.strain === 'NT' ? strainText(h.setup.strain) : SUIT_SYMBOL[h.setup.strain]}</Text>
                      {h.setup.doubled === 2 ? 'XX' : h.setup.doubled === 1 ? 'X' : ''} {t('bid.by', { seat: seatName(d) })}
                    </Text>
                    <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>
                      {res} {'\u00b7'} {t('review.nsScore', { score: h.score > 0 ? `+${h.score}` : h.score })}
                    </Text>
                  </View>
                  <IconChevron color={c.inkSoft} />
                </Pressable>
              );
            })}
          </Card>
        ) : (
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft }}>{t('learn.todayEmpty')}</Text>
        )}
      </Fold>
        </>
      )}
    </Screen>
  );
}
