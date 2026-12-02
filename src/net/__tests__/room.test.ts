import { assignSeats, isRoomCode, newRoomCode, seatPlayers, type Player } from '../seating';
import { parseSavedRoom, ROOM_TTL_MS } from '../savedRoom';

const player = (id: string, host: boolean, t: number): Player => ({ id, name: id, host, joinedAt: t });

describe('live rooms', () => {
  it('makes 6-digit codes', () => {
    for (let i = 0; i < 50; i++) expect(isRoomCode(newRoomCode())).toBe(true);
    expect(isRoomCode('12345')).toBe(false);
    expect(isRoomCode('12a456')).toBe(false);
  });
  it("seats the host South and friends in the defenders' seats first, in arrival order", () => {
    const seats = seatPlayers([player('c', false, 3), player('h', true, 1), player('a', false, 2), player('d', false, 4), player('e', false, 5)]);
    expect(seats.S?.id).toBe('h');
    expect(seats.W?.id).toBe('a');
    expect(seats.E?.id).toBe('c');
    expect(seats.N?.id).toBe('d'); // a fourth friend sits North; anyone after that waits
  });
  it('keeps guests in their seats from hand to hand, and never seats a guest South', () => {
    const h = player('h', true, 1);
    const first = assignSeats(null, [h, player('a', false, 2), player('b', false, 3)]);
    expect([first.S?.id, first.W?.id, first.E?.id, first.N]).toEqual(['h', 'a', 'b', null]);
    // a leaves; b stays East, a newcomer takes the free seat
    const next = assignSeats(first, [h, player('b', false, 3), player('c', false, 4)]);
    expect([next.W?.id, next.E?.id]).toEqual(['c', 'b']);
    // a guest asking for South (or anything taken) is seated elsewhere
    const odd = assignSeats(null, [h, { ...player('x', false, 2), seat: 'S' }]);
    expect(odd.S?.id).toBe('h');
    expect(odd.W?.id).toBe('x');
  });
  it('gives a returning guest the seat they had when it is free', () => {
    const h = player('h', true, 1);
    const seats = assignSeats(null, [h, player('a', false, 2), { ...player('b', false, 3), seat: 'N' }]);
    expect(seats.N?.id).toBe('b');
    expect(seats.W?.id).toBe('a');
  });
});

describe('saved seat', () => {
  const ok = { v: 1, code: '123456', host: false, name: 'Amy', id: 'abc', joinedAt: 5, seat: 'W', at: 1000 };
  it('reads back what was saved', () => {
    expect(parseSavedRoom(JSON.stringify(ok), 2000)?.seat).toBe('W');
  });
  it('ignores anything broken, from another version, or too old', () => {
    expect(parseSavedRoom(null)).toBeNull();
    expect(parseSavedRoom('{not json')).toBeNull();
    expect(parseSavedRoom(JSON.stringify({ ...ok, v: 2 }), 2000)).toBeNull();
    expect(parseSavedRoom(JSON.stringify({ ...ok, id: 7 }), 2000)).toBeNull();
    expect(parseSavedRoom(JSON.stringify(ok), 1000 + ROOM_TTL_MS + 1)).toBeNull();
  });
});
