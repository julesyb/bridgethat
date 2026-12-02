import { describe, expect, it } from 'vitest';
import { en } from './en';
import { fr } from './fr';
import { t, setLang } from './index';

describe('translations', () => {
  it('fills slots and falls back to English', () => {
    setLang('fr');
    expect(t('play.down', { n: 2 })).toBe('Chute de 2');
    setLang('en');
    expect(t('play.down', { n: 2 })).toBe('Down 2');
  });
  it('French covers every English key and keeps the same slots', () => {
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect(fr[k], k).toBeTruthy();
      const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
      expect(slots(fr[k]!), k).toBe(slots(en[k]));
    }
  });
  it('no em dashes in any language', () => {
    for (const s of [...Object.values(en), ...Object.values(fr)]) expect(s.includes('—')).toBe(false);
  });
});
