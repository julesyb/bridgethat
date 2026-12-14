/**
 * Wrap any game screen in this: it switches the colours to the green board so game mode is unmistakable.
 * `dark` / `light`: the game screen in the player's chosen appearance, with the table drawn as a felt panel on it (see Felt).
 */
import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { board, dark as darkPalette, light as lightPalette, ThemeContext } from './theme';
import { useThemeColor } from './themeColor';

export function GameMode({ children, dark, light }: { children: ReactNode; dark?: boolean; light?: boolean }) {
  const pal = dark ? darkPalette : light ? lightPalette : board;
  useThemeColor(pal.bg);
  return (
    <ThemeContext.Provider value={pal}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {children}
    </ThemeContext.Provider>
  );
}
