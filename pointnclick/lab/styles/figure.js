/** Mika twice: as drawings of whole poses, and as the puppet of the game. Both are drawn onto a flat canvas, lit afterwards. */
import { gaitsOf, posePuppet, shownOf } from '../../core/puppet.js';
import puppet from '../../figures/mika/figure.json';
import drawings from './drawn/drawings.json';

const drawn = import.meta.glob('./drawn/*.webp', { eager: true, query: '?url', import: 'default' });
const parts = import.meta.glob('../../figures/mika/parts/*.webp', { eager: true, query: '?url', import: 'default' });
const pictures = {};
export async function loadPicture(url) { const image = new Image(); image.src = url; await image.decode(); return image; }
export async function loadFigures() {
  const all = [...Object.keys(drawings).map((name) => [name, drawn[`./drawn/${name}.webp`]]), ...Object.entries(puppet.joints).map(([name, { file }]) => [`part ${name}`, parts[`../../figures/mika/${file}`]])];
  await Promise.all(all.map(async ([name, url]) => { pictures[name] = await loadPicture(url); }));
  // Far limbs are darker. Painted once here, because not every tablet knows canvas filters.
  for (const name of Object.keys(puppet.joints)) {
    const image = pictures[`part ${name}`];
    const dark = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const context = dark.getContext('2d');
    context.drawImage(image, 0, 0);
    context.globalCompositeOperation = 'source-atop'; context.fillStyle = 'rgb(20 10 30 / .2)'; context.fillRect(0, 0, dark.width, dark.height);
    pictures[`far ${name}`] = dark;
  }
}

const side = puppet.views.side;
export const STRIDE = { drawn: 232, puppet: gaitsOf(side).walk.stride };

/** The two soles from the origin, as x, y, x, y. */
export function solesOf(name, mirrored) {
  const { soles } = drawings[name], [a, b] = [soles[0] ?? [0, 0], soles[1] ?? soles[0] ?? [0, 0]];
  return mirrored ? [-b[0], b[1], -a[0], a[1]] : [...a, ...b];
}

/** One drawing with its feet at the origin. */
export function putDrawing(context, name) {
  const { size, foot } = drawings[name];
  context.drawImage(pictures[name], -foot[0], -foot[1], ...size);
}

export function putPuppet(context, options, gesture = {}) {
  const placed = posePuppet(side, { ...options, angles: gesture });
  const shown = shownOf(side.parts, gesture, options);
  for (const part of side.parts) {
    const [group, state] = part.show?.split(':') ?? [];
    if (group && shown[group] !== state) continue;
    const { size, pivot } = puppet.joints[part.picture];
    const { at, angle, stretch } = placed[part.id];
    context.save();
    context.translate(...at); context.rotate(angle * Math.PI / 180); context.scale(1, stretch);
    context.drawImage(pictures[`${part.shade ? 'far' : 'part'} ${part.picture}`], -pivot[0], -pivot[1], ...size);
    context.restore();
  }
}
export const puppetPose = (name) => side.poses[name] ?? {};
