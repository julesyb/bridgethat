/**
 * Play with friends, Kahoot style: the screen is a big game PIN box. Type a friend's PIN and join,
 * or start a new game and get a PIN to share. Your name is asked once, then remembered.
 * Pass and play (one device round the table) is a quiet option underneath.
 */
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn, Seg } from '../ui/kit';
import { FadeIn } from '../ui/motion';
import { AvatarPicker, newAvatarSeed } from '../ui/Avatar';
import { font, radius, size, useTheme } from '../ui/theme';
import { useProgress } from '../progress';
// from seating, not room: room pulls in the realtime client, which loads only when a live table opens
import { isRoomCode, newRoomCode } from '../net/seating';
import { relayConfigured } from '../net/config';
import type { Seat } from '../engine/cards';

type Friends = 'W' | 'E' | 'EW';
type Next = { code: string; host: boolean; expect?: number } | null;
type Step = { kind: 'pin' } | { kind: 'count' } | { kind: 'name'; then: Next } | { kind: 'local' };

export function Friends({ pin: linkPin, onBack, onRoom, onPassAndPlay }: { pin?: string; onBack: () => void; onRoom: (code: string, host: boolean, name: string, expect?: number) => void; onPassAndPlay: (people: Seat[]) => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  // opened from a shared link: go straight to asking their name, then into that game
  const [step, setStep] = useState<Step>(linkPin ? { kind: 'name', then: { code: linkPin, host: false } } : { kind: 'pin' });
  const [pin, setPin] = useState(linkPin ?? '');
  const [name, setName] = useState(p.name);
  const [friends, setFriends] = useState<Friends>('EW');
  const live = relayConfigured();

  const go = (code: string, host: boolean, expect?: number) => (p.name.trim() ? onRoom(code, host, p.name.trim(), expect) : setStep({ kind: 'name', then: { code, host, expect } }));
  const join = () => isRoomCode(pin) && go(pin, false);
  const field = { backgroundColor: c.surface, borderWidth: 2, borderColor: c.lineControl, borderRadius: radius.button, minHeight: 64, color: c.ink, textAlign: 'center' as const };

  if (step.kind === 'name') {
    const done = () => {
      const n = name.trim();
      if (!n) return;
      update((x) => ({ ...x, name: n, avatar: x.avatar || newAvatarSeed() }));
      if (step.then) onRoom(step.then.code, step.then.host, n, step.then.expect);
      else setStep({ kind: 'pin' });
    };
    return (
      <Screen title="Play with friends" onBack={() => setStep({ kind: 'pin' })}>
        <FadeIn style={{ marginTop: 24, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink, textAlign: 'center' }}>What should we call you?</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, textAlign: 'center' }}>Your friends see this name at the table.</Text>
          <View style={{ width: '100%', maxWidth: 420, marginTop: 20, gap: 12 }}>
            <TextInput
              autoFocus
              value={name}
              onChangeText={(t) => setName(t.slice(0, 20))}
              onSubmitEditing={done}
              placeholder="Your name"
              placeholderTextColor={c.inkFaint}
              accessibilityLabel="Your name"
              style={[field, { fontFamily: font.semibold, fontSize: size.heading }]}
            />
            <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 8 }}>Pick an avatar</Text>
            <AvatarPicker value={p.avatar} onChange={(v) => update((x) => ({ ...x, avatar: v }))} />
            <Btn title={step.then ? 'Continue' : 'Save'} disabled={!name.trim()} onPress={done} />
          </View>
        </FadeIn>
      </Screen>
    );
  }

  if (step.kind === 'count') {
    const pick = (n: number) => go(newRoomCode(), true, n);
    return (
      <Screen title="Start a new game" onBack={() => setStep({ kind: 'pin' })}>
        <FadeIn style={{ marginTop: 24, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink, textAlign: 'center' }}>How many friends are you inviting?</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, textAlign: 'center' }}>Robots take any seats that are left.</Text>
          <View style={{ width: '100%', maxWidth: 420, marginTop: 20, gap: 12 }}>
            {[1, 2, 3].map((n) => (
              <Btn key={n} title={n === 1 ? '1 friend' : `${n} friends`} kind="ghost" onPress={() => pick(n)} />
            ))}
          </View>
        </FadeIn>
      </Screen>
    );
  }

  return (
    <Screen title="Play with friends" onBack={onBack}>
      <View style={{ alignItems: 'center', marginTop: 16 }}>
        <View style={{ width: '100%', maxWidth: 420, backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, padding: 22, gap: 14 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink, textAlign: 'center' }}>Game PIN</Text>
          <TextInput
            autoFocus
            value={pin}
            onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 6))}
            onSubmitEditing={join}
            keyboardType="number-pad"
            inputMode="numeric"
            placeholder="Enter PIN"
            placeholderTextColor={c.inkFaint}
            accessibilityLabel="Table code"
            style={[field, { fontFamily: font.number, fontSize: 30, letterSpacing: pin ? 8 : 0 }]}
          />
          <Btn title="Join" disabled={!live || !isRoomCode(pin)} onPress={join} />
        </View>

        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginVertical: 18 }}>or</Text>

        <View style={{ width: '100%', maxWidth: 420 }}>
          <Btn title="Start a new game" kind="ghost" disabled={!live} onPress={() => setStep({ kind: 'count' })} />
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 10, lineHeight: size.small * 1.4 }}>
            You get a PIN to share. Press play when everyone's in; robots fill empty seats.
          </Text>
        </View>

        {p.name ? (
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 22 }}>
            Playing as {p.name}.{' '}
            <Text onPress={() => setStep({ kind: 'name', then: null })} style={{ color: c.ink, textDecorationLine: 'underline' }}>
              Change
            </Text>
          </Text>
        ) : null}

        <View style={{ width: '100%', maxWidth: 420, marginTop: 28, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 18 }}>
          {step.kind === 'local' ? (
            <FadeIn style={{ gap: 12 }}>
              <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>Pass and play</Text>
              <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, lineHeight: size.small * 1.4 }}>
                One phone or tablet round the table. Each player's cards stay hidden until it's their turn.
              </Text>
              <Seg options={[{ label: 'Friend as West', value: 'W' as Friends }, { label: 'Both', value: 'EW' as Friends }, { label: 'Friend as East', value: 'E' as Friends }]} value={friends} onChange={setFriends} />
              <Btn title="Start" kind="ghost" onPress={() => onPassAndPlay(friends === 'EW' ? ['E', 'W'] : [friends])} />
            </FadeIn>
          ) : (
            <Pressable onPress={() => setStep({ kind: 'local' })} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft }}>Everyone on one device? Pass and play</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Screen>
  );
}
