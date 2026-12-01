import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn, Card, Seg, Title } from '../ui/kit';
import { font, radius, size, useTheme } from '../ui/theme';
import { Table } from '../ui/Table';
import { useProgress } from '../progress';
import { parseChallenge, type Challenge } from '../engine/challenge';
import type { Seat } from '../engine/cards';

type Friends = 'W' | 'E' | 'EW';

export function Play({ onComputer, onPassAndPlay, onChallenge }: { onComputer: () => void; onPassAndPlay: (people: Seat[]) => void; onChallenge: (c: Challenge) => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  const [friends, setFriends] = useState<Friends>('EW');
  const [link, setLink] = useState('');
  const [name, setName] = useState(p.name);
  const parsed = link.trim() ? parseChallenge(link.trim()) : null;
  const para = (t: string) => <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, lineHeight: size.body * 1.45 }}>{t}</Text>;
  return (
    <Screen>
      <Title plain="Play" />

      <Card style={{ marginTop: 18 }} pad={20}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.title, color: c.ink }}>Play the computer</Text>
        {para("You're declarer in the South seat, and you play dummy's cards too. Two friendly robots defend. Counting and coach tips help as you go, and the debrief shows what would have worked better.")}
        <View style={{ marginVertical: 16 }}>
          <Table hidden={{ N: 13, E: 13, W: 13, S: 13 }} contract="Your seat is waiting" />
        </View>
        <Btn title="Deal me a hand" onPress={onComputer} />
        {p.hands.played ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 10 }}>{p.hands.made} of {p.hands.played} contracts made</Text> : null}
      </Card>

      <Card style={{ marginTop: 14 }} pad={20}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.title, color: c.ink }}>Pass and play</Text>
        {para("Friends at the table with you? Share one phone or tablet. You play the hand, they defend, and the app hides each player's cards until it's their turn.")}
        <View style={{ marginTop: 14, marginBottom: 14 }}>
          <Seg options={[{ label: 'Friend as West', value: 'W' as Friends }, { label: 'Both', value: 'EW' as Friends }, { label: 'Friend as East', value: 'E' as Friends }]} value={friends} onChange={setFriends} />
        </View>
        <Btn title="Start pass and play" kind="secondary" onPress={() => onPassAndPlay(friends === 'EW' ? ['E', 'W'] : [friends])} />
      </Card>

      <Card style={{ marginTop: 14 }} pad={20}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.title, color: c.ink }}>Challenge a friend</Text>
        {para('Finish any hand and tap "Challenge a friend". The whole deal travels inside the link, so your friend plays exactly the same cards on their phone and you compare scores. Nothing is stored online.')}
        <View style={{ marginTop: 14, gap: 10 }}>
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink }}>Your first name on challenges (optional)</Text>
          <TextInput
            value={name}
            onChangeText={(t) => setName(t.slice(0, 20))}
            onBlur={() => name !== p.name && update((x) => ({ ...x, name }))}
            placeholder="e.g. Jules"
            placeholderTextColor={c.inkSoft}
            style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: radius.small, padding: 12, fontSize: size.body, fontFamily: font.regular, color: c.ink, minHeight: 48 }}
          />
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink, marginTop: 6 }}>Got a challenge link? Paste it here</Text>
          <TextInput
            value={link}
            onChangeText={setLink}
            placeholder="bridgethat.app/c/..."
            autoCapitalize="none"
            autoCorrect={false}
            placeholderTextColor={c.inkSoft}
            style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: link && !parsed ? c.bad : c.line, borderRadius: radius.small, padding: 12, fontSize: size.body, fontFamily: font.regular, color: c.ink, minHeight: 48 }}
          />
          {link && !parsed ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.bad }}>That doesn't look like a Bridge That challenge link.</Text> : null}
          <Btn title="Play this challenge" disabled={!parsed} onPress={() => parsed && onChallenge(parsed)} />
        </View>
      </Card>
    </Screen>
  );
}
