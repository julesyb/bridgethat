/** Secure random bytes. Browsers and Node have crypto.getRandomValues; phones use random.native.ts. */
export function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return b;
}
