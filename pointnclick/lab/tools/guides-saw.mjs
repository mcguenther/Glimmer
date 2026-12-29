/** Pose guides for sawing: `node pointnclick/lab/tools/guides-saw.mjs <output folder> [figure id]`. One picture (1536×1024) for each moment. */
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { drawPose, GUIDE, svg } from '../rig.js';
import { drawBench, drawSaw, SAW_BOX, sawingAt } from '../sawing.js';

const [out, id = 'traveller'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { build } = JSON.parse(readFileSync(join(import.meta.dirname, '../../figures', id, 'figure.json'), 'utf8'));
const [left, top, width, height] = SAW_BOX;
const ground = `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#fff"/><path d="M${left} 0H${left + width}" stroke="#22252a" stroke-width="2"/>`;
for (const [name, pulled, lift] of [['set', 0, 26], ['out', 0, 0], ['middle', .5, 0], ['pulled', 1, 0]]) {
  const { pose, saw } = sawingAt(pulled, build, lift);
  const picture = svg(ground + drawPose(pose, build, GUIDE, { behind: drawBench(), held: drawSaw(saw) }), SAW_BOX, [1536, 1024]);
  await sharp(Buffer.from(picture)).png().toFile(join(out, `${name}.png`));
}
