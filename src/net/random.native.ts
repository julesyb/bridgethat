/** Secure random bytes on phones, from the system's generator (Hermes has no crypto.getRandomValues of its own). */
import { getRandomValues } from 'expo-crypto';

export function randomBytes(n: number): Uint8Array {
  return getRandomValues(new Uint8Array(n));
}
