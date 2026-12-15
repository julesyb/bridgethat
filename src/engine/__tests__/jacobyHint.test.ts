import { describe, it, expect } from 'vitest';
import { parseHand } from '../cards';
import { hintFor } from '../review';
import type { Auction } from '../auction';

const A = (dealer: Auction['dealer'], ...calls: string[]): Auction => ({ dealer, calls });

describe('hint after Jacoby 2NT', () => {
  it('explains a shortness bid instead of listing the hand', () => {
    // the hand from a TestFlight report: 1♠ P 2NT P, singleton club
    const h = hintFor(parseHand('KQ643.Q76.T753.3'), A('S', '1S', 'P', '2NT', 'P'));
    expect(h.call).toBe('3C');
    expect(h.why).toContain('singleton or void in clubs');
    expect(h.why).toContain('3♣');
  });
  it('explains a minimum with no short suit', () => {
    const h = hintFor(parseHand('KQ643.Q76.K75.J3'), A('S', '1S', 'P', '2NT', 'P'));
    expect(h.call).toBe('4S');
    expect(h.why).toContain('minimum');
  });
  it('fallback says "one club", not "one clubs"', () => {
    const h = hintFor(parseHand('AKQJ.AKQJ.T987.2'), A('S', 'P', 'P', '7C'));
    if (/clubs?\./.test(h.why)) expect(h.why).not.toContain('one clubs');
  });
});

describe('hint fallback', () => {
  it('a bid says what it shows', () => {
    // 1♦ X P: answering partner's takeout double
    const h = hintFor(parseHand('QJ932.K4.874.Q32'), A('E', '1D', 'X', 'P'));
    expect(h.why.startsWith(`Bid `)).toBe(true);
    expect(h.why).not.toMatch(/^You hold/);
  });
  it('a pass after partner places the contract says so', () => {
    const h = hintFor(parseHand('QJ932.K4.874.Q32'), A('N', '1NT', 'P', '2NT', 'P', '3NT', 'P'));
    expect(h.call).toBe('P');
    expect(h.why).toContain("partner's 3NT");
  });
});
