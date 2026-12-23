/**
 * Collecting an item draws its patch of clean background over the scene. That patch must hide the item
 * itself and leave every neighbour alone. Checked on the shipped files of every room, pair by pair;
 * each patch is composed by itself, so the result does not depend on the collection order.
 *
 * If a new export fails here, cut the patch (and mask) back where it covers the neighbour. Cut only
 * where the neighbour's own patch is opaque, so nothing remains once both are collected.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

/** A channel difference above this is another object showing, not a soft shadow or compression noise. */
const STRONG = 70;
/** Strongly changed scene pixels tolerated inside one neighbour's mask (outline slivers). */
const MAX_DAMAGED = 400;
/** A patch must be mostly opaque on this share of its own item's mask. */
const MIN_COVERED = 0.99;

const ROOT = path.resolve('public/missions');
const dirs = (dir) => fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
const rooms = dirs(ROOT).flatMap((mission) => dirs(path.join(ROOT, mission, 'rooms'))
  .map((room) => [`${mission}/${room}`, path.join(ROOT, mission, 'rooms', room)]));

const pixels = async (image) => {
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  return { data, ...info };
};

/** Scene indices of the mask, at scene resolution (nearest neighbour). */
function maskPixels(mask, width, height) {
  const out = [];
  for (let y = 0; y < height; y++) {
    const row = Math.floor((y * mask.height) / height) * mask.width;
    for (let x = 0; x < width; x++) {
      if (mask.data[(row + Math.floor((x * mask.width) / width)) * mask.channels] > 127) out.push(y * width + x);
    }
  }
  return out;
}

describe.each(rooms)('removal patches in %s', (_, dir) => {
  it('hide their own item and leave the neighbours intact', async () => {
    const { items, scene: size } = JSON.parse(fs.readFileSync(path.join(dir, 'room.json'), 'utf8'));
    // A painting may be enlarged, while room.json keeps counting in the pixels it was painted at: compare in those.
    const painting = sharp(path.join(dir, 'scene.webp'));
    const scale = (await painting.metadata()).width / size.width;
    const scene = await pixels(painting.resize(size.width, size.height, { fit: 'fill' }).removeAlpha());
    const loaded = await Promise.all(items.map(async ({ id, patch: box }) => {
      const file = (name) => path.join(dir, 'items', id, name);
      const [width, height] = [box[2] - box[0] + 1, box[3] - box[1] + 1];
      const painted = sharp(file('patch.webp'));
      const real = await painted.metadata();
      expect(Math.max(Math.abs(real.width - width * scale), Math.abs(real.height - height * scale)),
        `${id}: patch size matches its box`).toBeLessThanOrEqual(.5);
      const patch = await pixels(painted.resize(width, height, { fit: 'fill' }).ensureAlpha());
      const mask = maskPixels(await pixels(sharp(file('mask.png'))), scene.width, scene.height);
      return { id, box, patch, mask };
    }));

    /** Patch byte offset for a scene pixel, or -1 outside the patch. */
    const offset = ({ box: [x0, y0, x1, y1], patch }, i) => {
      const x = i % scene.width, y = Math.floor(i / scene.width);
      return x < x0 || x > x1 || y < y0 || y > y1 ? -1 : ((y - y0) * patch.width + x - x0) * 4;
    };

    const problems = [];
    for (const item of loaded) {
      const covered = item.mask.filter((i) => item.patch.data[offset(item, i) + 3] >= 128).length / item.mask.length;
      if (covered < MIN_COVERED) problems.push(`${item.id}: its patch hides only ${(100 * covered).toFixed(1)}% of it`);

      for (const other of loaded) {
        if (other === item) continue;
        let damaged = 0;
        for (const i of other.mask) {
          const at = offset(item, i);
          if (at < 0) continue;
          const alpha = item.patch.data[at + 3] / 255;
          const change = Math.max(...[0, 1, 2].map((c) => Math.abs(item.patch.data[at + c] - scene.data[i * 3 + c]))) * alpha;
          if (change > STRONG) damaged++;
        }
        if (damaged > MAX_DAMAGED) problems.push(`collecting ${item.id} damages ${other.id}: ${damaged} px`);
      }
    }
    expect(problems).toEqual([]);
  }, 30000);
});
