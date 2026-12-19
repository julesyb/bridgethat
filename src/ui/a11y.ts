/**
 * Props that keep a decoration away from screen readers (VoiceOver, TalkBack and the browser's), children
 * included. For card backs, avatars and other art whose meaning is already said somewhere else.
 */
export const decorative = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
  'aria-hidden': true,
} as const;
