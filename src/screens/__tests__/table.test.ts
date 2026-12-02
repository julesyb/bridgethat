import { fromScreen, onScreen, toScreen } from '../useTable';
import type { Seat } from '../../engine/cards';

const SEATS: Seat[] = ['N', 'E', 'S', 'W'];

describe('turning the table', () => {
  it('puts the viewer at the bottom and keeps the order clockwise', () => {
    expect(toScreen('S', 'S')).toBe('S');
    expect(toScreen('E', 'E')).toBe('S');
    // seen from East: South is on the left, North on the right, West across
    expect(toScreen('S', 'E')).toBe('W');
    expect(toScreen('N', 'E')).toBe('E');
    expect(toScreen('W', 'E')).toBe('N');
  });
  it('fromScreen undoes toScreen for every viewer', () => {
    for (const v of SEATS) for (const s of SEATS) expect(fromScreen(toScreen(s, v), v)).toBe(s);
  });
  it('re-keys a record by screen seat', () => {
    const r = onScreen({ N: 'n', E: 'e', S: 's', W: 'w' }, 'W');
    expect(r.S).toBe('w');
    expect(r.N).toBe('e');
  });
});
