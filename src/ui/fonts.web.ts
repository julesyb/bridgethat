/**
 * On the web the faces come from public/index.html: @font-face rules for small woff2 files in
 * public/assets/fonts, preloaded so they download alongside the app's JavaScript.
 * Here we only wait for them to be ready, so the first screen doesn't flash in the system font.
 */
import { useEffect, useState } from 'react';

const FACES = ['Inter_400Regular', 'Inter_500Medium', 'Inter_600SemiBold', 'InterTight_600SemiBold'];

/** [loaded, error], like expo-font's useFonts */
export function useAppFonts(): [boolean, Error | null] {
  const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
  const [state, setState] = useState<[boolean, Error | null]>([!fonts, null]);
  useEffect(() => {
    if (!fonts) return;
    let live = true;
    Promise.all(FACES.map((f) => fonts.load(`16px ${f}`)))
      .then(() => live && setState([true, null]))
      .catch((e: unknown) => live && setState([false, e instanceof Error ? e : new Error(String(e))]));
    return () => {
      live = false;
    };
  }, [fonts]);
  return state;
}
