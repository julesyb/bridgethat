import { useState, type ReactNode } from 'react';
import { SUIT_TEXT } from '../ui/glyph';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { PracticeHands } from './PracticeHands';
import { Screen } from '../ui/Screen';
import { Card, Progress as Bar, Rich, Seg } from '../ui/kit';
import { BridgeMap } from '../ui/BridgeMap';
import { Pill, Tile } from '../ui/Tiles';
import { PracticeBody } from './Practice';
import { font, size, useTheme } from '../ui/theme';
import { IconCheck, IconChevron, IconLock, IconStar } from '../ui/icons';
import { useProgress, today } from '../progress';
import { isRed } from '../engine/cards';
import { seatName, strainText, t } from '../i18n';
import { replayHand } from '../engine/review';

const replayTricks = (h: Parameters<typeof replayHand>[0]) => replayHand(h).final.declarerTricks;
import { PASS_MARK, pct, nextUp, lessonDone, lessonUnlocked, pathUnits, unitTestPassed, unitTestUnlocked, unitUnlocked } from '../content/curriculum';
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
        style={({ pressed }) => ({ backgroundColor: pressed ? c.surfaceAlt : c.surface, borderRadius: 20, borderWidth: 1, borderColor: c.line, paddingVertical: 14, paddingHorizontal: 16, minHeight: 64 })}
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
        const cur = curIdx === null ? null : units[curIdx];
        const lessonsDone = cur ? cur.lessons.filter((l) => lessonDone(p, l.id)).length : 0;
        const part = cur ? lessonsDone / (cur.lessons.length + 1) : 0;
        const next = () => (up.type === 'lesson' ? go({ type: 'lesson', id: up.lesson.id }) : up.type === 'test' ? go({ type: 'test', unitId: up.unit.id }) : undefined);
        // a plank on the bridge goes straight to its module: the next lesson there (or its test once the lessons
        // are done); a module not yet open offers the test that skips ahead to it
        const pick = (i: number) => {
          const { unit, lessons } = units[i];
          if (!unitUnlocked(p, unit.id)) return go({ type: 'testOut', unitId: unit.id });
          const nextLesson = lessons.find((l) => !lessonDone(p, l.id));
          if (nextLesson) return go({ type: 'lesson', id: nextLesson.id });
          // a finished module opens at its first lesson, to go over it again
          if (unitTestPassed(p, unit.id)) return go({ type: 'lesson', id: lessons[0].id });
          return go({ type: 'test', unitId: unit.id });
        };
        const line = up.type === 'lesson' && cur ? `${t('learn.lessonOf', { n: cur.lessons.findIndex((l) => l.id === up.lesson.id) + 1, total: cur.lessons.length })} · ${up.lesson.title}` : up.type === 'test' ? t('learn.moduleTest') : t('learn.allDone');
        return (
          <Tile
            title={cur ? cur.unit.title : t('home.learn')}
            sub={line.replace(/\*\*/g, '')}
            chip={cur && curIdx !== null ? t('learn.moduleOf', { n: curIdx + 1, total: units.length }) : undefined}
            onPress={() => next()}
            action={cur ? <Pill title={Object.keys(p.lessons).length || p.lessonSpot ? t('common.continue') : t('common.start')} onPress={next} /> : undefined}
          >
            <View style={{ marginTop: 14, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
              <BridgeMap total={units.length} done={curIdx ?? units.length} part={part} current={curIdx} onPick={pick} labels={units.map((u, i) => `${i + 1}. ${u.unit.title}`)} />
            </View>
          </Tile>
        );
      })()}

      <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, marginTop: 26, marginBottom: 10 }}>{t('learn.modules')}</Text>
      <View style={{ borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, overflow: 'hidden' }}>
      {units.map(({ unit, lessons }, ui) => {
        const done = lessons.filter((l) => lessonDone(p, l.id)).length;
        const open = unitUnlocked(p, unit.id);
        const passed = unitTestPassed(p, unit.id);
        const finished = done === lessons.length && passed;
        const here = up.type !== 'done' && up.unit.id === unit.id;
        const expanded = openSet.has(unit.id);
        return (
          <View key={unit.id} style={{ borderTopWidth: ui ? 1 : 0, borderTopColor: c.line }}>
            <Pressable
              onPress={() => toggle(unit.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={unit.title}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16, minHeight: 64, backgroundColor: pressed || hovered ? c.surfaceAlt : 'transparent' })}
            >
              <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: finished ? c.primary : here ? c.primarySoft : c.surfaceAlt, borderWidth: here ? 1.5 : 0, borderColor: c.primary }}>
                {finished ? <IconCheck color={c.onPrimary} size={16} /> : <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: here ? c.primary : c.inkSoft }}>{ui + 1}</Text>}
              </View>
              <Text style={{ flex: 1, fontFamily: font.semibold, fontSize: size.body, color: open || finished ? c.ink : c.inkSoft }}>{unit.title}</Text>
              {!finished && done > 0 ? <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>{t('learn.doneOf', { done, n: lessons.length })}</Text> : null}
              <View style={{ transform: [{ rotate: expanded ? '90deg' : '0deg' }] }}>
                <IconChevron color={c.inkSoft} size={18} />
              </View>
            </Pressable>
            {expanded ? (
              <View style={{ paddingBottom: 8 }}>
                <Rich text={unit.subtitle} style={{ fontSize: size.small, color: c.inkSoft, paddingHorizontal: 16, paddingLeft: 62, marginBottom: 4 }} />
                {!open ? (
                  <Pressable onPress={() => go({ type: 'testOut', unitId: unit.id })} style={{ marginLeft: 62, marginVertical: 8, alignSelf: 'flex-start', backgroundColor: c.primarySoft, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 }}>
                    <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.primary }}>{t('learn.testOut')}</Text>
                  </Pressable>
                ) : null}
                {lessons.map((l, idx) => {
                  const isDone = lessonDone(p, l.id);
                  const unlocked = lessonUnlocked(p, l.id);
                  const current = l.id === currentId;
                  return (
                    <Pressable
                      key={l.id}
                      onPress={() => (unlocked ? go({ type: 'lesson', id: l.id }) : notify(t(open ? 'learn.finishPrevious' : 'learn.passPrevious')))}
                      accessibilityLabel={l.title}
                      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 10, paddingLeft: 20, paddingRight: 16, minHeight: 48, backgroundColor: pressed || hovered ? c.surfaceAlt : 'transparent', opacity: unlocked ? 1 : 0.5 })}
                    >
                      <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: isDone ? c.primary : 'transparent', borderWidth: isDone ? 0 : current ? 1.5 : 1, borderColor: current ? c.primary : c.lineControl }}>
                        {isDone ? <IconCheck color={c.onPrimary} size={12} /> : unlocked ? <Text style={{ fontFamily: font.semibold, fontSize: size.tiny - 2, color: current ? c.primary : c.inkSoft }}>{idx + 1}</Text> : <IconLock color={c.inkSoft} size={11} />}
                      </View>
                      <Rich text={l.title} style={{ flex: 1, fontFamily: current ? font.semibold : font.regular, fontSize: size.body, color: current ? c.ink : isDone ? c.inkSoft : c.ink }} />
                      {current ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.primary }} /> : null}
                    </Pressable>
                  );
                })}
                {(() => {
                  const tOpen = unitTestUnlocked(p, unit.id);
                  const best = p.unitTests[unit.id]?.best;
                  return (
                    <Pressable
                      onPress={() => (tOpen ? go({ type: 'test', unitId: unit.id }) : notify(t('learn.finishModule')))}
                      accessibilityLabel={t('learn.moduleTestN', { n: ui + 1 })}
                      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 10, paddingLeft: 20, paddingRight: 16, minHeight: 48, backgroundColor: pressed || hovered ? c.surfaceAlt : 'transparent', opacity: tOpen ? 1 : 0.5 })}
                    >
                      <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: passed ? c.accent : c.accentSoft }}>
                        <IconStar color={passed ? c.onPrimary : c.accent} size={12} />
                      </View>
                      <Text style={{ flex: 1, fontFamily: font.regular, fontSize: size.body, color: c.ink }}>{t('learn.moduleTest')}</Text>
                      <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>{passed ? pct(best ?? 0) : best !== undefined ? t('learn.testBest', { pct: pct(best), need: pct(PASS_MARK) }) : t('learn.testNew', { need: pct(PASS_MARK) })}</Text>
                    </Pressable>
                  );
                })()}
              </View>
            ) : null}
          </View>
        );
      })}
      </View>
      <View style={{ height: 14 }} />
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
                      <Text style={{ color: h.setup.strain !== 'NT' && isRed(h.setup.strain) ? c.heart : c.ink }}>{h.setup.strain === 'NT' ? strainText(h.setup.strain) : SUIT_TEXT[h.setup.strain]}</Text>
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
