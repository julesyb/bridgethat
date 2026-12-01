import type { ReactNode } from 'react';
import { Alert, Linking, Platform, Pressable, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Screen } from '../ui/Screen';
import { Card, Eyebrow, Seg, Title } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { useProgress, type PathMode, type ThemePref, type Progress } from '../progress';
import { cue } from '../ui/feedback';

const SITE = 'https://bridgethat.app';

function Block({ label, sub, children }: { label: string; sub?: string; children: ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ paddingVertical: 14, gap: 10 }}>
      <View>
        <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{label}</Text>
        {sub ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function Toggle({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, minHeight: 56, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{label}</Text>
        {sub ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.primary, false: c.line }} accessibilityLabel={label} />
    </View>
  );
}

const Line = () => {
  const c = useTheme();
  return <View style={{ height: 1, backgroundColor: c.line }} />;
};

function confirm(msg: string, yes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(msg)) yes();
  } else Alert.alert('Are you sure?', msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'Yes', style: 'destructive', onPress: yes }]);
}

export function Settings() {
  const c = useTheme();
  const { p, update, reset } = useProgress();
  const set = <K extends keyof Progress>(k: K, v: Progress[K]) => update((x) => ({ ...x, [k]: v }));
  return (
    <Screen>
      <Title plain="Settings" />
      <Eyebrow>Comfort</Eyebrow>
      <Card pad={16}>
        <Block label="Text size" sub="Makes every word in the app bigger.">
          <Seg options={[{ label: 'Standard', value: 1 }, { label: 'Large', value: 1.15 }, { label: 'Largest', value: 1.3 }]} value={p.textScale} onChange={(v) => set('textScale', v)} />
        </Block>
        <Line />
        <Block label="Appearance">
          <Seg options={[{ label: 'Auto', value: 'system' as ThemePref }, { label: 'Light', value: 'light' as ThemePref }, { label: 'Dark', value: 'dark' as ThemePref }]} value={p.theme} onChange={(v) => set('theme', v)} />
        </Block>
        <Line />
        <Toggle label="Sound effects" sub="Soft sounds for right answers and played cards." value={p.sounds} onChange={(v) => { set('sounds', v); if (v) cue('right', { sounds: true, haptics: false }); }} />
        {Platform.OS !== 'web' ? (
          <>
            <Line />
            <Toggle label="Haptics" sub="Gentle taps you can feel." value={p.haptics} onChange={(v) => set('haptics', v)} />
          </>
        ) : null}
        <Line />
        <Toggle label="Coach tips while playing" sub="Hints during hands, so you understand what is happening." value={p.tips} onChange={(v) => set('tips', v)} />
      </Card>

      <Eyebrow>Learning</Eyebrow>
      <Card pad={16}>
        <Block label="Path" sub="Quick Start covers the essentials. Deep Dive covers everything.">
          <Seg options={[{ label: 'Quick Start', value: 'quick' as PathMode }, { label: 'Deep Dive', value: 'deep' as PathMode }]} value={p.path} onChange={(v) => set('path', v)} />
        </Block>
        <Line />
        <Block label="Daily goal">
          <Seg options={[{ label: '30 XP', value: 30 }, { label: '50 XP', value: 50 }, { label: '100 XP', value: 100 }]} value={p.dailyGoal} onChange={(v) => set('dailyGoal', v)} />
        </Block>
        <Line />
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
      <Pressable onPress={() => confirm('This erases all your progress, XP and streak on this device.', reset)} style={{ alignSelf: 'center', padding: 16, marginTop: 10, minHeight: 48 }}>
        <Text style={{ fontFamily: font.medium, color: c.bad, fontSize: size.body }}>Reset all progress</Text>
      </Pressable>
    </Screen>
  );
}
