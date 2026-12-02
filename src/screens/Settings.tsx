import { Avatar, AvatarPicker } from '../ui/Avatar';
import { useState, type ReactNode } from 'react';
import { Alert, Linking, Platform, Pressable, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Screen } from '../ui/Screen';
import { Card, Divider, Eyebrow, Seg } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { useProgress, type ThemePref, type Progress } from '../progress';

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

export function Settings({ onBack, openGlossary }: { onBack: () => void; openGlossary?: () => void }) {
  const c = useTheme();
  const { p, update, reset } = useProgress();
  const set = <K extends keyof Progress>(k: K, v: Progress[K]) => update((x) => ({ ...x, [k]: v }));
  const [picking, setPicking] = useState(false);
  return (
    <Screen title="You" onBack={onBack}>
      {/* your games, in four numbers */}
      <Eyebrow>Your games</Eyebrow>
      <Card pad={0}>
        <View style={{ flexDirection: 'row' }}>
          {([
            ['Played', p.record.won + p.record.lost + p.record.tied],
            ['Won', p.record.won],
            ['Lost', p.record.lost],
            ['Contracts made', p.hands.made],
          ] as [string, number][]).map(([label, n], i) => (
            <View key={label} style={{ flex: 1, alignItems: 'center', paddingVertical: 16, paddingHorizontal: 4, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
              <Text style={{ fontFamily: font.number, fontSize: size.title, color: c.ink }}>{n}</Text>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, textAlign: 'center' }}>{label}</Text>
            </View>
          ))}
        </View>
      </Card>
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
        <Block label="Appearance">
          <Seg options={[{ label: 'Auto', value: 'system' as ThemePref }, { label: 'Light', value: 'light' as ThemePref }, { label: 'Dark', value: 'dark' as ThemePref }]} value={p.theme} onChange={(v) => set('theme', v)} />
        </Block>
        <Divider />
        <Block label="Bidding system" sub="How the computer bids, and the coach's advice.">
          <Seg options={[{ label: 'Standard American', value: 'standard' as Progress['system'] }, { label: 'Acol', value: 'acol' as Progress['system'] }]} value={p.system} onChange={(v) => set('system', v)} />
        </Block>
        <Divider />
        {Platform.OS !== 'web' ? (
          <>
            <Toggle label="Vibration" sub="When you answer or play a card." value={p.haptics} onChange={(v) => set('haptics', v)} />
            <Divider />
          </>
        ) : null}
        <Toggle label="Show score" sub="Tricks and points on the table." value={p.showScore} onChange={(v) => set('showScore', v)} />
      </Card>

      {openGlossary ? (
        <Pressable onPress={openGlossary} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center', marginTop: 8 }}>
          <Text style={{ fontFamily: font.medium, color: c.primary, fontSize: size.body }}>Bridge terms and all lessons {'\u203a'}</Text>
        </Pressable>
      ) : null}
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
