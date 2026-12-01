/** Wrap any game screen in this: it switches the colours to the blue board so game mode is unmistakable. */
import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { board, ThemeContext } from './theme';

export function GameMode({ children }: { children: ReactNode }) {
  return (
    <ThemeContext.Provider value={board}>
      <StatusBar style="dark" />
      {children}
    </ThemeContext.Provider>
  );
}
