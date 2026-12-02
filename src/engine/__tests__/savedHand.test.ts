import { parseSavedHand, type SavedHand } from '../savedHand';
import { freshDeal, setupFromAuction } from '../setup';
import { newPlay, playCard, legalCards } from '../play';

const fresh = freshDeal(3);
const auction = { dealer: 'S' as const, calls: ['1NT', 'P', 'P', 'P'] };
const setup = setupFromAuction(fresh, auction)!;
let play = newPlay(setup.deal, setup.strain, setup.declarer!);
play = playCard(play, legalCards(play.hands[play.turn], play.trick)[0]);

const bidding: SavedHand = { v: 1, level: 'advanced', session: { we: 120, they: 50, hands: 2 }, fresh, auction: { dealer: 'S', calls: ['1NT', 'P'] }, at: 1 };
const playing: SavedHand = { v: 1, level: 'beginner', session: { we: 0, they: 0, hands: 0 }, fresh, setup, play, at: 1 };

describe('saved hand', () => {
  it('round-trips a hand in the auction and a hand in the play', () => {
    expect(parseSavedHand(JSON.stringify(bidding))).toEqual(bidding);
    const back = parseSavedHand(JSON.stringify(playing))!;
    expect(back.play).toEqual(play);
    expect(back.setup?.declarer).toBe('S');
    expect(back.play!.trick).toHaveLength(1);
  });

  it('ignores anything broken or from another version', () => {
    expect(parseSavedHand(null)).toBeNull();
    expect(parseSavedHand('')).toBeNull();
    expect(parseSavedHand('{oops')).toBeNull();
    expect(parseSavedHand(JSON.stringify({ ...bidding, v: 2 }))).toBeNull();
    expect(parseSavedHand(JSON.stringify({ ...bidding, session: undefined }))).toBeNull();
    expect(parseSavedHand(JSON.stringify({ ...bidding, fresh: { ...fresh, deal: { ...fresh.deal, N: fresh.deal.N.slice(1) } } }))).toBeNull();
    expect(parseSavedHand(JSON.stringify({ ...bidding, auction: { dealer: 'Q', calls: [] } }))).toBeNull();
    // play without a contract makes no sense
    expect(parseSavedHand(JSON.stringify({ ...playing, setup: undefined }))).toBeNull();
    expect(parseSavedHand(JSON.stringify({ ...playing, play: { ...play, turn: 'X' } }))).toBeNull();
  });
});
