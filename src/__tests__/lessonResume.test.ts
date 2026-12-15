// progress.tsx loads React Native storage; sessions only need its date helpers
vi.mock('../progress', () => ({
  today: () => '2026-12-12',
  dayOffset: () => '2026-12-12',
}));

import { lessonSession } from '../session';
import { units } from '../content/index';
import { makeRng } from '../engine/cards';
import type { Progress } from '../progress';

const fresh = { lessons: {}, unitTests: {}, items: {}, path: 'deep' } as unknown as Progress;

describe('a lesson left partway', () => {
  it('is saved as dealt and comes back the same, for every lesson', () => {
    for (const u of units)
      for (const l of u.lessons) {
        const s = lessonSession(fresh, l.id, makeRng(3));
        // the saved copy is plain data: nothing in it is lost on the way to storage and back
        const back = JSON.parse(JSON.stringify(s));
        expect(back, l.id).toEqual(s);
      }
  });
});
