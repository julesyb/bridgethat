import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { cue } from '../ui/feedback';
import { useProgress } from '../progress';
import { Screen } from '../ui/Screen';
import { Btn, Card, Title } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import type { Outcome } from '../outcome';
import { t } from '../i18n';

export function Results({ o, onContinue, onRetry }: { o: Outcome; onContinue: () => void; onRetry?: () => void }) {
  const c = useTheme();
  const failed = o.passed === false;
  const { p } = useProgress();
  useEffect(() => cue(failed ? 'wrong' : 'complete', p), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [first, ...rest] = o.headline.split(' ');
  return (
    <Screen tabs={false}>
      <View style={{ alignItems: 'center', paddingTop: 50 }}>
        <Text style={{ fontFamily: font.display, fontSize: size.display * 2, color: failed ? c.inkSoft : c.primary }}>{failed ? '♣' : o.pct === 1 ? '★' : '♠'}</Text>
        <Title plain={first} em={rest.join(' ')} size={34} style={{ textAlign: 'center', marginTop: 8 }} />
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, textAlign: 'center', marginTop: 10, lineHeight: 24 }}>{o.sub}</Text>
      </View>
      <Card style={{ marginVertical: 28, alignItems: 'center' }}>
        <Text style={{ fontFamily: font.display, fontSize: size.display, color: c.ink }}>{Math.round(o.pct * 100)}%</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>{t('results.answeredRight')}</Text>
      </Card>
      {failed && onRetry ? <Btn title={t('results.tryAgain')} onPress={onRetry} style={{ marginBottom: 14 }} /> : null}
      <Btn title={t('common.continue')} kind={failed ? 'ghost' : 'primary'} onPress={onContinue} />
    </Screen>
  );
}
