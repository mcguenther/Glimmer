/**
 * sprite.webp flies from the scene to the list, icon.webp is shown there. tools/images/cutout.py cuts both.
 * The flight places the sprite on the item box, and only what leaves the room may fly.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

/** Share of the solid sprite that may lie where removing the item leaves the room as it is (outline pixels). */
const MAX_LEFT_BEHIND = 0.05;

const ROOT = path.resolve('public/missions');
const dirs = (dir) => fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
const rooms = dirs(ROOT).flatMap((mission) => dirs(path.join(ROOT, mission, 'rooms'))
  .map((room) => [`${mission}/${room}`, path.join(ROOT, mission, 'rooms', room)]));

const rgba = async (file) => {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, ...info };
};

describe.each(rooms)('cut-outs in %s', (_, dir) => {
  it('fit their item box, show one object on transparency and fly only what the patch hides', async () => {
    const { items } = JSON.parse(fs.readFileSync(path.join(dir, 'room.json'), 'utf8'));
    const problems = [];
    for (const { id, bbox: [x0, y0, x1, y1], patch: [px0, py0, px1, py1] } of items) {
      const file = (name) => path.join(dir, 'items', id, name);
      const [sprite, icon] = await Promise.all(['sprite.webp', 'icon.webp'].map((n) => rgba(file(n))));
      // The patch may be enlarged with its painting: look at it in the pixels of room.json.
      const patch = await rgba(await sharp(file('patch.webp')).resize(px1 - px0 + 1, py1 - py0 + 1, { fit: 'fill' }).png().toBuffer());
      if (sprite.width !== x1 - x0 + 1 || sprite.height !== y1 - y0 + 1) problems.push(`${id}: sprite is not the size of its box`);
      if (Math.max(icon.width, icon.height) > 256) problems.push(`${id}: icon is larger than 256 px`);

      let solid = 0, clear = 0, stays = 0;
      for (let y = 0; y < sprite.height; y++) {
        for (let x = 0; x < sprite.width; x++) {
          const alpha = sprite.data[(y * sprite.width + x) * 4 + 3];
          if (alpha < 13) clear++;
          if (alpha < 200) continue;
          solid++;
          const col = x + x0 - px0, row = y + y0 - py0;
          if (patch.data[(row * patch.width + col) * 4 + 3] < 8) stays++;
        }
      }
      const pixels = sprite.width * sprite.height;
      if (solid < 0.03 * pixels) problems.push(`${id}: sprite is nearly empty`);
      if (clear < 0.05 * pixels) problems.push(`${id}: sprite has no transparent surroundings`);
      if (stays > MAX_LEFT_BEHIND * solid) problems.push(`${id}: ${((100 * stays) / solid).toFixed(1)}% of the sprite stays in the room`);
    }
    expect(problems).toEqual([]);
  }, 30000);
});
