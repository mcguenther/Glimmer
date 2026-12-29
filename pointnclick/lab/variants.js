import { markRaw } from 'vue';
import Mannequin from '../player/Mannequin.vue';
import { drawnFigure } from './rig.js';
import SpriteFigure from './SpriteFigure.vue';

/** Frame counts to compare before a single picture is painted. */
const COUNTS = [6, 8, 12, 16];

const data = import.meta.glob('../figures/*/figure.json', { eager: true, import: 'default' });
const files = import.meta.glob('../figures/*/*.webp', { eager: true, query: '?url', import: 'default' });

/** `figure.json` with the addresses of its pictures instead of their names. */
function load(path, figure) {
  const folder = path.replace('figure.json', '');
  const movements = Object.fromEntries(Object.entries(figure.movements).map(([name, views]) => [name,
    Object.fromEntries(Object.entries(views).map(([view, movement]) => [view, { ...movement, frames: movement.frames.map((file) => files[folder + file]) }]))]));
  return { ...figure, movements };
}

/** Everything the lab can play. One without a `figure` moves without steps. */
export const variants = [
  { id: 'mannequin', name: 'Grau, stufenlos', component: markRaw(Mannequin) },
  ...COUNTS.map((count) => ({ id: `grey-${count}`, name: `Grau, ${count} Bilder`, component: markRaw(SpriteFigure), figure: markRaw(drawnFigure(count)) })),
  ...Object.entries(data).map(([path, figure]) => ({ id: figure.id, name: figure.name, component: markRaw(SpriteFigure), figure: markRaw(load(path, figure)) })),
];
