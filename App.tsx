import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, Text, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts, LibreBaskerville_400Regular, LibreBaskerville_400Regular_Italic, LibreBaskerville_700Bold } from '@expo-google-fonts/libre-baskerville';
import { Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold, Barlow_700Bold } from '@expo-google-fonts/barlow';
import { ThemeContext, dark, light, font, useTheme } from './src/ui/theme';
import { ProgressProvider, useProgress } from './src/progress';
import { Home, type HomeAction } from './src/screens/Home';
import { Learn } from './src/screens/Learn';
import { Modes, type ModeAction } from './src/screens/Modes';
import { Stats } from './src/screens/Stats';
import { Browse } from './src/screens/Browse';
import { Settings } from './src/screens/Settings';
import { Onboarding } from './src/screens/Onboarding';
import { Player, type SessionResult } from './src/screens/Player';
import { Results } from './src/screens/Results';
import { PlayHand } from './src/screens/PlayHand';
import { IconBrowse, IconHome, IconLearn, IconModes, IconSettings, IconStats } from './src/ui/icons';
import { lessonSession, unitTestSession, testOutSession, placementSession, roundSession, dailySession, reviewSession, drillSession, type Session } from './src/session';
import { applyResult, type Outcome } from './src/outcome';

SplashScreen.preventAutoHideAsync().catch(() => {});

type Tab = 'home' | 'learn' | 'modes' | 'stats' | 'browse' | 'settings';
type Overlay =
  | { type: 'session'; session: Session; make: () => Session }
  | { type: 'results'; outcome: Outcome; make?: () => Session }
  | { type: 'play' }
  | null;

const TABS: { id: Tab; label: string; Icon: typeof IconHome }[] = [
  { id: 'home', label: 'Home', Icon: IconHome },
  { id: 'learn', label: 'Learn', Icon: IconLearn },
  { id: 'modes', label: 'Modes', Icon: IconModes },
  { id: 'stats', label: 'Stats', Icon: IconStats },
  { id: 'browse', label: 'Browse', Icon: IconBrowse },
  { id: 'settings', label: 'Settings', Icon: IconSettings },
];

function TabBar({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.line, paddingBottom: insets.bottom }}>
      <View style={{ flexDirection: 'row', maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        {TABS.map(({ id, label, Icon }) => {
          const on = id === tab;
          return (
            <Pressable key={id} onPress={() => setTab(id)} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on }} style={{ flex: 1, alignItems: 'center', paddingTop: 10, paddingBottom: 10 }}>
              {on ? <View style={{ position: 'absolute', top: 0, width: 30, height: 3, borderRadius: 2, backgroundColor: c.gold }} /> : null}
              <Icon color={on ? c.ink : c.muted} size={23} />
              <Text style={{ fontFamily: on ? font.bold : font.semibold, fontSize: 10.5, letterSpacing: 0.8, textTransform: 'uppercase', color: on ? c.ink : c.muted, marginTop: 3 }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Main() {
  const c = useTheme();
  const { p, update } = useProgress();
  const [tab, setTab] = useState<Tab>('home');
  const [overlay, setOverlay] = useState<Overlay>(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (overlay) {
        setOverlay(null);
        return true;
      }
      if (tab !== 'home') {
        setTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [overlay, tab]);

  const start = useCallback((make: () => Session) => {
    const s = make();
    if (!s.items.length) return;
    setOverlay({ type: 'session', session: s, make });
  }, []);

  const onHome = (a: HomeAction) => {
    if (a.type === 'lesson') start(() => lessonSession(p, a.id));
    else if (a.type === 'test') start(() => unitTestSession(p, a.unitId));
    else if (a.type === 'testOut') start(() => testOutSession(p, a.unitId));
    else if (a.type === 'review') start(() => reviewSession(p));
    else if (a.type === 'round') start(() => roundSession(p, a.count, a.diff));
    else if (a.type === 'daily') start(() => dailySession(p));
    else if (a.type === 'tab') setTab(a.tab as Tab);
  };
  const onMode = (a: ModeAction) => {
    if (a.type === 'play') setOverlay({ type: 'play' });
    else if (a.type === 'daily') start(() => dailySession(p));
    else if (a.type === 'review') start(() => reviewSession(p));
    else start(() => drillSession(a.drill));
  };

  useEffect(() => {
    if (p.onboarded && p.placement === 'pending' && !overlay) start(() => placementSession());
  }, [p.onboarded, p.placement]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (session: Session, make: () => Session, r: SessionResult) => {
    const { p: np, outcome } = applyResult(p, session, r);
    update(() => (session.kind === 'placement' ? { ...np, placement: 'done' } : np));
    setOverlay({ type: 'results', outcome, make: outcome.passed === false ? make : undefined });
  };

  if (!p.onboarded) return <Onboarding />;

  if (overlay?.type === 'session')
    return <Player key={overlay.session.title + overlay.session.items.length} session={overlay.session} onExit={(partial) => (overlay.session.kind === 'placement' ? finish(overlay.session, overlay.make, partial) : setOverlay(null))} onDone={(r) => finish(overlay.session, overlay.make, r)} />;
  if (overlay?.type === 'results')
    return <Results o={overlay.outcome} onContinue={() => setOverlay(null)} onRetry={overlay.make ? () => start(overlay.make!) : undefined} />;
  if (overlay?.type === 'play') return <PlayHand onExit={() => setOverlay(null)} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {tab === 'home' && <Home go={onHome} />}
      {tab === 'learn' && <Learn go={onHome} />}
      {tab === 'modes' && <Modes go={onMode} />}
      {tab === 'stats' && <Stats />}
      {tab === 'browse' && <Browse openLesson={(id) => start(() => lessonSession(p, id))} />}
      {tab === 'settings' && <Settings />}
      <TabBar tab={tab} setTab={setTab} />
    </View>
  );
}

function Themed() {
  const { p, ready } = useProgress();
  const scheme = useColorScheme();
  const isDark = p.theme === 'dark' || (p.theme === 'system' && scheme === 'dark');
  const palette = useMemo(() => (isDark ? dark : light), [isDark]);
  const [fontsLoaded] = useFonts({
    LibreBaskerville_400Regular,
    LibreBaskerville_400Regular_Italic,
    LibreBaskerville_700Bold,
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    Barlow_700Bold,
  });
  const show = fontsLoaded && ready;
  useEffect(() => {
    if (show) SplashScreen.hideAsync().catch(() => {});
  }, [show]);
  if (!show) return <View style={{ flex: 1, backgroundColor: palette.bg }} />;
  return (
    <ThemeContext.Provider value={palette}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Main />
    </ThemeContext.Provider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ProgressProvider>
        <Themed />
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
