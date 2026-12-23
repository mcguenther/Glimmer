/**
 * How sharp is every picture of the adventure preview where it appears largest?
 *
 * Plays the recorded walkthrough on the reference screens and notes for each raster picture the largest size in screen
 * pixels, apart for the normal view and for close-ups of the camera. A picture meets the target with one picture pixel
 * per screen pixel in the normal view and 0.6 in a close-up (docs/STILLGRUND-ART-DIRECTION.md).
 *
 * Usage, from the repository root: node tools/check/picture_sizes.mjs [--browser <chrome.exe>] [--out sizes.json]
 */
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { collectPlaythroughEvents, runPlaythrough } from '../../tests/e2e/playthroughRoute.js';

const TARGET = { normal: 1, close: .6 };
/** Shades that darken a room. They carry no detail and are small on purpose (tools/images/codex.md). */
const SOFT = ['/deck/dark.webp', '/deck/lamp-off.webp'];
/** Browser window in CSS pixels and the device pixel ratio. */
const SCREENS = { 'MacBook Air 13': [1470, 835, 2], 'iPad 11 landscape': [1180, 750, 2] };

/** Runs in the page: remember the largest box of every picture, whenever something changes. */
function watch() {
  const seen = window.pictureSizes = {};
  const natural = window.pictureNatural = {};
  const scaleOf = (element) => {
    let scale = 1;
    for (let node = element; node instanceof Element; node = node.parentElement) {
      const { transform, filter } = getComputedStyle(node);
      if (filter.includes('blur')) return 0; // Blurred on purpose, so sharpness does not matter.
      if (transform !== 'none') scale *= new DOMMatrix(transform).a;
    }
    return scale;
  };
  const note = (element, address, fit, candidates) => {
    if (!address || !/\.(webp|png|jpe?g)(\?|$)/.test(address)) return;
    const box = element.getBoundingClientRect();
    if (!box.width || !element.checkVisibility({ visibilityProperty: true })) return;
    const zoom = scaleOf(element);
    if (!zoom) return;
    const url = new URL(address, location.href).pathname;
    if (!natural[url]) {
      natural[url] = [0, 0];
      const image = new Image();
      image.onload = () => { natural[url] = [image.naturalWidth, image.naturalHeight]; };
      image.src = address;
    }
    // The mildest camera shot of a conversation enlarges by about 1.1.
    const view = zoom > 1.05 ? 'close' : 'normal';
    const key = `${url} ${fit} ${view}`;
    const entry = seen[key] ??= { url, fit, view, width: 0, height: 0, largest: 0 };
    entry.width = Math.max(entry.width, box.width * devicePixelRatio);
    entry.height = Math.max(entry.height, box.height * devicePixelRatio);
    // With several sizes on offer, the largest one is what the picture has.
    entry.largest = Math.max(entry.largest, ...candidates);
  };
  const sample = () => {
    for (const image of document.querySelectorAll('img')) {
      const sizes = [...image.srcset.matchAll(/\s(\d+)w/g)].map(match => Number(match[1]));
      note(image, image.currentSrc, getComputedStyle(image).objectFit, sizes);
    }
    for (const image of document.querySelectorAll('svg image')) note(image, image.href.baseVal, 'contain', []);
    for (const element of document.querySelectorAll('body *')) {
      const { backgroundImage, backgroundSize } = getComputedStyle(element);
      const address = backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
      if (address) note(element, address, /cover|contain/.test(backgroundSize) ? backgroundSize : 'fill', []);
    }
  };
  let waiting = false;
  const soon = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; sample(); });
  };
  new MutationObserver(soon).observe(document, { subtree: true, childList: true, attributes: true });
  setInterval(sample, 150);
}

/** The width the picture is drawn at, from its box and how it is fitted into it. */
function drawn({ fit, width, height }, [naturalWidth, naturalHeight]) {
  const fromHeight = height * naturalWidth / naturalHeight;
  if (fit === 'contain' || fit === 'scale-down') return Math.min(width, fromHeight);
  return Math.max(width, fromHeight);
}

const { values: options } = parseArgs({ options: { browser: { type: 'string' }, out: { type: 'string' } } });
const server = await createServer({
  configFile: 'tools/playtest-p1/vite.config.js', server: { port: 4471, strictPort: false }, logLevel: 'error',
});
await server.listen();
const origin = server.resolvedUrls.local[0];
const browser = await chromium.launch(options.browser ? { executablePath: options.browser } : {});
const pictures = {};
let incomplete = false;

for (const [screen, [width, height, deviceScaleFactor]] of Object.entries(SCREENS)) {
  const context = await browser.newContext({ baseURL: origin, viewport: { width, height }, deviceScaleFactor, reducedMotion: 'reduce' });
  // Places change at once, as in the preview's browser tests.
  await context.addInitScript(() => { document.startViewTransition = undefined; });
  await context.addInitScript(watch);
  const page = await context.newPage();
  await collectPlaythroughEvents(page);
  console.log(`playing the walkthrough on ${screen} ...`);
  try {
    await page.goto('/?record-playthrough=1');
    await runPlaythrough(page);
  } catch (error) {
    incomplete = true;
    console.error(`walkthrough stopped on ${screen}: ${error.message.split('\n')[0]}`);
  }
  await page.waitForTimeout(1500);
  const { seen, natural } = await page.evaluate(() => ({ seen: window.pictureSizes, natural: window.pictureNatural }));
  for (const entry of Object.values(seen)) {
    if (!natural[entry.url][0]) continue;
    const name = entry.url.replace(/^.*\/rooms\/|^\//, '');
    const picture = pictures[entry.url] ??= { name, has: 0, normal: 0, close: 0 };
    // The file itself can be wider than its srcset entry says, after it has been enlarged.
    picture.has = Math.max(picture.has, entry.largest, natural[entry.url][0]);
    picture[entry.view] = Math.max(picture[entry.view], Math.round(drawn(entry, natural[entry.url])));
  }
  await context.close();
}
await browser.close();
await server.close();

const rows = Object.entries(pictures)
  .filter(([url, p]) => Math.max(p.normal, p.close) > 64 && !SOFT.some(soft => url.endsWith(soft)))
  .map(([url, p]) => {
    const wanted = Math.ceil(Math.max(p.normal * TARGET.normal, p.close * TARGET.close));
    return { url, ...p, wanted, meets: p.has / wanted };
  })
  .sort((a, b) => a.meets - b.meets);

const factor = (has, shown) => (shown ? (has / shown).toFixed(2) : '–').padStart(6);
console.log(`\n${'picture'.padEnd(58)} has  wanted  normal  close (picture pixels per screen pixel)`);
for (const row of rows) {
  console.log(`${row.name.padEnd(56)} ${String(row.has).padStart(5)} ${String(row.wanted).padStart(7)} ${factor(row.has, row.normal)} ${factor(row.has, row.close)}${row.meets < 1 ? '  too small' : ''}`);
}
console.log(`\n${rows.filter(row => row.meets < 1).length} of ${rows.length} pictures are below the target.`);
if (options.out) writeFileSync(options.out, JSON.stringify({ target: TARGET, screens: SCREENS, pictures: rows }, null, 2));
if (incomplete) {
  console.log('The walkthrough did not finish on every screen, so pictures may be missing.');
  process.exitCode = 1;
}
process.exit();
