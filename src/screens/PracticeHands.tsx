/** Learn > Practice hands: real deals with the coach beside you, then a debrief. */
import { Text, View } from 'react-native';
import { Btn, Card } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { useProgress, today } from '../progress';
import type { NavIntent } from '../nav';
import { t } from '../i18n';

export function PracticeHands({ go }: { go: (a: NavIntent) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const todays = p.dailyHands?.[today()];
  return (
    <View style={{ gap: 14 }}>
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, lineHeight: size.body * 1.4 }}>
        {t('practiceHands.intro')}
      </Text>
      <Btn title={t('practiceHands.deal')} onPress={() => go({ type: 'play', level: 'beginner', coached: true })} />
      <Card pad={20}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>{t('play.today')}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4, marginBottom: 14, lineHeight: size.small * 1.4 }}>
          {todays !== undefined ? t('practiceHands.took', { n: todays }) : t('practiceHands.oneADay')}
        </Text>
        <Btn title={t(todays !== undefined ? 'practiceHands.again' : 'practiceHands.playToday')} kind="ghost" onPress={() => go({ type: 'play', level: 'intermediate', daily: true, coached: true })} />
      </Card>
    </View>
  );
}
