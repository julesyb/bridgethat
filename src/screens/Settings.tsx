import { Avatar, AvatarPicker } from '../ui/Avatar';
import { useState, type ReactNode } from 'react';
import { Alert, Linking, Platform, Pressable, Switch, Text, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { Screen } from '../ui/Screen';
import { Card, Divider, Seg } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { TEXT_SCALES, useProgress, type ThemePref, type Progress } from '../progress';
import { LANGS, getLang, t, type Lang } from '../i18n';

import { SITE } from '../site';
import { IconChevron } from '../ui/icons';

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
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.primary, false: c.lineControl }} accessibilityLabel={label} />
    </View>
  );
}

/** One row in a settings list: a label and an arrow, or a red label for something destructive. */
function LinkRow({ label, onPress, first, danger }: { label: string; onPress: () => void; first?: boolean; danger?: boolean }) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 18, borderTopWidth: first ? 0 : 1, borderTopColor: c.line, backgroundColor: pressed || hovered ? c.surfaceAlt : 'transparent' })}
    >
      <Text style={{ flex: 1, fontFamily: font.medium, fontSize: size.body, color: danger ? c.bad : c.ink }}>{label}</Text>
      {danger ? null : <IconChevron color={c.inkSoft} size={16} />}
    </Pressable>
  );
}

/** A section label above a group. */
function Section({ children }: { children: string }) {
  const c = useTheme();
  return <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, marginTop: 26, marginBottom: 10, marginHorizontal: 4 }}>{children}</Text>;
}

const GROUP = { borderRadius: 20 } as const;

function confirm(msg: string, yes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(msg)) yes();
  } else Alert.alert(t('you.sure'), msg, [{ text: t('you.cancel'), style: 'cancel' }, { text: t('you.yes'), style: 'destructive', onPress: yes }]);
}

export function Settings({ onBack, openGlossary }: { onBack: () => void; openGlossary?: () => void }) {
  const c = useTheme();
  const { p, update, reset } = useProgress();
  const set = <K extends keyof Progress>(k: K, v: Progress[K]) => update((x) => ({ ...x, [k]: v }));
  const [picking, setPicking] = useState(false);
  return (
    <Screen title={t('you.title')} backLabel={t('common.home')} onBack={onBack}>
      <Card pad={18} style={{ borderRadius: 24 }}>
        {picking ? (
          <AvatarPicker value={p.avatar} onChange={(v) => { set('avatar', v); setPicking(false); }} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Pressable onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={t('you.changeAvatar')}>
              <Avatar seed={p.avatar} size={72} />
            </Pressable>
            <TextInput
              value={p.name}
              onChangeText={(v) => set('name', v.slice(0, 20))}
              placeholder={t('friends.yourName')}
              placeholderTextColor={c.inkFaint}
              accessibilityLabel={t('friends.yourName')}
              autoComplete="name"
              maxLength={20}
              style={{ flex: 1, minWidth: 0, minHeight: 48, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.surfaceAlt, color: c.ink, fontFamily: font.semibold, fontSize: size.heading }}
            />
          </View>
        )}
      </Card>
      {/* your games, in four numbers */}
      <Section>{t('you.games')}</Section>
      <Card pad={0} style={GROUP}>
        <View style={{ flexDirection: 'row' }}>
          {([
            [t('you.played'), p.record.won + p.record.lost + p.record.tied],
            [t('you.won'), p.record.won],
            [t('you.lost'), p.record.lost],
            [t('you.contractsMade'), p.hands.made],
          ] as [string, number][]).map(([label, n], i) => (
            <View key={label} style={{ flex: 1, alignItems: 'center', paddingVertical: 16, paddingHorizontal: 4, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
              <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>{n}</Text>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, textAlign: 'center' }}>{label}</Text>
            </View>
          ))}
        </View>
      </Card>
      <Section>{t('you.comfort')}</Section>
      <Card pad={16} style={GROUP}>
        <Block label={t('you.textSize')} sub={t('you.textSizeSub')}>
          <Seg options={TEXT_SCALES.map((v, i) => ({ label: t((['you.standard', 'you.large', 'you.larger', 'you.largest'] as const)[i]), value: v as number }))} value={p.textScale} onChange={(v) => set('textScale', v)} />
        </Block>
        <Divider />
        <Block label={t('you.appearance')}>
          <Seg options={[{ label: t('you.auto'), value: 'system' as ThemePref }, { label: t('you.light'), value: 'light' as ThemePref }, { label: t('you.dark'), value: 'dark' as ThemePref }]} value={p.theme} onChange={(v) => set('theme', v)} />
        </Block>
        <Divider />
        <Block label={t('you.language')} sub={t('you.languageSub')}>
          <Seg options={LANGS.map((l) => ({ label: l.label, value: l.id as Lang }))} value={p.lang ?? getLang()} onChange={(v) => set('lang', v)} />
        </Block>
        <Divider />
        {/* TRIAL, English only: try each look, then the winner stays and this row goes */}
        <Block label="Bidding layout, wide screens (trial)" sub="1: auction and your hand left, calls right. 2: your hand across the bottom. 3: one centred column, as on a phone. 4: auction left, calls and your hand right.">
          <Seg options={[1, 2, 3, 4].map((n) => ({ label: String(n), value: n }))} value={p.bidTrial ?? 1} onChange={(v) => set('bidTrial', v)} />
        </Block>
        <Block label="Your turn (trial)" sub="1: a pulsing green light and large words, and it names who is bidding while you wait. 2: a green dot and green words. 3: a small spaced label. 4: large headline type. 5: underlined in green. 6: no words, just Pass.">
          <Seg options={[1, 2, 3, 4, 5, 6].map((v) => ({ label: String(v), value: v }))} value={p.passTrial ?? 1} onChange={(v) => set('passTrial', v)} />
        </Block>
        <Divider />
        <Toggle label={t('you.redeal')} sub={t('you.redealSub')} value={!!p.redeal} onChange={(v) => set('redeal', v)} />
        <Divider />
        <Toggle label={t('you.undo')} sub={t('you.undoSub')} value={!!p.undo} onChange={(v) => set('undo', v)} />
        <Divider />
        <Block label={t('you.system')} sub={t('you.systemSub')}>
          <Seg options={[{ label: t('you.standardAmerican'), value: 'standard' as Progress['system'] }, { label: 'Acol', value: 'acol' as Progress['system'] }]} value={p.system} onChange={(v) => set('system', v)} />
        </Block>
        <Divider />
        {Platform.OS !== 'web' ? (
          <>
            <Toggle label={t('you.vibration')} sub={t('you.vibrationSub')} value={p.haptics} onChange={(v) => set('haptics', v)} />
            <Divider />
          </>
        ) : null}
        <Toggle label={t('you.showScore')} sub={t('you.showScoreSub')} value={p.showScore} onChange={(v) => set('showScore', v)} />
      </Card>

      <Section>{t('you.about')}</Section>
      <Card pad={0} style={[GROUP, { overflow: 'hidden' }]}>
        {[
          ...(openGlossary ? [{ label: t('you.terms'), onPress: openGlossary }] : []),
          { label: t('you.privacy'), onPress: () => Linking.openURL(`${SITE}/privacy`) },
          { label: t('you.support'), onPress: () => Linking.openURL(`${SITE}/support`) },
          { label: t('you.termsOfUse'), onPress: () => Linking.openURL(`${SITE}/terms`) },
        ].map((r, i) => (
          <LinkRow key={r.label} label={r.label} onPress={r.onPress} first={i === 0} />
        ))}
      </Card>
      <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, lineHeight: size.small * 1.45, marginTop: 12, marginHorizontal: 4 }}>
        {t('you.aboutText')}
      </Text>
      <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkFaint, marginTop: 6, marginHorizontal: 4 }}>{t('you.version')} {Constants.expoConfig?.version ?? '1.0.0'} {'·'} {'©'} 2026 JBI</Text>
      <Card pad={0} style={[GROUP, { marginTop: 24, overflow: 'hidden' }]}>
        <LinkRow label={t('you.reset')} onPress={() => confirm(t('you.resetConfirm'), reset)} first danger />
      </Card>
    </Screen>
  );
}
