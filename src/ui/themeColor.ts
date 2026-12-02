/** Web only: tints the browser bar (meta theme-color, set in public/index.html) to match the screen. */
import { useEffect } from 'react';
import { Platform } from 'react-native';

export function useThemeColor(color: string) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const metas = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
    const before = metas.map((m) => m.content);
    metas.forEach((m) => (m.content = color));
    return () => metas.forEach((m, i) => (m.content = before[i]));
  }, [color]);
}
