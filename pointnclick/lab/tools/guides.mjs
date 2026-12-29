/**
 * Pose guides for painting: near limbs orange, far limbs blue, a floor line and a cross at the anchor.
 * `node pointnclick/lab/tools/guides.mjs <output folder> [figure id] [frames]` writes one picture for each phase
 * (1024×1536) and a sheet of all of them (1536×1024). The build of a figure comes from `build` in its `figure.json`.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { drawPose, GUIDE, MANNEQUIN, strideAt, svg } from '../rig.js';

const [out, id = 'mannequin', frames = '8'] = process.argv.slice(2);
if (!out) throw new Error('Name an output folder outside the repository.');
mkdirSync(out, { recursive: true });
const count = Number(frames);
const build = id === 'mannequin' ? MANNEQUIN : JSON.parse(readFileSync(join(import.meta.dirname, '../../figures', id, 'figure.json'), 'utf8')).build;

/** A cell around the anchor, two parts wide and three high, as Codex paints upright pictures. */
const CELL = [-160, -440, 320, 480];
const COLUMNS = { 6: 3, 8: 4, 12: 6, 16: 8 }[count] ?? Math.ceil(Math.sqrt(count));
const [left, top, width, height] = CELL;

const paper = '<rect x="-160" y="-440" width="320" height="480" fill="#ffffff"/>';
const floor = `<path d="M${left} 0H${left + width}" stroke="#22252a" stroke-width="2"/><path d="M-9 0H9M0-9V9" stroke="#e0245e" stroke-width="3"/>`;
const pose = (i) => `${paper}${floor}${drawPose(strideAt(i / count, build), build, GUIDE)}`;
const png = (picture, file) => sharp(Buffer.from(picture)).png().toFile(join(out, file));

for (let i = 0; i < count; i += 1) await png(svg(pose(i), CELL, [1024, 1536]), `pose-${i + 1}.png`);

const rows = Math.ceil(count / COLUMNS);
const cells = Array.from({ length: count }, (_, i) =>
  `<g transform="translate(${(i % COLUMNS) * width} ${Math.floor(i / COLUMNS) * height})">${pose(i)}<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="none" stroke="#b5b9bf" stroke-width="2"/></g>`);
await png(svg(cells.join(''), [left, top, width * COLUMNS, height * rows], [384 * COLUMNS, 576 * rows]), 'sheet.png');
console.log(`${count} poses and sheet.png in ${out}`);
