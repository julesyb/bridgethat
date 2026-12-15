/**
 * Play with friends: start a new game and get a PIN to share, or enter a friend's PIN to join.
 * Your name is asked once, then remembered.
 */
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn } from '../ui/kit';
import { FadeIn } from '../ui/motion';
import { Avatar, AvatarPicker, newAvatarSeed } from '../ui/Avatar';
import { GLOW_GREEN, Pill, TILE_RADIUS, Tile } from '../ui/Tiles';
import { font, radius, size, useTheme } from '../ui/theme';
import { useProgress } from '../progress';
// from seating, not room: room pulls in the realtime client, which loads only when a live table opens
import { isRoomCode, newRoomCode } from '../net/seating';
import { relayConfigured } from '../net/config';
import { t } from '../i18n';

type Next = { code: string; host: boolean; expect?: number } | null;
type Step = { kind: 'pin' } | { kind: 'count' } | { kind: 'name'; then: Next };

export function Friends({ pin: linkPin, onBack, onRoom }: { pin?: string; onBack: () => void; onRoom: (code: string, host: boolean, name: string, expect?: number) => void}) {
  const c = useTheme();
  const { p, update } = useProgress();
  // opened from a shared link: go straight to asking their name, then into that game
  const [step, setStep] = useState<Step>(linkPin ? { kind: 'name', then: { code: linkPin, host: false } } : { kind: 'pin' });
  const [pin, setPin] = useState(linkPin ?? '');
  const [name, setName] = useState(p.name);
  const live = relayConfigured();

  const go = (code: string, host: boolean, expect?: number) => (p.name.trim() ? onRoom(code, host, p.name.trim(), expect) : setStep({ kind: 'name', then: { code, host, expect } }));
  const join = () => isRoomCode(pin) && go(pin, false);
  const field = { backgroundColor: c.surface, borderWidth: 2, borderColor: c.lineControl, borderRadius: radius.button, minHeight: 52, color: c.ink, textAlign: 'center' as const };

  if (step.kind === 'name') {
    const done = () => {
      const n = name.trim();
      if (!n) return;
      update((x) => ({ ...x, name: n, avatar: x.avatar || newAvatarSeed() }));
      if (step.then) onRoom(step.then.code, step.then.host, n, step.then.expect);
      else setStep({ kind: 'pin' });
    };
    return (
      // the button stays pinned at the foot of the screen, so the avatar grid never pushes it out of reach
      <Screen title={t('home.friends')} onBack={() => setStep({ kind: 'pin' })} footer={<Btn title={step.then ? t('common.continue') : t('common.save')} disabled={!name.trim()} onPress={done} />}>
        <FadeIn style={{ marginTop: 24, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink, textAlign: 'center' }}>{t('friends.name')}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, textAlign: 'center' }}>{t('friends.nameSub')}</Text>
          <View style={{ width: '100%', maxWidth: 420, marginTop: 20, gap: 12 }}>
            <TextInput
              autoFocus
              value={name}
              onChangeText={(t) => setName(t.slice(0, 20))}
              onSubmitEditing={done}
              placeholder={t('friends.yourName')}
              placeholderTextColor={c.inkFaint}
              accessibilityLabel={t('friends.yourName')}
              style={[field, { fontFamily: font.semibold, fontSize: size.heading }]}
            />
            <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 8 }}>{t('friends.avatar')}</Text>
            <AvatarPicker value={p.avatar} onChange={(v) => update((x) => ({ ...x, avatar: v }))} />
          </View>
        </FadeIn>
      </Screen>
    );
  }

  if (step.kind === 'count') {
    const pick = (n: number) => go(newRoomCode(), true, n);
    return (
      <Screen title={t('friends.newGame')} onBack={() => setStep({ kind: 'pin' })}>
        <FadeIn style={{ marginTop: 24, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink, textAlign: 'center' }}>{t('friends.howMany')}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, textAlign: 'center' }}>{t('friends.robots')}</Text>
          <View style={{ width: '100%', maxWidth: 420, marginTop: 20, gap: 12 }}>
            {[1, 2, 3].map((n) => (
              <Btn key={n} title={n === 1 ? t('friends.oneFriend') : t('friends.nFriends', { n })} kind="ghost" onPress={() => pick(n)} />
            ))}
          </View>
        </FadeIn>
      </Screen>
    );
  }

  // your name on top (needed to play), then New game as a tile like Home's and Join below it
  return (
    <Screen title={t('home.friends')} onBack={onBack}>
      <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', marginTop: 8, gap: 12 }}>
        <Pressable
          onPress={() => setStep({ kind: 'name', then: null })}
          accessibilityRole="button"
          style={({ pressed }) => ({ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: 999, paddingVertical: 5, paddingLeft: 5, paddingRight: 14, marginBottom: 4, opacity: pressed ? 0.8 : 1 })}
        >
          {p.avatar ? <Avatar seed={p.avatar} size={28} /> : null}
          <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink, paddingLeft: p.avatar ? 0 : 9 }}>{p.name ? `${p.name} · ${t('you.change')}` : t('friends.addName')}</Text>
        </Pressable>
        <View style={{ opacity: live ? 1 : 0.5 }} pointerEvents={live ? 'auto' : 'none'}>
          <Tile title={t('friends.newTitle')} sub={t('friends.newSub')} glow={GLOW_GREEN} height={190} onPress={() => setStep({ kind: 'count' })} action={<Pill title={t('common.start')} kind="light" onPress={() => setStep({ kind: 'count' })} />} />
        </View>
        <View style={{ backgroundColor: c.surface, borderRadius: TILE_RADIUS, borderWidth: 1, borderColor: c.line, padding: 22, minHeight: 190, justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: font.display, fontSize: Math.round(size.display * 0.93), color: c.ink, letterSpacing: -0.5 }}>{t('friends.joinTitle')}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              value={pin}
              onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 6))}
              onSubmitEditing={join}
              keyboardType="number-pad"
              inputMode="numeric"
              placeholder={t('friends.enterPin')}
              placeholderTextColor={c.inkFaint}
              accessibilityLabel={t('friends.pin')}
              style={[field, { flex: 1, minWidth: 0, fontFamily: pin ? font.number : font.regular, fontSize: pin ? size.heading : size.body, letterSpacing: pin ? 6 : 0 }]}
            />
            <Btn title={t('friends.join')} disabled={!live || !isRoomCode(pin)} onPress={join} style={{ paddingHorizontal: 26 }} />
          </View>
        </View>
      </View>
    </Screen>
  );
}
