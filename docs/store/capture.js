#!/usr/bin/env node
/**
 * Store screenshot capture for BridgeThat.
 *
 * Builds nothing. It expects a web build already served at the URL you pass, e.g.
 *   npx expo export -p web --output-dir <dir>
 *   npx serve -s <dir> -l 4190
 *   node docs/store/capture.js http://localhost:4190 <outDir> [sizes]
 *
 * sizes: comma-separated from iphone67, ipad129, play (default: all three).
 * Writes <outDir>/<size>/<n>-<screen>.png at device pixel size.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SIZES = {
  iphone67: { viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, // 1290x2796
  ipad129: { viewport: { width: 1024, height: 1366 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, // 2048x2732
  play: { viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, // 1080x1920
};

const CARD = /^(ace|king|queen|jack|ten|nine|eight|seven|six|five|four|three|two|\d+) of (spades|hearts|diamonds|clubs)$/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shot(page, dir, name) {
  await sleep(900); // let fade-ins settle
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
  console.log('  saved', name);
}

async function btn(page, name) {
  return page.getByRole('button', { name }).first();
}

async function clickCard(page, el) {
  const box = await el.boundingBox();
  if (!box) return false;
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.35);
  return true;
}

/** Bid the recommended call each time until the auction ends. Returns 'declare' | 'defend' | 'passed'. */
async function bidAuction(page) {
  for (let i = 0; i < 200; i++) {
    if (await page.getByRole('button', { name: 'Play the hand', exact: true }).count()) return 'declare';
    if (await page.getByRole('button', { name: 'Defend', exact: true }).count()) return 'defend';
    if (await page.getByText('Passed out', { exact: true }).count()) return 'passed';
    const rec = page.getByText(/^Recommended: /);
    if (await rec.count()) {
      const t = (await rec.first().innerText()).replace('Recommended: ', '').trim();
      if (t === 'Pass') {
        await page.getByTestId('call-P').click({ timeout: 3000 }).catch(() => {});
      } else {
        // a bid is chosen in the box (level, then strain) and placed with the Bid button
        if (/^[1-7]/.test(t)) await page.getByTestId(`bid-level-${t[0]}`).click({ timeout: 3000 }).catch(() => {});
        const label = t === 'Dbl' ? 'Double' : t === 'Rdbl' ? 'Redouble' : t;
        await page.getByRole('button', { name: label, exact: true }).first().click({ timeout: 3000 }).catch(() => {});
        await sleep(150);
        await page.getByTestId('call-go').click({ timeout: 3000 }).catch(() => {});
      }
      await sleep(300);
    } else {
      await sleep(400);
    }
  }
  throw new Error('auction did not finish');
}

/** Start a hand at the given level and bid it until we declare. Takes the hint screenshot on the way. */
async function dealUntilDeclare(page, dir, level, wantHintShot) {
  for (let attempt = 0; attempt < 15; attempt++) {
    await page.goto(page.__base, { waitUntil: 'networkidle' });
    // a pause after each screen change: a tap during the change is lost
    await (await btn(page, 'Play')).click();
    await sleep(700);
    await (await btn(page, /^Computer/)).click();
    await sleep(700);
    await page.getByText(level, { exact: true }).first().click(); // the levels are radio buttons
    await (await btn(page, 'Deal')).click();
    // the Hints control is a switch labelled "Hints off" / "Hints on"
    await page.locator('[aria-label="Hints off"], [aria-label="Hints on"]').first().waitFor();
    const off = page.locator('[aria-label="Hints off"]');
    if (await off.count()) await off.first().click();
    if (wantHintShot) {
      // wait for our turn with the recommended call showing
      await page.getByText(/^Recommended: /).first().waitFor({ timeout: 30000 });
      await shot(page, dir, '3-bidding-hints');
      wantHintShot = false;
    }
    const r = await bidAuction(page);
    if (r === 'declare') {
      // declare only when South (you) or North is declarer: both give the review
      return;
    }
  }
  throw new Error('never got to declare');
}

/** Play cards until the hand ends. Takes the mid-hand screenshot after `midAfter` of our plays. */
async function playHand(page, dir, midAfter) {
  await (await btn(page, 'Play the hand')).click();
  let plays = 0;
  let midDone = false;
  for (let i = 0; i < 600; i++) {
    if (await page.getByRole('button', { name: 'Review this hand', exact: true }).count()) return true;
    if (await page.getByRole('button', { name: 'Next hand', exact: true }).count()) return false;
    const close = page.getByRole('button', { name: 'Close tip' });
    if (await close.count()) await close.first().click().catch(() => {});
    const plan = page.getByRole('button', { name: 'I have a plan', exact: true });
    if (await plan.count()) await plan.first().click().catch(() => {});
    // only legal cards on our turn are enabled; robots play on their own
    const cards = page.getByRole('button', { name: CARD, disabled: false });
    let played = false;
    const n = await cards.count();
    if (n) {
      // a random legal card: the review then usually has a better card to show
      const pick = cards.nth(Math.floor(Math.random() * n));
      const label = await pick.getAttribute('aria-label');
      await clickCard(page, pick).catch(() => {});
      await sleep(400);
      played = (await page.getByRole('button', { name: label, exact: true, disabled: false }).count()) === 0;
    }
    if (played) {
      console.log('   played', plays + 1);
      plays++;
      if (!midDone && plays >= midAfter) {
        await sleep(600);
        // hints off for this one shot so no tip covers the table, then back on
        await page.locator('[aria-label="Hints on"]').first().click();
        await sleep(500);
        await shot(page, dir, '4-play-table');
        await page.locator('[aria-label="Hints off"]').first().click();
        midDone = true;
      }
    } else {
      await sleep(500);
    }
    if (process.env.DEBUG && i === 20) {
      await page.screenshot({ path: path.join(dir, 'debug-play.png') });
      console.log(await page.locator('[aria-label]').evaluateAll((els) => els.map((e) => `${e.getAttribute('role')}|${e.getAttribute('aria-label')}|${e.getAttribute('aria-disabled')}`)));
    }
  }
  throw new Error('hand did not finish');
}

async function captureSize(browser, base, out, key) {
  const dir = path.join(out, key);
  fs.mkdirSync(dir, { recursive: true });
  console.log(key);
  const ctx = await browser.newContext({ ...SIZES[key], colorScheme: 'light', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.__base = base;
  page.setDefaultTimeout(20000);

  await page.goto(base, { waitUntil: 'networkidle' });
  await (await btn(page, /^Learn/)).waitFor();
  await shot(page, dir, '1-home');

  await (await btn(page, /^Learn/)).click();
  await sleep(500);
  await shot(page, dir, '2-learn');

  await page.goto(base, { waitUntil: 'networkidle' });
  await (await btn(page, 'Play')).click();
  await sleep(700);
  await (await btn(page, /^Friends/)).click();
  await page.getByText('New game', { exact: true }).first().waitFor();
  await shot(page, dir, '6-friends');

  // play hands until one ends with a review (up to 6 hands)
  let reviewShot = false;
  for (let hand = 0; hand < 6 && !reviewShot; hand++) {
    await dealUntilDeclare(page, dir, 'Medium', hand === 0);
    const reviewed = await playHand(page, dir, hand === 0 ? 9 : 99);
    if (!reviewed) continue;
    await (await btn(page, 'Review this hand')).click();
    // the review opens on the bidding; the trick counts are worked out in the background, so wait for them
    await page.getByText('The bidding', { exact: true }).first().waitFor();
    for (let w = 0; w < 120 && (await page.getByText('Loading...', { exact: true }).count()); w++) await sleep(500);
    await shot(page, dir, '5-hand-review');
    reviewShot = true;
  }
  await ctx.close();
}

(async () => {
  const base = process.argv[2] || 'http://localhost:4190';
  const out = process.argv[3] || path.join(__dirname, 'raw');
  const keys = (process.argv[4] || Object.keys(SIZES).join(',')).split(',');
  const browser = await chromium.launch();
  try {
    for (const k of keys) await captureSize(browser, base, out, k);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
