import { Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn, Card, Title } from '../ui/kit';
import { font, useTheme } from '../ui/theme';
import type { Outcome } from '../outcome';

export function Results({ o, onContinue, onRetry }: { o: Outcome; onContinue: () => void; onRetry?: () => void }) {
  const c = useTheme();
  const failed = o.passed === false;
  const [first, ...rest] = o.headline.split(' ');
  return (
    <Screen tabs={false}>
      <View style={{ alignItems: 'center', paddingTop: 50 }}>
        <Text style={{ fontFamily: font.serif, fontSize: 64, color: failed ? c.muted : c.goldText }}>{failed ? '♣' : o.pct === 1 ? '★' : '♠'}</Text>
        <Title plain={first} gold={rest.join(' ')} size={34} style={{ textAlign: 'center', marginTop: 8 }} />
        <Text style={{ fontFamily: font.regular, fontSize: 17, color: c.muted, textAlign: 'center', marginTop: 10, lineHeight: 24 }}>{o.sub}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginVertical: 28 }}>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.serif, fontSize: 28, color: c.ink }}>+{o.xp}</Text>
          <Text style={{ fontFamily: font.semibold, fontSize: 12, letterSpacing: 1.2, color: c.muted }}>XP</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.serif, fontSize: 28, color: c.ink }}>{Math.round(o.pct * 100)}%</Text>
          <Text style={{ fontFamily: font.semibold, fontSize: 12, letterSpacing: 1.2, color: c.muted }}>ACCURACY</Text>
        </Card>
      </View>
      {failed && onRetry ? <Btn title="Try again" onPress={onRetry} style={{ marginBottom: 14 }} /> : null}
      <Btn title="Continue" kind={failed ? 'ghost' : 'gold'} onPress={onContinue} />
    </Screen>
  );
}
