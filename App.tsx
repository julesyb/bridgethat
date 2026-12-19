import { routeLink } from './src/linkRoute';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppFonts } from './src/ui/fonts';
import { FadeIn } from './src/ui/motion';
import { ErrorBoundary } from './src/ui/ErrorBoundary';
import { GameMode } from './src/ui/GameMode';
import { useLayout } from './src/ui/layout';
import { useThemeColor } from './src/ui/themeColor';
import { AppThemeContext, ThemeContext, dark, light, applyTextScale, useTheme } from './src/ui/theme';
import { ProgressProvider, useProgress } from './src/progress';
import { deviceLang, setLang } from './src/i18n';
import { applyContentLang } from './src/content/lang';
import { Home } from './src/screens/Home';
import type { NavIntent, Page } from './src/nav';
import { Learn } from './src/screens/Learn';
import { PlayMenu } from './src/screens/PlayMenu';
import { ComputerLevel } from './src/screens/ComputerLevel';
import { HandReview } from './src/screens/HandReview';
import { Friends } from './src/screens/Friends';
import { loadRoom, type SavedRoom } from './src/net/saved';
// from seating, not room: room pulls in the realtime client, which loads only when a live table opens
import { newRoomCode } from './src/net/seating';
import { goBack } from './src/ui/back';
import { clearHand, loadHand, type SavedHand } from './src/savedHand';
import { Browse } from './src/screens/Browse';
import { Settings } from './src/screens/Settings';
import { Player, type SessionResult } from './src/screens/Player';
import { Results } from './src/screens/Results';
import { PlayHand } from './src/screens/PlayHand';
import { challengeSetup, dailySetup, type PlaySetup } from './src/engine/setup';
import type { Level } from './src/engine/robots';
import { today } from './src/progress';
import { type Challenge } from './src/engine/challenge';
import { lessonSession, unitTestSession, testOutSession, roundSession, reviewSession, drillSession, type Session } from './src/session';
import { applyResult, type Outcome } from './src/outcome';

// Live tables pull in the realtime client, so on web that code is its own chunk, fetched only when a room opens.
// A new version of the app replaces that chunk, so a page left open from before can no longer fetch it:
// reload once to pick up the new version instead of showing the error screen.
const RoomScreen = lazy(() =>
  import('./src/screens/RoomScreen')
    .then((m) => {
      if (Platform.OS === 'web' && typeof sessionStorage !== 'undefined') sessionStorage.removeItem('reloadedForRoom');
      return { default: m.RoomScreen };
    })
    .catch((e) => {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof sessionStorage !== 'undefined' && !sessionStorage.getItem('reloadedForRoom')) {
        sessionStorage.setItem('reloadedForRoom', '1');
        window.location.reload();
        // never settles: the page is on its way out
        return new Promise<{ default: typeof import('./src/screens/RoomScreen').RoomScreen }>(() => {});
      }
      throw e;
    }),
);

SplashScreen.preventAutoHideAsync().catch(() => {});

type Overlay =
  | { type: 'session'; session: Session; make: () => Session; resume?: { at: number; answers: { key?: string; correct: boolean }[] } }
  | { type: 'results'; outcome: Outcome; make?: () => Session }
  | { type: 'play'; setup?: PlaySetup; level?: Level; coached?: boolean; resume?: SavedHand }
  | { type: 'room'; code: string; host: boolean; name: string; expect?: number; resume?: SavedRoom }
  | { type: 'glossary' }
  | { type: 'settings' }
  | { type: 'handReview'; index: number }
  | null;

function Main() {
  const c = useTheme();
  const { p, update } = useProgress();
  const [page, setPage] = useState<Page>('home');
  /** a game PIN from a shared link, for someone who hasn't told us their name yet */
  const [linkPin, setLinkPin] = useState<string | undefined>();
  const [overlay, setOverlay] = useState<Overlay>(null);
  const overlayRef = useRef<Overlay>(null);
  overlayRef.current = overlay;
  /** a link that arrived while at a live table: the table asks before leaving for it */
  const [heldLink, setHeldLink] = useState<string | null>(null);
  const openLink = useRef<(url: string, force?: boolean) => void>(() => {});
  const nameRef = useRef(p.name);
  nameRef.current = p.name;
  /** an unfinished hand against the computer, read again each time a screen closes */
  const [savedHand, setSavedHand] = useState<SavedHand | null>(null);
  useEffect(() => {
    if (!overlay) loadHand().then(setSavedHand);
  }, [overlay]);

  // Back (Android's button, the browser's back) does what the screen's own way out does: closing a lesson keeps
  // your place, leaving a table asks first, a review goes back to the result. Only screens without one fall back here.
  const back = useRef<() => boolean>(() => false);
  back.current = () => {
    if (goBack()) return true;
    if (overlay) {
      setOverlay(null);
      return true;
    }
    if (page !== 'home') {
      setPage('home');
      return true;
    }
    return false;
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => back.current());
    return () => sub.remove();
  }, []);
  useEffect(() => {
    // the web: one spare history entry catches the browser's back, so it steps back in the app instead of leaving
    // the site mid-lesson. On the home screen, with nowhere to go back to in the app, back leaves as usual.
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.history?.pushState) return;
    const arm = () => window.history.pushState({ bridgeThat: true }, '');
    arm();
    const onPop = () => (back.current() ? arm() : window.history.back());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const start = useCallback((make: () => Session) => {
    const s = make();
    if (!s.items.length) return;
    setOverlay({ type: 'session', session: s, make });
  }, []);

  const go = (a: NavIntent) => {
    switch (a.type) {
      case 'lesson': {
        // a lesson you left partway picks up at the step you were on, with the same hands and questions
        const spot = p.lessonSpot;
        if (spot && spot.lessonId === a.id && spot.at > 0 && spot.at < spot.session.items.length)
          return setOverlay({ type: 'session', session: spot.session, make: () => lessonSession(p, a.id), resume: { at: spot.at, answers: spot.answers } });
        return start(() => lessonSession(p, a.id));
      }
      case 'test':
        return start(() => unitTestSession(p, a.unitId));
      case 'testOut':
        return start(() => testOutSession(p, a.unitId));
      case 'review':
        return start(() => reviewSession(p));
      case 'round':
        return start(() => roundSession(p, a.count, a.diff));
      case 'drill':
        return start(() => drillSession(a.drill));
      case 'play':
        return setOverlay({ type: 'play', level: a.level, coached: a.coached, setup: a.daily ? dailySetup(today()) : undefined });
      case 'computer':
        // an unfinished game is offered first on the level screen; picking a level starts a new one
        return setPage('computer');
      case 'handReview':
        return setOverlay({ type: 'handReview', index: a.index });
      case 'playMenu':
        return setPage('play');
      case 'learn':
      case 'friends':
      case 'me':
        return setPage(a.type);
    }
  };

  const openChallenge = useCallback((ch: Challenge) => setOverlay({ type: 'play', setup: challengeSetup(ch) }), []);

  // Challenge links: bridgethat.app/c/... opens the app (or the web app) straight into that deal.
  useEffect(() => {
    const handle = (url?: string | null, force = false) => {
      const at = overlayRef.current;
      const r = routeLink(url, at?.type === 'room' ? at.code : null, force);
      if (r.to === 'hold') return setHeldLink(url!);
      if (r.to === 'room') {
        if (nameRef.current) return setOverlay({ type: 'room', code: r.code, host: false, name: nameRef.current });
        setLinkPin(r.code);
        return setPage('friends');
      }
      if (r.to === 'challenge') openChallenge(r.challenge);
    };
    openLink.current = handle;
    // a live table this tab (or app) was sitting at before a reload comes back first, in the same seat
    const first = (url?: string | null) =>
      loadRoom().then((saved) => {
        const pin = url?.match(/\/r\/(\d{6})/)?.[1];
        if (saved && (!pin || pin === saved.code)) setOverlay({ type: 'room', code: saved.code, host: saved.host, name: saved.name, expect: saved.expect, resume: saved });
        else handle(url);
      });
    if (Platform.OS === 'web') first(typeof window !== 'undefined' ? window.location.href : null);
    else Linking.getInitialURL().then(first).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => handle(e.url));
    return () => sub.remove();
  }, [openChallenge]);

  const home = () => setPage('home');

  const finish = (session: Session, make: () => Session, r: SessionResult) => {
    const { p: np, outcome } = applyResult(p, session, r);
    // a finished lesson starts from the top next time
    const spot = session.kind === 'lesson' && np.lessonSpot?.lessonId === session.lessonId ? { lessonSpot: undefined } : null;
    update(() => (session.kind === 'placement' ? { ...np, ...spot, placement: 'done' } : { ...np, ...spot }));
    setOverlay({ type: 'results', outcome, make: outcome.passed === false ? make : undefined });
  };


  const screen = (() => {
    if (overlay?.type === 'session')
      return <Player key={overlay.session.title + overlay.session.items.length} session={overlay.session} resume={overlay.resume} onStep={overlay.session.kind === 'lesson' && overlay.session.lessonId ? (at, answers) => {
        const s = overlay.session;
        update((x) => ({ ...x, lessonSpot: { lessonId: s.lessonId!, session: s, at, answers } }));
      } : undefined} onExit={(partial) => (overlay.session.kind === 'placement' ? finish(overlay.session, overlay.make, partial) : setOverlay(null))} onDone={(r) => finish(overlay.session, overlay.make, r)} />;
    if (overlay?.type === 'results') return <Results o={overlay.outcome} onContinue={() => setOverlay(null)} onRetry={overlay.make ? () => start(overlay.make!) : undefined} />;
    if (overlay?.type === 'play')
      return (
        <GameMode dark={c.dark} light={!c.dark}>
          <PlayHand initial={overlay.setup} level={overlay.level} coached={overlay.coached} resume={overlay.resume} onExit={() => { setOverlay(null); setPage('home'); }} />
        </GameMode>
      );
    if (overlay?.type === 'room')
      return (
        <GameMode dark={c.dark} light={!c.dark}>
          <Suspense fallback={<View style={{ flex: 1, backgroundColor: c.bg }} />}>
            <RoomScreen
              key={overlay.code}
              code={overlay.code}
              host={overlay.host}
              name={overlay.name}
              expect={overlay.expect}
              resume={overlay.resume}
              appTheme={c}
              onExit={() => setOverlay(null)}
              link={heldLink}
              onLink={(leave) => {
                const url = heldLink;
                setHeldLink(null);
                if (leave && url) openLink.current(url, true);
              }}
              // someone is already hosting at this code: a new table moves to a fresh one before anyone is invited
              onCodeTaken={() => setOverlay((o) => (o?.type === 'room' && o.host && !o.resume ? { ...o, code: newRoomCode() } : o))}
            />
          </Suspense>
        </GameMode>
      );
    if (overlay?.type === 'glossary') return <Browse onBack={() => setOverlay(null)} openLesson={(id) => start(() => lessonSession(p, id))} />;
    if (overlay?.type === 'settings') return <Settings onBack={() => setOverlay(null)} openGlossary={() => setOverlay({ type: 'glossary' })} />;
    if (overlay?.type === 'handReview' && p.handLog?.[overlay.index]) return <HandReview hand={p.handLog[overlay.index]} onBack={() => setOverlay(null)} />;
    return null;
  })();
  // every screen change fades in, so moving around never snaps or blinks
  if (screen)
    return (
      <FadeIn key={overlay!.type} style={{ flex: 1, backgroundColor: c.bg }}>
        {screen}
      </FadeIn>
    );

  return (
    <FadeIn key={page} style={{ flex: 1, backgroundColor: c.bg }}>
      {page === 'home' && <Home go={go} saved={savedHand} onResume={() => savedHand && setOverlay({ type: 'play', resume: savedHand })} />}
      {page === 'learn' && <Learn go={go} onBack={home} />}
      {page === 'play' && <PlayMenu go={go} onBack={home} />}
      {page === 'computer' && (
        <ComputerLevel
          onBack={() => setPage('play')}
          saved={savedHand}
          onContinue={() => savedHand && setOverlay({ type: 'play', resume: savedHand })}
          onPick={(level) => {
            clearHand();
            setSavedHand(null);
            setOverlay({ type: 'play', level });
          }}
        />
      )}
      {page === 'friends' && <Friends pin={linkPin} onBack={() => setPage('play')} onRoom={(code, host, name, expect) => setOverlay({ type: 'room', code, host, name, expect })} />}
      {page === 'me' && <Settings onBack={home} openGlossary={() => setOverlay({ type: 'glossary' })} />}
    </FadeIn>
  );
}

function Themed() {
  const { p, ready } = useProgress();
  const scheme = useColorScheme();
  const isDark = p.theme === 'dark' || (p.theme === 'system' && scheme === 'dark');
  // tablets and desktops get a step larger text on top of the player's own text-size setting
  const { big, huge } = useLayout();
  const scale = (p.textScale ?? 1) * (huge ? 1.35 : big ? 1.2 : 1);
  const lang = p.lang ?? deviceLang();
  // lessons and glossary follow the language too; the French text is fetched the first time it's needed
  const [contentLang, setContentLang] = useState('en');
  useEffect(() => {
    let live = true;
    applyContentLang(lang)
      .then(() => live && setContentLang(lang))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [lang]);
  // A new palette object whenever colors, text size or language change re-renders every themed component, which re-reads `size` and t().
  const palette = useMemo(() => {
    applyTextScale(scale);
    setLang(lang);
    return { ...(isDark ? dark : light) };
  }, [isDark, scale, lang, contentLang]);
  useThemeColor(palette.bg);
  const [fontsLoaded, fontError] = useAppFonts();
  // never hold the app on a blank screen for fonts: after a few seconds, or on an error, go on with the system font
  const [fontWait, setFontWait] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setFontWait(false), 3000);
    return () => clearTimeout(t);
  }, []);
  const show = (fontsLoaded || !!fontError || !fontWait) && ready;
  useEffect(() => {
    if (show) SplashScreen.hideAsync().catch(() => {});
  }, [show]);
  if (!show) return <View style={{ flex: 1, backgroundColor: palette.bg }} />;
  return (
    <AppThemeContext.Provider value={palette}>
    <ThemeContext.Provider value={palette}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Main />
    </ThemeContext.Provider>
    </AppThemeContext.Provider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ProgressProvider>
        <ErrorBoundary>
          <Themed />
        </ErrorBoundary>
      </ProgressProvider>
    </SafeAreaProvider>
  );
}
