import { Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn, Card, Title } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { Table } from '../ui/Table';
import { useProgress } from '../progress';

export function Play({ onComputer }: { onComputer: () => void }) {
  const c = useTheme();
  const { p } = useProgress();
  return (
    <Screen>
      <Title plain="Play" />
      <Card style={{ marginTop: 18 }} pad={20}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.title, color: c.ink }}>Play the computer</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, lineHeight: size.body * 1.45 }}>
          You sit South and play the hand. Your partner's cards go face up as dummy, and two friendly robots defend.
        </Text>
        <View style={{ marginVertical: 16 }}>
          <Table hidden={{ N: 13, E: 13, W: 13, S: 13 }} contract="Your seat is waiting" />
        </View>
        <Btn title="Deal me a hand" onPress={onComputer} />
        {p.hands.played ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 10 }}>{p.hands.made} of {p.hands.played} contracts made</Text> : null}
      </Card>
      <Card style={{ marginTop: 14 }} pad={20}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.title, color: c.ink }}>Play with friends</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, lineHeight: size.body * 1.45 }}>
          Open a table, send the link to family or friends, and play together. Robots fill any empty seats. Coming soon.
        </Text>
      </Card>
    </Screen>
  );
}
