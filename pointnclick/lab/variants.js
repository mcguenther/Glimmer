import { markRaw } from 'vue';
import Mannequin from '../player/Mannequin.vue';
import JointFigure from './JointFigure.vue';
import { drawnFigure } from './rig.js';
import SpriteFigure from './SpriteFigure.vue';

/** Frame counts to compare before a single picture is painted. */
const COUNTS = [6, 8, 12, 16];

const data = import.meta.glob(['../figures/*/figure.json', './compare/*/figure.json'], { eager: true, import: 'default' });
const files = import.meta.glob(['../figures/**/*.webp', './compare/*/*.webp'], { eager: true, query: '?url', import: 'default' });

const mapValues = (object, change) => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, change(value)]));

/** `figure.json` with the addresses of its pictures instead of their names. */
function load(path, figure) {
  const url = (file) => files[path.replace('figure.json', file)];
  return {
    ...figure,
    movements: mapValues(figure.movements, (views) => mapValues(views, (movement) => ({ ...movement, frames: movement.frames.map(url) }))),
    joints: figure.joints && mapValues(figure.joints, (joint) => ({ ...joint, file: url(joint.file) })),
  };
}

/** The same figure with every second frame only. */
const halved = (figure) => ({ ...figure, movements: mapValues(figure.movements, (views) => mapValues(views, (movement) => (movement.loop ? movement : { ...movement, frames: movement.frames.filter((_, i) => i % 2 === 0) }))) });

const sprite = (id, name, figure) => ({ id, name, component: markRaw(SpriteFigure), figure: markRaw(figure) });

const painted = Object.entries(data).flatMap(([path, raw]) => {
  const figure = load(path, raw);
  const count = figure.movements.walk.side.frames.length;
  if (path.startsWith('./compare/')) return [sprite(figure.id, figure.name, figure)];
  return [
    sprite(figure.id, `Einzelbilder, ${count}`, figure),
    sprite(`${figure.id}-half`, `Einzelbilder, ${count / 2}`, halved(figure)),
    ...(figure.joints ? [{ id: `${figure.id}-joints`, name: 'Glieder, stufenlos', component: markRaw(JointFigure), puppet: markRaw(figure) }] : []),
  ];
});

/** Figures that can work, for the bench at the foot of the page. */
export const workers = painted.filter(({ id, figure }) => figure?.movements.saw && !id.endsWith('-half'));

/** Everything the lab can play. One without a `figure` moves without frames. */
export const variants = [
  ...painted,
  { id: 'mannequin', name: 'Grau, stufenlos', component: markRaw(Mannequin) },
  ...COUNTS.map((count) => sprite(`grey-${count}`, `Grau, ${count} Bilder`, drawnFigure(count))),
];
