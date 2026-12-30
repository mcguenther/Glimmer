/**
 * Looks for places where a figure would jump in front of a picture or behind it while still touching it.
 * `node pointnclick/tools/check-layers.mjs [scene folder ...]`; needs Chromium or Chrome to read the pictures.
 */
import { globSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { chromium } from '@playwright/test';
import { walkAreaOf } from '../core/checkScene.js';
import { isInFront } from '../core/order.js';
import { scaleAt } from '../core/perspective.js';

const STEP = [4, 3];
const TYPES = { '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const kit = join(import.meta.dirname, '..');
const folders = process.argv.length > 2 ? process.argv.slice(2) : globSync('scenes/*/', { cwd: kit }).map((folder) => join(kit, folder));

/** Which pixels of a picture hide something, one per scene pixel. */
const readMask = (page, file, [left, top, right, bottom], flip = false) => page.evaluate(async ([src, width, height, mirrored]) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  const context = new OffscreenCanvas(width, height).getContext('2d');
  if (mirrored) context.setTransform(-1, 0, 0, 1, width, 0);
  context.drawImage(image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  return Array.from({ length: width * height }, (_, i) => (data[i * 4 + 3] > 140 ? '1' : '0')).join('');
}, [`data:${TYPES[extname(file)]};base64,${readFileSync(file, 'base64')}`, right - left, bottom - top, flip]);

/** Pixels of the picture under a figure at the point: slim above, as wide as its stride below. */
function touched(mask, { box: [left, top, right, bottom] }, [x, y], scale) {
  let count = 0;
  for (let py = Math.max(top, Math.ceil(y - 425 * scale)); py < Math.min(bottom, y); py += 2) {
    const half = (py > y - 200 * scale ? 78 : 36) * scale;
    for (let px = Math.max(left, Math.ceil(x - half)); px < Math.min(right, x + half); px += 2) {
      if (mask[(py - top) * (right - left) + px - left] === '1') count += 4;
    }
  }
  return count;
}

// Without Playwright's own browser the installed Chrome will do.
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage();
for (const folder of folders) {
  const scene = JSON.parse(readFileSync(join(folder, 'scene.json'), 'utf8'));
  if (scene.closeup) continue;
  const area = walkAreaOf(scene);
  const [xs, ys] = [0, 1].map((axis) => scene.floor.map((point) => point[axis]));
  const points = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += STEP[0]) {
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += STEP[1]) if (area.contains([x, y])) points.push([x, y]);
  }
  let faults = 0;
  for (const piece of scene.pieces) {
    const mask = await readMask(page, join(piece.src.startsWith('people/') ? kit : folder, piece.src), piece.box, piece.flip);
    let worst = { pixels: 0 };
    for (const at of points) {
      for (const next of [[at[0] + STEP[0], at[1]], [at[0], at[1] + STEP[1]]]) {
        if (isInFront(at, piece) === isInFront(next, piece) || !area.contains(next)) continue;
        const pixels = touched(mask, piece, at, scaleAt(scene.depth, at[1]));
        if (pixels > worst.pixels) worst = { pixels, at };
      }
    }
    if (!worst.pixels) continue;
    faults += 1;
    console.log(`${folder}: ${piece.id} jumps, worst at ${worst.at} (${worst.pixels} pixels)`);
  }
  if (faults) process.exitCode = 1;
  else console.log(`${folder}: no jumps`);
}
await browser.close();
