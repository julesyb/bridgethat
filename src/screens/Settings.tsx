import { Avatar, AvatarPicker } from '../ui/Avatar';
import { useState, type ReactNode } from 'react';
import { Alert, Linking, Platform, Pressable, Switch, Text, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { Screen } from '../ui/Screen';
import { Card, Divider, Eyebrow, Seg } from '../ui/kit';
import { font, radius, size, useTheme } from '../ui/theme';
import { TEXT_SCALES, useProgress, type ThemePref, type Progress } from '../progress';
import { LANGS, getLang, t, type Lang } from '../i18n';

import { SITE } from '../site';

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
  } else Alert.alert(t('you.sure'), msg, [{ text: t('you.cancel'), style: 'cancel' }, { text: t('you.yes'), style: 'destructive', onPress: yes }]);
}

export function Settings({ onBack, openGlossary }: { onBack: () => void; openGlossary?: () => void }) {
  const c = useTheme();
  const { p, update, reset } = useProgress();
  const set = <K extends keyof Progress>(k: K, v: Progress[K]) => update((x) => ({ ...x, [k]: v }));
  const [picking, setPicking] = useState(false);
  return (
    <Screen title={t('you.title')} onBack={onBack}>
      {/* your games, in four numbers */}
      <Eyebrow>{t('you.games')}</Eyebrow>
      <Card pad={0}>
        <View style={{ flexDirection: 'row' }}>
          {([
            [t('you.played'), p.record.won + p.record.lost + p.record.tied],
            [t('you.won'), p.record.won],
            [t('you.lost'), p.record.lost],
            [t('you.contractsMade'), p.hands.made],
          ] as [string, number][]).map(([label, n], i) => (
            <View key={label} style={{ flex: 1, alignItems: 'center', paddingVertical: 16, paddingHorizontal: 4, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
              <Text style={{ fontFamily: font.number, fontSize: size.title, color: c.ink }}>{n}</Text>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, textAlign: 'center' }}>{label}</Text>
            </View>
          ))}
        </View>
      </Card>
      <Eyebrow>{t('you.nameAvatar')}</Eyebrow>
      <Card pad={16}>
        {picking ? (
          <AvatarPicker value={p.avatar} onChange={(v) => { set('avatar', v); setPicking(false); }} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Pressable onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={t('you.changeAvatar')}>
              <Avatar seed={p.avatar} size={64} />
            </Pressable>
            <TextInput
              value={p.name}
              onChangeText={(v) => set('name', v.slice(0, 20))}
              placeholder={t('friends.yourName')}
              placeholderTextColor={c.inkFaint}
              accessibilityLabel={t('friends.yourName')}
              autoComplete="name"
              maxLength={20}
              style={{ flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.button, borderWidth: 1, borderColor: c.lineControl, backgroundColor: c.surface, color: c.ink, fontFamily: font.medium, fontSize: size.body }}
            />
          </View>
        )}
      </Card>
      <Eyebrow>{t('you.comfort')}</Eyebrow>
      <Card pad={16}>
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
        <Block label={t('you.game')} sub={t('you.gameSub')}>
          <Seg options={[{ label: t('game.chicago'), value: 'chicago' as const }, { label: t('game.single'), value: 'single' as const }]} value={p.game ?? 'chicago'} onChange={(v) => set('game', v)} />
        </Block>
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

      {openGlossary ? (
        <Pressable onPress={openGlossary} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center', marginTop: 8 }}>
          <Text style={{ fontFamily: font.medium, color: c.primary, fontSize: size.body }}>{t('you.terms')} {'\u203a'}</Text>
        </Pressable>
      ) : null}
      <Eyebrow>{t('you.about')}</Eyebrow>
      <Card pad={16}>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.ink, lineHeight: size.body * 1.45 }}>
          {t('you.aboutText')}
        </Text>
        {[
          [t('you.privacy'), '/privacy'],
          [t('you.support'), '/support'],
          [t('you.termsOfUse'), '/terms'],
        ].map(([l, path]) => (
          <Pressable key={path} onPress={() => Linking.openURL(`${SITE}${path}`)} style={{ paddingVertical: 12, minHeight: 48 }}>
            <Text style={{ fontFamily: font.medium, color: c.primary, fontSize: size.body }}>{l}</Text>
          </Pressable>
        ))}
        <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft, marginTop: 4 }}>{t('you.version')} {Constants.expoConfig?.version ?? '1.0.0'} {'·'} {'©'} 2026 JBI</Text>
      </Card>
      <Pressable onPress={() => confirm(t('you.resetConfirm'), reset)} style={{ alignSelf: 'center', padding: 16, marginTop: 10, minHeight: 48 }}>
        <Text style={{ fontFamily: font.medium, color: c.bad, fontSize: size.body }}>{t('you.reset')}</Text>
      </Pressable>
    </Screen>
  );
}
