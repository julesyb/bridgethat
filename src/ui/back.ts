/**
 * The back button: Android's hardware back, and the browser's back on the web.
 * Every on-screen way out (a header's back arrow or close, the Home button at a table, a review's Back, a
 * "keep playing" on a leave card) registers itself with useBack. Back then does exactly what that button does,
 * so leaving a lesson, a hand or a live table always goes through the same checks and confirmations.
 * The most recently shown one wins: a card over a table, a review over a result.
 */
import { useEffect, useRef } from 'react';

type Entry = { run: () => void };
const stack: Entry[] = [];

/** Make `handler` what the back button does while this component is on screen. Pass nothing to opt out. */
export function useBack(handler: (() => void) | null | undefined | false) {
  const latest = useRef(handler);
  latest.current = handler;
  const on = !!handler;
  useEffect(() => {
    if (!on) return;
    const entry: Entry = { run: () => latest.current && latest.current() };
    stack.push(entry);
    return () => {
      const i = stack.lastIndexOf(entry);
      if (i >= 0) stack.splice(i, 1);
    };
  }, [on]);
}

/** Do what the screen's own back would do. False when nothing on screen has a way back (the home screen). */
export function goBack(): boolean {
  const top = stack[stack.length - 1];
  if (!top) return false;
  top.run();
  return true;
}

/** How many ways back are on screen (for tests). */
export const backDepth = () => stack.length;
