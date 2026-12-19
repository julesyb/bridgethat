import { describe, expect, it } from 'vitest';
import { routeLink } from '../linkRoute';
import { challengeUrl } from '../engine/challenge';
import { dealHands, makeRng } from '../engine/cards';

const challenge = challengeUrl({ deal: dealHands(makeRng(1)), level: 4, strain: 'S', tricks: 10 });

describe('routeLink', () => {
  it('opens a table or a challenge when nothing live is open', () => {
    expect(routeLink('https://bridgethat.app/r/123456', null)).toEqual({ to: 'room', code: '123456' });
    expect(routeLink(challenge, null).to).toBe('challenge');
  });

  it('ignores links the app has nothing to do with', () => {
    expect(routeLink('https://bridgethat.app/privacy', null).to).toBe('none');
    expect(routeLink('https://bridgethat.app/r/1234567', null).to).toBe('none');
    expect(routeLink(null, null).to).toBe('none');
  });

  it('never takes a live table away on its own', () => {
    expect(routeLink('https://bridgethat.app/r/123456', '123456').to).toBe('none');
    expect(routeLink('https://bridgethat.app/r/654321', '123456').to).toBe('hold');
    expect(routeLink(challenge, '123456').to).toBe('hold');
    expect(routeLink('https://bridgethat.app/terms', '123456').to).toBe('none');
  });

  it('goes ahead once the table has been left', () => {
    expect(routeLink('https://bridgethat.app/r/654321', '123456', true)).toEqual({ to: 'room', code: '654321' });
  });
});
