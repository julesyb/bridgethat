/**
 * Where a bridgethat.app link should go, given the screen open when it arrives.
 * At a live table a link never replaces the table on its own: the same table's link changes nothing, and any
 * other is held while the table asks whether to leave (a host leaving ends the game for everyone).
 */
import { parseChallenge, type Challenge } from './engine/challenge';

export type LinkRoute = { to: 'none' } | { to: 'hold' } | { to: 'room'; code: string } | { to: 'challenge'; challenge: Challenge };

export function routeLink(url: string | null | undefined, atRoom: string | null, force = false): LinkRoute {
  if (!url) return { to: 'none' };
  const code = url.match(/\/r\/(\d{6})(?:[/?#]|$)/)?.[1];
  const challenge = code ? null : parseChallenge(url);
  if (!code && !challenge) return { to: 'none' };
  if (atRoom !== null && !force) return code === atRoom ? { to: 'none' } : { to: 'hold' };
  return code ? { to: 'room', code } : { to: 'challenge', challenge: challenge! };
}
