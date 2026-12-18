/**
 * The opening screen: the Hand mark in the family's corner brackets, the wordmark,
 * then two big tiles, Play and Learn. Each tile carries on where you left off.
 */
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Wordmark } from '../ui/Wordmark';
import { HandMark } from '../ui/HandMark';
import { Avatar } from '../ui/Avatar';
import { Brackets } from '../ui/Brackets';
import { BridgeMap } from '../ui/BridgeMap';
import { useLayout } from '../ui/layout';
import { CardFan, GLOW_GREEN, Pill, Tile } from '../ui/Tiles';
import { font, size, TILE, TILE_INK, useTheme } from '../ui/theme';
import { IconPerson } from '../ui/icons';
import { useProgress } from '../progress';
import { lessonDone, nextUp, pathUnits } from '../content/curriculum';
import type { SavedHand } from '../savedHand';
import type { NavIntent } from '../nav';
import { t } from '../i18n';

export function Home({ go, saved, onResume }: { go: (a: NavIntent) => void; saved?: SavedHand | null; onResume?: () => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const units = pathUnits(p.path);
  const up = nextUp(p);
  const curIdx = up.type === 'done' ? null : units.findIndex((u) => u.unit.id === up.unit.id);
  const cur = curIdx === null ? null : units[curIdx];
  const part = cur ? cur.lessons.filter((l) => lessonDone(p, l.id)).length / (cur.lessons.length + 1) : 0;
  // nothing finished and no lesson begun: Start; otherwise Continue
  const fresh = !Object.keys(p.lessons).length && !p.lessonSpot;
  const meta = saved ? [t('bid.explainBoard', { n: saved.fresh.board }), saved.level ? t(`level.${saved.level}`) : null].filter(Boolean).join(' · ') : undefined;
  const pair = useLayout().width >= 600;
  const learnNext = () => {
    if (up.type === 'lesson') go({ type: 'lesson', id: up.lesson.id });
    else if (up.type === 'test') go({ type: 'test', unitId: up.unit.id });
  };

  return (
    <Screen tabs={false}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ position: 'absolute', right: 0, top: 0 }}>
          <Pressable onPress={() => go({ type: 'me' })} accessibilityRole="button" accessibilityLabel={t('home.you')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
            {p.avatar ? <Avatar seed={p.avatar} size={36} /> : <IconPerson color={c.ink} />}
          </Pressable>
        </View>
        <Brackets color={c.primary} arm={16} weight={2.5} pad={9}>
          <HandMark size={44} tile={TILE} ink={TILE_INK} />
        </Brackets>
        <View style={{ marginTop: 8 }}>
          <Wordmark size={24} />
        </View>
        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 2 }}>{t('home.tagline')}</Text>
      </View>

      {/* side by side when there's room, so both show at once at the same height */}
      <View style={{ gap: 12, marginTop: 16, flexDirection: pair ? 'row' : 'column' }}>
        <View style={{ flex: pair ? 1 : undefined }}>
        <Tile
          title={t('home.play')}
          sub={meta}
          glow={GLOW_GREEN}
          height={pair ? undefined : 210}
          onPress={() => go({ type: 'playMenu' })}
          art={<View style={{ marginTop: 20 }}><CardFan w={160} /></View>}
          action={saved && onResume ? <Pill title={t('common.continue')} kind="light" onPress={onResume} /> : <Pill title={t('common.start')} kind="light" onPress={() => go({ type: 'playMenu' })} />}
        />
        </View>
        <View style={{ flex: pair ? 1 : undefined }}>
          <Tile
            title={t('home.learn')}
            sub={cur ? cur.unit.title : t('learn.allDone')}
            chip={cur && curIdx !== null ? t('learn.moduleOf', { n: curIdx + 1, total: units.length }) : undefined}
            onPress={() => go({ type: 'learn' })}
            action={cur ? <Pill title={fresh ? t('common.start') : t('common.continue')} onPress={learnNext} /> : undefined}
          >
            <View style={{ marginTop: 14, marginHorizontal: -4, width: '100%', maxWidth: 380 }}>
              <BridgeMap total={units.length} done={curIdx ?? units.length} part={part} current={curIdx} />
            </View>
          </Tile>
        </View>
      </View>
    </Screen>
  );
}
