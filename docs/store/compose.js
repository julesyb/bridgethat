#!/usr/bin/env node
/**
 * Compose store marketing frames from raw captures (see capture.js).
 *
 * usage: node docs/store/compose.js <rawDir> <outDir> <fontDir> [devices]
 *   rawDir has iphone67/, ipad129/ (and play/) with 1-home.png ... 6-friends.png
 *   fontDir holds InterTight_700Bold.ttf and Inter_500Medium.ttf
 *   devices: comma-separated from iphone69, iphone67, iphone65, ipad13, ipad129, play (default: those with raw captures)
 * Writes <outDir>/<device folder>/<nn>-<name>.png at the exact store size.
 *
 * The frame: the app's green as a top-to-bottom gradient, a white headline and line below,
 * and the screen in a dark bezel running off the bottom edge.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const DEVICES = {
  // name: [raw folder, output folder, width, height, screen width as a share of the frame]
  // The screen is placed as a picture, so one raw capture serves every frame size of its kind.
  iphone69: ['iphone67', 'iphone-6.9', 1320, 2868, 0.86],
  iphone67: ['iphone67', 'iphone-6.7', 1290, 2796, 0.86],
  iphone65: ['iphone67', 'iphone-6.5', 1284, 2778, 0.86],
  ipad13: ['ipad129', 'ipad-13', 2064, 2752, 0.8],
  ipad129: ['ipad129', 'ipad-12.9', 2048, 2732, 0.8],
  play: ['play', 'google-play-phone', 1080, 1920, 0.8],
};

const FRAMES = [
  ['1-home', '01-home', 'From beginner to expert', 'The only bridge app you’ll need.'],
  ['2-learn', '02-learn', 'Learn at the table', '14 modules, from your first trick to slam bidding.'],
  ['3-bidding-hints', '03-hints', 'Stuck on a bid? Ask for a hint', 'The recommended call, and the reason for it.'],
  ['4-play-table', '04-play', 'Play real hands, any time', 'Chicago or rubber against the computer, at four levels.'],
  ['5-hand-review', '05-review', 'See what you could have done better', 'Every hand reviewed, from the bidding to the last trick.'],
  ['6-friends', '06-friends', 'Play with friends', 'Send a link or a PIN. The computer fills empty seats.'],
];

const b64 = (p) => fs.readFileSync(p).toString('base64');

function frame(img, head, sub, W, H, share) {
  const k = Math.min(W, H * 0.6) / 1290; // type and spacing scale with the frame
  const px = (n) => `${Math.round(n * k)}px`;
  const sw = Math.round(W * share);
  return `<div style="background:linear-gradient(180deg,#2A8A58,#0F3D25);width:${W}px;height:${H}px;color:#fff;text-align:center;padding-top:${px(150)};box-sizing:border-box;overflow:hidden">
    <div style="font:700 ${px(112)}/1.08 H;padding:0 ${px(80)};letter-spacing:-${px(2)};text-wrap:balance">${head}</div>
    <div style="font:500 ${px(46)} S;margin-top:${px(26)};padding:0 ${px(100)};opacity:.85;text-wrap:balance">${sub}</div>
    <img src="${img}" style="width:${sw}px;border-radius:${px(70)};display:block;margin:${px(110)} auto 0;box-shadow:0 0 0 ${px(14)} #0B2E1C,0 ${px(40)} ${px(90)} rgba(0,0,0,.45)">
  </div>`;
}

(async () => {
  const [raw, out, fontDir, only] = process.argv.slice(2);
  if (!raw || !out || !fontDir) throw new Error('usage: compose.js <rawDir> <outDir> <fontDir> [devices]');
  const face = (name, file, weight) => `@font-face{font-family:${name};src:url(data:font/ttf;base64,${b64(path.join(fontDir, file))});font-weight:${weight}}`;
  const css = `${face('H', 'InterTight_700Bold.ttf', 700)}${face('S', 'Inter_500Medium.ttf', 500)}body{margin:0}`;
  const keys = only ? only.split(',') : Object.keys(DEVICES).filter((k) => fs.existsSync(path.join(raw, DEVICES[k][0])));
  const browser = await chromium.launch();
  try {
    for (const key of keys) {
      const [rawKey, folder, W, H, share] = DEVICES[key];
      fs.mkdirSync(path.join(out, folder), { recursive: true });
      const page = await browser.newPage({ viewport: { width: W, height: H } });
      for (const [src, name, head, sub] of FRAMES) {
        const p = path.join(raw, rawKey, `${src}.png`);
        if (!fs.existsSync(p)) {
          console.log('missing', p);
          continue;
        }
        await page.setContent(`<style>${css}</style>${frame(`data:image/png;base64,${b64(p)}`, head, sub, W, H, share)}`);
        await page.evaluate(() => document.fonts.ready);
        const dst = path.join(out, folder, `${name}.png`);
        await page.screenshot({ path: dst });
        console.log(dst, Math.round(fs.statSync(dst).size / 1024), 'KB');
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
