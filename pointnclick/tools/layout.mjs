/**
 * Pictures of our drawn scenes and people as models for painting.
 * `node pointnclick/tools/layout.mjs <folder outside the repository> <scene> ['{"crank": "set"}']` writes, for scenes:
 *   scene.png        everything that is there at the start, or in the state given
 *   background.png   the empty background
 *   pieces/<id>.png  each piece alone on magenta, two pixels for each pixel of the scene
 * Both big pictures are 16:9, as Codex paints them; what lies above the scene is magenta and `layout.json` says how much.
 * `node pointnclick/tools/layout.mjs <folder> people/nell.svg …` writes people, twelve hundred pixels tall, on magenta.
 */
import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { chromium } from '@playwright/test';
import { pieceLayer } from '../core/order.js';
import { createStory, holds } from '../core/story.js';

const TYPES = { '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const MAGENTA = '#ff00ff';
const WIDTH = 1672;
const kit = join(import.meta.dirname, '..');
const [out, what, ...rest] = process.argv.slice(2);
if (!what) throw new Error('Name a folder and a scene, or pictures of people.');

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const url = (file) => `data:${TYPES[extname(file)]};base64,${readFileSync(file, 'base64')}`;
// Without Playwright's own browser the installed Chrome will do.
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
async function picture(file, [width, height], density, content) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: density });
  await page.setContent(`<body style="margin:0;background:${MAGENTA};overflow:hidden;position:relative;height:${height}px">${content}`);
  await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
  await page.screenshot({ path: file });
  await page.close();
}
const image = (file, [left, top, width, height], flip) => `<img src="${url(file)}" style="position:absolute;left:${left}px;top:${top}px;width:${width}px;height:${height}px;${flip ? 'scale:-1 1' : ''}">`;

if (what.startsWith('people/')) {
  mkdirSync(out, { recursive: true });
  for (const name of [what, ...rest]) {
    const [, width, height] = readFileSync(join(kit, name), 'utf8').match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/).map(Number);
    await picture(join(out, `${basename(name, extname(name))}.png`), [Math.ceil(width), Math.ceil(height)], 1200 / height, image(join(kit, name), [0, 0, width, height]));
  }
} else {
  const folder = join(kit, 'scenes', what);
  const scene = read(join(folder, 'scene.json'));
  const story = globSync('stories/*/story.json', { cwd: kit }).map((file) => read(join(kit, file))).find(({ places }) => places[what]);
  const start = story ? createStory(story).start() : { things: {}, items: [], done: [], place: what };
  const state = { ...start, place: what, things: { ...start.things, ...JSON.parse(rest[0] ?? '{}') } };
  const find = (src) => join(src.startsWith('people/') ? kit : folder, src);
  mkdirSync(join(out, 'pieces'), { recursive: true });

  const wide = Math.max(scene.width, Math.ceil(scene.height * 16 / 9));
  const tall = Math.ceil(wide * 9 / 16);
  const [left, top] = [Math.floor((wide - scene.width) / 2), tall - scene.height];
  const density = WIDTH / wide;
  const ground = image(find(scene.background), [left, top, scene.width, scene.height]);
  const place = ({ src, box: [l, t, r, b], flip }) => image(find(src), [l + left, t + top, r - l, b - t], flip);
  const present = scene.pieces.filter((piece) => holds(state, piece.when)).sort((a, b) => pieceLayer(a) - pieceLayer(b));
  await picture(join(out, 'background.png'), [wide, tall], density, ground);
  await picture(join(out, 'scene.png'), [wide, tall], density, ground + present.map(place).join(''));
  for (const { id, src, box: [l, t, r, b], flip } of scene.pieces) await picture(join(out, 'pieces', `${id}.png`), [r - l, b - t], 2, image(find(src), [0, 0, r - l, b - t], flip));
  writeFileSync(join(out, 'layout.json'), JSON.stringify({ scene: [scene.width, scene.height], left, top, density, state: state.things, pieces: Object.fromEntries(scene.pieces.map(({ id, box, when }) => [id, { box, when }])) }, null, 1));
}
await browser.close();
