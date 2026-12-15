/**
 * Suit symbols as text, never as emoji. The app's fonts have no ♠♥♦♣, so iOS falls back to a font that does,
 * and for these four that's the emoji font: big, glossy suits out of step with the words around them.
 * U+FE0E after a symbol asks for its plain text form. Anything that puts a suit on screen goes through here.
 */
import { SUIT_SYMBOL, STRAIN_SYMBOL, type Strain, type Suit } from '../engine/cards';

export const TEXT_GLYPH = '︎';

/** Every suit symbol in `s` marked for its text form (once; a symbol already marked is left as it is). */
export const textSuits = (s: string) => s.replace(/([♠♥♦♣])(?!︎)/g, `$1${TEXT_GLYPH}`);

export const SUIT_TEXT = Object.fromEntries(Object.entries(SUIT_SYMBOL).map(([k, v]) => [k, v + TEXT_GLYPH])) as Record<Suit, string>;
export const STRAIN_TEXT = Object.fromEntries(Object.entries(STRAIN_SYMBOL).map(([k, v]) => [k, k === 'NT' ? v : v + TEXT_GLYPH])) as Record<Strain, string>;
