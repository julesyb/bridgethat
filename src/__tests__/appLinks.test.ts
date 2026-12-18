import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..', '..');
const read = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'));

// Android opens bridgethat.app links straight in the app only when this file lists the app's signing key.
// Paste each SHA-256 fingerprint (Play Console, App integrity) into sha256_cert_fingerprints.
describe('assetlinks.json', () => {
  const links = read('public/.well-known/assetlinks.json');
  const app = read('app.json').expo;

  it('names the Android app', () => {
    expect(links[0].relation).toContain('delegate_permission/common.handle_all_urls');
    expect(links[0].target.package_name).toBe(app.android.package);
  });

  it('only holds fingerprints in the form Android expects', () => {
    for (const f of links[0].target.sha256_cert_fingerprints) expect(f).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  });
});
