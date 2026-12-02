/**
 * Play with friends: start a new game and get a PIN to share, or enter a friend's PIN to join.
 * Your name is asked once, then remembered.
 */
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn } from '../ui/kit';
import { FadeIn } from '../ui/motion';
import { AvatarPicker, newAvatarSeed } from '../ui/Avatar';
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
      <Screen title={t('home.friends')} onBack={() => setStep({ kind: 'pin' })}>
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
            <Btn title={step.then ? t('common.continue') : t('common.save')} disabled={!name.trim()} onPress={done} />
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

  return (
    <Screen title={t('home.friends')} onBack={onBack}>
      <View style={{ alignItems: 'center', marginTop: 16 }}>
        <View style={{ width: '100%', maxWidth: 420 }}>
          <Btn title={t('friends.newGame')} disabled={!live} onPress={() => setStep({ kind: 'count' })} />
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 10, lineHeight: size.small * 1.4 }}>
            {t('friends.newGameSub')}
          </Text>
        </View>

        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 28, marginBottom: 12, textAlign: 'center' }}>{t('friends.orJoin')}</Text>

        <View style={{ width: '100%', maxWidth: 420, backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, padding: 22, gap: 14 }}>
          <TextInput
            value={pin}
            onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 6))}
            onSubmitEditing={join}
            keyboardType="number-pad"
            inputMode="numeric"
            placeholder={t('friends.enterPin')}
            placeholderTextColor={c.inkFaint}
            accessibilityLabel={t('friends.pin')}
            style={[field, { fontFamily: font.number, fontSize: 30, letterSpacing: pin ? 8 : 0 }]}
          />
          <Btn title={t('friends.join')} kind="ghost" disabled={!live || !isRoomCode(pin)} onPress={join} />
        </View>

        {p.name ? (
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 22 }}>
            {t('friends.playingAs', { name: p.name })}{' '}
            <Text onPress={() => setStep({ kind: 'name', then: null })} style={{ color: c.ink, textDecorationLine: 'underline' }}>
              {t('you.change')}
            </Text>
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}
