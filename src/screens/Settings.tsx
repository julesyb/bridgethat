import { LEVELS } from '../engine/robots';
import { Avatar, AvatarPicker } from '../ui/Avatar';
import { useState, type ReactNode } from 'react';
import { Alert, Linking, Platform, Pressable, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Screen } from '../ui/Screen';
import { Card, Divider, Eyebrow, Seg } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { useProgress, PATH_OPTIONS, type ThemePref, type Progress } from '../progress';
import { cue } from '../ui/feedback';

const SITE = 'https://bridgethat.app';

function Label({ label, sub }: { label: string; sub?: string }) {
  const c = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{label}</Text>
      {sub ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 2 }}>{sub}</Text> : null}
    </View>
  );
}

function Block({ label, sub, children }: { label: string; sub?: string; children: ReactNode }) {
  return (
    <View style={{ paddingVertical: 14, gap: 10 }}>
      <Label label={label} sub={sub} />
      {children}
    </View>
  );
}

function Toggle({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, minHeight: 56, gap: 12 }}>
      <Label label={label} sub={sub} />
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.primary, false: c.line }} accessibilityLabel={label} />
    </View>
  );
}


function confirm(msg: string, yes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(msg)) yes();
  } else Alert.alert('Are you sure?', msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'Yes', style: 'destructive', onPress: yes }]);
}

export function Settings({ onBack }: { onBack: () => void }) {
  const c = useTheme();
  const { p, update, reset } = useProgress();
  const set = <K extends keyof Progress>(k: K, v: Progress[K]) => update((x) => ({ ...x, [k]: v }));
  const [picking, setPicking] = useState(false);
  return (
    <Screen title="Settings" onBack={onBack}>
      <Eyebrow>Your avatar</Eyebrow>
      <Card pad={16}>
        {picking ? (
          <AvatarPicker value={p.avatar} onChange={(v) => { set('avatar', v); setPicking(false); }} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Avatar seed={p.avatar} size={64} />
            <Pressable onPress={() => setPicking(true)} accessibilityRole="button" style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: c.lineControl, justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink }}>Change</Text>
            </Pressable>
          </View>
        )}
      </Card>
      <Eyebrow>Comfort</Eyebrow>
      <Card pad={16}>
        <Block label="Text size" sub="Size of all text.">
          <Seg options={[{ label: 'Standard', value: 1 }, { label: 'Large', value: 1.15 }, { label: 'Largest', value: 1.3 }]} value={p.textScale} onChange={(v) => set('textScale', v)} />
        </Block>
        <Divider />
        <Block label="Computer opponents" sub="How strong the robots are when you play with the computer.">
          <Seg options={LEVELS.map((l) => ({ label: l.title, value: l.id }))} value={p.robots} onChange={(v) => set('robots', v)} />
        </Block>
        <Divider />
        <Block label="Appearance">
          <Seg options={[{ label: 'Auto', value: 'system' as ThemePref }, { label: 'Light', value: 'light' as ThemePref }, { label: 'Dark', value: 'dark' as ThemePref }]} value={p.theme} onChange={(v) => set('theme', v)} />
        </Block>
        <Divider />
        <Toggle label="Sound effects" sub="Sounds for answers and played cards." value={p.sounds} onChange={(v) => { set('sounds', v); if (v) cue('right', { sounds: true, haptics: false }); }} />
        {Platform.OS !== 'web' ? (
          <>
            <Divider />
            <Toggle label="Haptics" sub="Vibration for answers and played cards." value={p.haptics} onChange={(v) => set('haptics', v)} />
          </>
        ) : null}
        <Divider />
        <Toggle label="Show score" sub="Tricks won on the table, and points when a hand ends." value={p.showScore} onChange={(v) => set('showScore', v)} />
        <Toggle label="Coach tips while playing" sub="Hints during practice hands." value={p.tips} onChange={(v) => set('tips', v)} />
      </Card>

      <Eyebrow>Learning</Eyebrow>
      <Card pad={16}>
        <Block label="Path" sub="Quick Start covers the essentials. Deep Dive covers everything.">
          <Seg options={PATH_OPTIONS} value={p.path} onChange={(v) => set('path', v)} />
        </Block>
        <Divider />
        <Toggle label="Unlock everything" sub="For experienced players who want to skip around." value={p.unlockAll} onChange={(v) => set('unlockAll', v)} />
      </Card>

      <Eyebrow>About</Eyebrow>
      <Card pad={16}>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.ink, lineHeight: size.body * 1.45 }}>
          Bridge That is free. No ads, no subscriptions, no paywalled lessons, no account. Your progress stays on this device.
        </Text>
        {[
          ['Privacy policy', '/privacy'],
          ['Support', '/support'],
          ['Terms of use', '/terms'],
        ].map(([l, path]) => (
          <Pressable key={path} onPress={() => Linking.openURL(`${SITE}${path}`)} style={{ paddingVertical: 12, minHeight: 48 }}>
            <Text style={{ fontFamily: font.medium, color: c.primary, fontSize: size.body }}>{l}</Text>
          </Pressable>
        ))}
        <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft, marginTop: 4 }}>Version {Constants.expoConfig?.version ?? '1.0.0'} {'·'} {'©'} 2026 JBI</Text>
      </Card>
      <Pressable onPress={() => confirm('This erases all your progress on this device: lessons, practice and hands played.', reset)} style={{ alignSelf: 'center', padding: 16, marginTop: 10, minHeight: 48 }}>
        <Text style={{ fontFamily: font.medium, color: c.bad, fontSize: size.body }}>Reset all progress</Text>
      </Pressable>
    </Screen>
  );
}
