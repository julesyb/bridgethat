import { describe, expect, it } from 'vitest';
import { units } from './index';
import { glossary } from './glossary';
import { collectText } from './localize';
import { applyContentLang } from './lang';
import fr from '../i18n/content/fr';

describe('lessons in French', () => {
  const english = [...collectText(units), ...collectText(glossary)];
  it('every lesson and glossary sentence has a French version', () => {
    const missing = english.filter((s) => !fr[s]);
    expect(missing.slice(0, 5)).toEqual([]);
  });
  it('keeps bold markers and has no em dashes', () => {
    for (const s of english) {
      const f = fr[s];
      expect((f.match(/\*\*/g) ?? []).length, s).toBe((s.match(/\*\*/g) ?? []).length);
      expect(f.includes('—'), s).toBe(false);
    }
  });
  it('switches to French and back to the exact English', async () => {
    const before = JSON.stringify(units[3].lessons[0]);
    await applyContentLang('fr');
    expect(JSON.stringify(units[3].lessons[0])).not.toBe(before);
    await applyContentLang('en');
    expect(JSON.stringify(units[3].lessons[0])).toBe(before);
  });
});
