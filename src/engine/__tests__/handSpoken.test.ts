import { describe, expect, it } from 'vitest';
import { handSpoken, parseHand } from '../cards';
import { setLang } from '../../i18n';

describe('handSpoken', () => {
  it('reads a hand suit by suit, in words, skipping a void', () => {
    setLang('en');
    expect(handSpoken(parseHand('AK4.Q2..J1098765'))).toBe('spades: ace, king, 4; hearts: queen, 2; clubs: jack, 10, 9, 8, 7, 6, 5');
  });
});
