import { Text, View } from 'react-native';
import { Btn, Eyebrow } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { Tile } from '../ui/Tile';
import { IconRepeat } from '../ui/icons';
import { useProgress } from '../progress';
import type { DrillId } from '../content/types';
import { drillInfo } from '../engine/drills';
import { t, type Key } from '../i18n';
import { drillLesson, drillUnlocked } from '../content/curriculum';
import { dueCount } from '../session';
import type { NavIntent } from '../nav';
import { Screen } from '../ui/Screen';

/** Practice by skill: each group is one thing you get better at, each drill deals fresh hands. */
const GROUPS: { id: string; glyph: string; drills: DrillId[] }[] = [
  { id: 'hand', glyph: '#', drills: ['hcp', 'balanced'] },
  { id: 'counting', glyph: '13', drills: ['trumpsOut', 'suitLeft', 'shape', 'pointsLeft'] },
  { id: 'bidding', glyph: '1♣', drills: ['opening', 'respond1NT', 'respondMajor', 'overcall'] },
  { id: 'declarer', glyph: '♠', drills: ['winners'] },
  { id: 'defence', glyph: '♥', drills: ['leadcard'] },
  { id: 'scoring', glyph: '+', drills: ['tricksNeeded', 'score'] },
];

export function PracticeBody({ go }: { go: (a: NavIntent) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const due = dueCount(p);
  return (
    <View>
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4, lineHeight: size.body * 1.4 }}>{t('practice.intro')}</Text>
      <View style={{ marginTop: 14 }}>
        <Btn title={t('practice.mixed', { n: 10 })} onPress={() => go({ type: 'round', count: 10, diff: 'medium' })} />
      </View>

      <View style={{ marginTop: 12 }}>
        <Tile icon={<IconRepeat color={c.primary} />} title={t('session.review')} sub={due ? t('practice.due', { n: due }) : t('practice.nothingDue')} disabled={!due} onPress={() => go({ type: 'review' })} />
      </View>

      {GROUPS.map((g) => (
        <View key={g.id}>
          <Eyebrow>{t(`practice.group.${g.id}` as Key)} {'·'} {t(`practice.help.${g.id}` as Key)}</Eyebrow>
          {g.drills.map((d) => {
            const info = drillInfo(d);
            const open = drillUnlocked(p, d);
            const st = p.drills[d];
            return (
              <Tile
                key={d}
                icon={<Text style={{ fontFamily: font.bold, fontSize: size.body, color: c.primary }}>{g.glyph}</Text>}
                title={info.title}
                sub={open ? (st ? `${info.blurb} ${t('practice.rightSoFar', { pct: Math.round((st.correct / st.played) * 100) })}` : info.blurb) : t('practice.opensAfter', { title: drillLesson(d)?.title ?? '' })}
                disabled={!open}
                onPress={() => go({ type: 'drill', drill: d })}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** The Practice page: every skill drill, reached from Home. */
export function Practice({ go, onBack }: { go: (a: NavIntent) => void; onBack: () => void }) {
  return (
    <Screen title={t('home.practice')} onBack={onBack}>
      <PracticeBody go={go} />
    </Screen>
  );
}
