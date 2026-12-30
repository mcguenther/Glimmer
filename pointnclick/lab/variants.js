import { markRaw } from 'vue';
import { gaitsOf } from '../core/puppet.js';
import Mannequin from '../player/Mannequin.vue';
import { withPictures } from '../player/figures.js';
import Puppet from '../player/Puppet.vue';
import { drawnFigure } from './rig.js';
import SpriteFigure from './SpriteFigure.vue';

/** Frame counts to compare before a single picture is painted. */
const COUNTS = [6, 8, 12, 16];

const data = import.meta.glob(['../figures/*/figure.json', './compare/*/figure.json'], { eager: true, import: 'default' });
const files = import.meta.glob(['../figures/**/*.{svg,webp}', './compare/*/*.webp'], { eager: true, query: '?url', import: 'default' });

const mapValues = (object, change) => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, change(value)]));

/** `figure.json` with the addresses of its pictures instead of their names. */
function load(path, figure) {
  const url = (file) => files[path.replace('figure.json', file)];
  return {
    ...withPictures(figure, url),
    movements: mapValues(figure.movements ?? {}, (views) => mapValues(views, (movement) => ({ ...movement, frames: movement.frames.map(url) }))),
  };
}

/** The same figure with every second frame only. */
const halved = (figure) => ({ ...figure, movements: mapValues(figure.movements, (views) => mapValues(views, (movement) => (movement.loop ? movement : { ...movement, frames: movement.frames.filter((_, i) => i % 2 === 0) }))) });

const sprite = (id, name, figure) => ({ id, name, component: markRaw(SpriteFigure), figure: markRaw(figure) });

const painted = Object.entries(data).flatMap(([path, raw]) => {
  const figure = load(path, raw);
  const joints = gaitsOf(figure.views?.side ?? { parts: [] }) ? [{ id: `${figure.id}-joints`, name: `${figure.name}, Glieder`, component: markRaw(Puppet), puppet: markRaw(figure) }] : [];
  if (!figure.movements.walk) return joints;
  const count = figure.movements.walk.side.frames.length;
  if (path.startsWith('./compare/')) return [sprite(figure.id, figure.name, figure)];
  return [
    sprite(figure.id, `Einzelbilder, ${count}`, figure),
    sprite(`${figure.id}-half`, `Einzelbilder, ${count / 2}`, halved(figure)),
    ...joints,
  ];
});

/** Figures that can work, for the bench at the foot of the page. */
export const workers = painted.filter(({ id, figure }) => figure?.movements?.saw && !id.endsWith('-half'));

/** Every view of every figure in moving pieces, for the row of standing people. */
export const people = Object.entries(data).filter(([, { views }]) => views).flatMap(([path, raw]) => {
  const figure = markRaw(load(path, raw));
  return Object.keys(figure.views).map((view) => ({ key: `${figure.id}-${view}`, name: `${figure.name}: ${view}`, figure, view }));
});

/** Everything the lab can play. One without a `figure` moves without frames. */
export const variants = [
  ...painted,
  { id: 'mannequin', name: 'Grau, stufenlos', component: markRaw(Mannequin) },
  ...COUNTS.map((count) => sprite(`grey-${count}`, `Grau, ${count} Bilder`, drawnFigure(count))),
];
