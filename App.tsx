import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Linking, Platform, Pressable, Text, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts, Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold, Lexend_700Bold } from '@expo-google-fonts/lexend';
import { ThemeContext, dark, light, font, size, space, applyTextScale, useTheme } from './src/ui/theme';
import { ProgressProvider, useProgress } from './src/progress';
import { Home } from './src/screens/Home';
import type { NavIntent, Tab } from './src/nav';
import { Learn } from './src/screens/Learn';
import { Practice } from './src/screens/Practice';
import { Play } from './src/screens/Play';
import { Stats } from './src/screens/Stats';
import { Browse } from './src/screens/Browse';
import { Settings } from './src/screens/Settings';
import { Onboarding } from './src/screens/Onboarding';
import { Player, type SessionResult } from './src/screens/Player';
import { Results } from './src/screens/Results';
import { PlayHand, vulFor, type PlaySetup } from './src/screens/PlayHand';
import { parseChallenge, type Challenge } from './src/engine/challenge';
import type { Seat } from './src/engine/cards';
import { IconCards, IconHome, IconLearn, IconModes, IconPerson } from './src/ui/icons';
import { lessonSession, unitTestSession, testOutSession, placementSession, roundSession, dailySession, reviewSession, drillSession, type Session } from './src/session';
import { applyResult, type Outcome } from './src/outcome';

SplashScreen.preventAutoHideAsync().catch(() => {});

type Overlay =
  | { type: 'session'; session: Session; make: () => Session }
  | { type: 'results'; outcome: Outcome; make?: () => Session }
  | { type: 'play'; setup?: PlaySetup; people?: Seat[] }
  | { type: 'glossary' }
  | { type: 'settings' }
  | null;

const TABS: { id: Tab; label: string; Icon: typeof IconHome }[] = [
  { id: 'home', label: 'Home', Icon: IconHome },
  { id: 'learn', label: 'Learn', Icon: IconLearn },
  { id: 'practice', label: 'Practice', Icon: IconModes },
  { id: 'play', label: 'Play', Icon: IconCards },
  { id: 'me', label: 'Me', Icon: IconPerson },
];

function TabBar({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.line, paddingBottom: insets.bottom }}>
      <View style={{ flexDirection: 'row', maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>
        {TABS.map(({ id, label, Icon }) => {
          const on = id === tab;
          return (
            <Pressable key={id} onPress={() => setTab(id)} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on }} style={{ flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 8, minHeight: 60 }}>
              <View style={{ paddingHorizontal: 16, paddingVertical: 4, borderRadius: 999, backgroundColor: on ? c.primarySoft : 'transparent' }}>
                <Icon color={on ? c.primary : c.inkSoft} size={24} />
              </View>
              <Text style={{ fontFamily: on ? font.semibold : font.regular, fontSize: size.tiny - 1, color: on ? c.ink : c.inkSoft, marginTop: 3 }}>{label}</Text>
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

  const go = (a: NavIntent) => {
    switch (a.type) {
      case 'lesson':
        return start(() => lessonSession(p, a.id));
      case 'test':
        return start(() => unitTestSession(p, a.unitId));
      case 'testOut':
        return start(() => testOutSession(p, a.unitId));
      case 'review':
        return start(() => reviewSession(p));
      case 'round':
        return start(() => roundSession(p, a.count, a.diff));
      case 'daily':
        return start(() => dailySession(p));
      case 'drill':
        return start(() => drillSession(a.drill));
      case 'play':
        return setOverlay({ type: 'play' });
      case 'tab':
        return setTab(a.tab);
    }
  };

  const openChallenge = useCallback((ch: Challenge) => setOverlay({ type: 'play', setup: { deal: ch.deal, level: ch.level, strain: ch.strain, vul: vulFor(ch.deal), challenge: ch } }), []);

  // Challenge links: bridgethat.app/c/... opens the app (or the web app) straight into that deal.
  useEffect(() => {
    const handle = (url?: string | null) => {
      const ch = url ? parseChallenge(url) : null;
      if (ch) openChallenge(ch);
    };
    if (Platform.OS === 'web') handle(typeof window !== 'undefined' ? window.location.href : null);
    else Linking.getInitialURL().then(handle).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => handle(e.url));
    return () => sub.remove();
  }, [openChallenge]);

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
  if (overlay?.type === 'play') return <PlayHand key={JSON.stringify(overlay.people ?? [])} initial={overlay.setup} people={overlay.people} onExit={() => setOverlay(null)} />;
  if (overlay?.type === 'glossary') return <Browse onBack={() => setOverlay(null)} openLesson={(id) => start(() => lessonSession(p, id))} />;
  if (overlay?.type === 'settings') return <Settings onBack={() => setOverlay(null)} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {tab === 'home' && <Home go={go} />}
      {tab === 'learn' && <Learn go={go} />}
      {tab === 'practice' && <Practice go={go} />}
      {tab === 'play' && <Play onComputer={() => setOverlay({ type: 'play' })} onPassAndPlay={(people) => setOverlay({ type: 'play', people })} onChallenge={openChallenge} />}
      {tab === 'me' && <Stats openGlossary={() => setOverlay({ type: 'glossary' })} openSettings={() => setOverlay({ type: 'settings' })} />}
      <TabBar tab={tab} setTab={setTab} />
    </View>
  );
}

function Themed() {
  const { p, ready } = useProgress();
  const scheme = useColorScheme();
  const isDark = p.theme === 'dark' || (p.theme === 'system' && scheme === 'dark');
  const scale = p.textScale ?? 1;
  // A new palette object whenever colors or text size change re-renders every themed component, which re-reads `size`.
  const palette = useMemo(() => {
    applyTextScale(scale);
    return { ...(isDark ? dark : light) };
  }, [isDark, scale]);
  const [fontsLoaded] = useFonts({ Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold, Lexend_700Bold });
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
