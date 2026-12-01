import { isRoomCode, newRoomCode, seatPlayers, type Player } from '../seating';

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
});
