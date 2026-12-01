import type { ReactNode } from 'react';
import { Alert, Linking, Platform, Pressable, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Screen } from '../ui/Screen';
import { Card, Eyebrow, Seg, Title } from '../ui/kit';
import { font, useTheme } from '../ui/theme';
import { useProgress, type PathMode, type ThemePref } from '../progress';

const SITE = 'https://bridgethat.app';

function RowItem({ label, sub, children }: { label: string; sub?: string; children: ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ paddingVertical: 12, gap: 8 }}>
      <View>
        <Text style={{ fontFamily: font.semibold, fontSize: 16, color: c.ink }}>{label}</Text>
        {sub ? <Text style={{ fontFamily: font.regular, fontSize: 14, color: c.muted }}>{sub}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function confirm(msg: string, yes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(msg)) yes();
  } else Alert.alert('Are you sure?', msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'Yes', style: 'destructive', onPress: yes }]);
}

export function Settings() {
  const c = useTheme();
  const { p, update, reset } = useProgress();
  const link = (path: string) => Linking.openURL(`${SITE}${path}`);
  return (
    <Screen>
      <Title plain="Settings" size={30} />
      <Eyebrow>Learning</Eyebrow>
      <Card>
        <RowItem label="Path" sub="Quick Start covers the essentials. Deep Dive is everything.">
          <Seg options={[{ label: 'QUICK START', value: 'quick' as PathMode }, { label: 'DEEP DIVE', value: 'deep' as PathMode }]} value={p.path} onChange={(v) => update((x) => ({ ...x, path: v }))} />
        </RowItem>
        <View style={{ height: 1, backgroundColor: c.line }} />
        <RowItem label="Daily goal">
          <Seg options={[{ label: 'CASUAL 30', value: 30 }, { label: 'REGULAR 50', value: 50 }, { label: 'SERIOUS 100', value: 100 }]} value={p.dailyGoal} onChange={(v) => update((x) => ({ ...x, dailyGoal: v }))} />
        </RowItem>
        <View style={{ height: 1, backgroundColor: c.line }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 16, color: c.ink }}>Unlock everything</Text>
            <Text style={{ fontFamily: font.regular, fontSize: 14, color: c.muted }}>For players who already know the basics. Skip the gates.</Text>
          </View>
          <Switch value={p.unlockAll} onValueChange={(v) => update((x) => ({ ...x, unlockAll: v }))} trackColor={{ true: c.gold, false: c.line }} />
        </View>
      </Card>
      <Eyebrow>App</Eyebrow>
      <Card>
        <RowItem label="Appearance">
          <Seg options={[{ label: 'SYSTEM', value: 'system' as ThemePref }, { label: 'LIGHT', value: 'light' as ThemePref }, { label: 'DARK', value: 'dark' as ThemePref }]} value={p.theme} onChange={(v) => update((x) => ({ ...x, theme: v }))} />
        </RowItem>
        {Platform.OS !== 'web' ? (
          <>
            <View style={{ height: 1, backgroundColor: c.line }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
              <Text style={{ flex: 1, fontFamily: font.semibold, fontSize: 16, color: c.ink }}>Haptics</Text>
              <Switch value={p.haptics} onValueChange={(v) => update((x) => ({ ...x, haptics: v }))} trackColor={{ true: c.gold, false: c.line }} />
            </View>
          </>
        ) : null}
      </Card>
      <Eyebrow>About</Eyebrow>
      <Card>
        <Text style={{ fontFamily: font.regular, fontSize: 16, color: c.ink, lineHeight: 23 }}>
          Bridge That is free. No ads, no subscriptions, no paywalled lessons, no account. Your progress stays on this device.
        </Text>
        {[
          ['Privacy policy', '/privacy'],
          ['Support', '/support'],
          ['Terms of use', '/terms'],
        ].map(([l, path]) => (
          <Pressable key={path} onPress={() => link(path)} style={{ paddingVertical: 10 }}>
            <Text style={{ fontFamily: font.semibold, color: c.goldText, fontSize: 16 }}>{l}</Text>
          </Pressable>
        ))}
        <Text style={{ fontFamily: font.regular, fontSize: 13, color: c.muted, marginTop: 6 }}>Version {Constants.expoConfig?.version ?? '1.0.0'} · © 2026 JBI</Text>
      </Card>
      <Pressable onPress={() => confirm('This erases all your progress, XP and streak on this device.', reset)} style={{ alignSelf: 'center', padding: 16, marginTop: 10 }}>
        <Text style={{ fontFamily: font.semibold, color: c.bad, fontSize: 16 }}>Reset all progress</Text>
      </Pressable>
    </Screen>
  );
}
