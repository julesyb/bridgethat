/** Play with friends: start a live table (6-digit code), join one, or pass one device around. */
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn, Card, Seg } from '../ui/kit';
import { font, radius, size, useTheme } from '../ui/theme';
import { useProgress } from '../progress';
import { isRoomCode, newRoomCode } from '../net/room';
import { relayConfigured } from '../net/config';
import type { Seat } from '../engine/cards';

type Friends = 'W' | 'E' | 'EW';

export function Friends({ onBack, onRoom, onPassAndPlay }: { onBack: () => void; onRoom: (code: string, host: boolean, name: string) => void; onPassAndPlay: (people: Seat[]) => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  const [name, setName] = useState(p.name);
  const [code, setCode] = useState('');
  const [friends, setFriends] = useState<Friends>('EW');
  const saveName = () => name !== p.name && update((x) => ({ ...x, name }));
  const input = { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: radius.small, padding: 14, fontSize: size.body, fontFamily: font.regular, color: c.ink, minHeight: 52 };
  const live = relayConfigured();
  return (
    <Screen title="Play with friends" onBack={onBack}>
      <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink, marginBottom: 8 }}>Your name at the table</Text>
      <TextInput value={name} onChangeText={(t) => setName(t.slice(0, 20))} onBlur={saveName} placeholder="e.g. Jules" placeholderTextColor={c.inkSoft} style={input} />

      <Card style={{ marginTop: 18 }} pad={20}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.title, color: c.ink }}>Start a table</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, marginBottom: 16, lineHeight: size.body * 1.4 }}>
          You get a 6-digit code to send to friends. Once everyone's in, press play. Robots fill any empty seats.
        </Text>
        <Btn title="Start a table" disabled={!live} onPress={() => { saveName(); onRoom(newRoomCode(), true, name); }} />
      </Card>

      <Card style={{ marginTop: 14 }} pad={20}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.title, color: c.ink }}>Join a table</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, marginBottom: 12 }}>Type the code your friend sent you.</Text>
        <TextInput
          value={code}
          onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          inputMode="numeric"
          placeholder="6-digit code"
          placeholderTextColor={c.inkSoft}
          accessibilityLabel="Table code"
          style={[input, { fontSize: 28, letterSpacing: 8, textAlign: 'center', fontFamily: font.bold }]}
        />
        <View style={{ marginTop: 12 }}>
          <Btn title="Join" disabled={!live || !isRoomCode(code)} onPress={() => { saveName(); onRoom(code, false, name); }} />
        </View>
      </Card>

      <Card style={{ marginTop: 14 }} pad={20}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.title, color: c.ink }}>Pass and play</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, lineHeight: size.body * 1.4 }}>
          Everyone at one table with one phone or tablet. The app hides each player's cards until it's their turn.
        </Text>
        <View style={{ marginTop: 14, marginBottom: 14 }}>
          <Seg options={[{ label: 'Friend as West', value: 'W' as Friends }, { label: 'Both', value: 'EW' as Friends }, { label: 'Friend as East', value: 'E' as Friends }]} value={friends} onChange={setFriends} />
        </View>
        <Btn title="Start pass and play" kind="secondary" onPress={() => onPassAndPlay(friends === 'EW' ? ['E', 'W'] : [friends])} />
      </Card>
    </Screen>
  );
}
