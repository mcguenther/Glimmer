import { scaleAt } from './perspective.js';
import { createWalkArea } from './walkArea.js';

const FACINGS = ['left', 'right', 'toward', 'away'];
/** What `player/sound.js` can make. */
const SURFACES = ['wood', 'stone', 'grass'];
const AMBIENCES = ['room', 'evening', 'rain'];
const isPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const isShape = (points) => Array.isArray(points) && points.length >= 3 && points.every(isPoint);

/** Half the width of a walking figure at full size. Nobody comes closer to a footprint than that. */
const CLEARANCE = 80;
const ROUND = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);

/** The smallest convex shape round the points. */
function hull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const chain = [];
    for (const p of list) {
      while (chain.length > 1) {
        const [a, b] = chain.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        chain.pop();
      }
      chain.push(p);
    }
    return chain.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** The ground a piece takes away from walking: its footprint and the room a figure needs beside it. */
export const blockedBy = (footprint, depth) => hull(footprint.flatMap(([x, y]) => {
  const room = CLEARANCE * scaleAt(depth, y);
  return ROUND.map(([dx, dy]) => [x + dx * room, y + dy * room / depth.foreshortening]);
}));

/** The walk area of a scene: its floor without what stands on it. Footprints are taken as convex. */
export const walkAreaOf = ({ floor, depth, pieces }) => createWalkArea(floor, pieces
  .filter((piece) => piece.footprint).map((piece) => blockedBy(piece.footprint, depth)));

const isBox = (box) => Array.isArray(box) && box.length === 4 && box[0] < box[2] && box[1] < box[3];
const isPair = (value) => isPoint(value) && value.every((part) => part > 0);
const isSize = (value) => value > 0 || isPair(value);

/** What each kind of effect needs, as `[test, sentence]`. */
const EFFECTS = {
  particles: [
    [({ box }) => isBox(box), 'the box must be [left, top, right, bottom]'],
    [({ count }) => Number.isInteger(count) && count > 0 && count <= 60, 'count must be 1 to 60'],
    [({ size }) => isSize(size), 'needs a size'],
    [({ colors }) => Array.isArray(colors) && colors.length > 0, 'needs colors'],
    [({ drift }) => drift === undefined || isPoint(drift), 'drift must be [x, y] per second'],
    [({ shape }) => [undefined, 'dot', 'leaf', 'glow', 'rain'].includes(shape), 'shape must be dot, leaf, glow or rain'],
  ],
  light: [
    [({ at }) => isPoint(at), 'needs a position'],
    [({ radius }) => isSize(radius), 'needs a radius'],
    // The fade is made by adding the transparency to the colour.
    [({ color }) => /^#[0-9a-f]{6}$/i.test(color), 'the color must be written like #ffcc88'],
    [({ strength }) => strength > 0 && strength <= 1, 'strength must be between 0 and 1'],
    [({ motion }) => [undefined, 'pulse', 'flicker'].includes(motion), 'motion must be pulse or flicker'],
    [({ blend }) => [undefined, 'screen', 'soft-light'].includes(blend), 'blend must be screen or soft-light'],
  ],
  sway: [
    [({ pivot }) => isPoint(pivot), 'needs a pivot'],
    [({ angle }) => angle > 0 && angle <= 45, 'the angle must be up to 45 degrees'],
    [({ period }) => period > 0, 'needs a period'],
  ],
  /** One turn when the piece appears: `turns` lists `[ms, degrees]`. */
  turn: [
    [({ pivot }) => isPoint(pivot), 'needs a pivot'],
    [({ turns }) => Array.isArray(turns) && turns.length > 1 && turns.every(isPoint) && turns[0][0] === 0 && turns.every(([ms], i) => i === 0 || ms > turns[i - 1][0]), 'needs turns: [ms, degrees], beginning at 0'],
  ],
  figureLight: [
    [({ stops, along, at, radius, box }) => (stops
      ? ['x', 'y'].includes(along) && stops.length > 0 && stops.every((stop, i) => stop.length === 3
        && stop.every(Number.isFinite) && (i === 0 || stop[0] > stops[i - 1][0]))
      : (isPoint(at) && isPair(radius)) || isBox(box)), 'needs rising stops along x or y, a spot with a radius, or a box'],
  ],
};

function checkEffects({ effects = {}, pieces = [], floorSound, ambience, tick }) {
  const problems = [];
  for (const [kind, list] of Object.entries(effects)) {
    if (!EFFECTS[kind]) { problems.push(`effects: there is no ${kind}`); continue; }
    list.forEach((effect, i) => {
      const name = `${kind} ${effect.id ?? effect.piece ?? i + 1}`;
      for (const [fits, sentence] of EFFECTS[kind]) if (!fits(effect)) problems.push(`${name}: ${sentence}`);
      if (effect.when !== undefined && typeof effect.when !== 'object') problems.push(`${name}: when must be a condition`);
      if (effect.baseline !== undefined && !Number.isFinite(effect.baseline)) problems.push(`${name}: the baseline must be a number`);
      if (['sway', 'turn'].includes(kind) && !pieces.some(({ id }) => id === effect.piece)) problems.push(`${name}: there is no such piece`);
    });
  }
  if (floorSound !== undefined && !SURFACES.includes(floorSound)) problems.push(`floorSound must be one of ${SURFACES.join(', ')}`);
  if (ambience !== undefined && !AMBIENCES.includes(ambience)) problems.push(`ambience must be one of ${AMBIENCES.join(', ')}`);
  if (tick !== undefined && typeof tick.when !== 'object') problems.push('tick: needs a condition in when');
  return problems;
}

/** The camera comes nearer, from 1 (the whole scene) to 2, depending on where the figure is. */
const isZoom = ({ along, stops }) => ['x', 'y'].includes(along) && Array.isArray(stops) && stops.length > 0
  && stops.every((stop, i) => isPoint(stop) && stop[1] >= 1 && stop[1] <= 2 && (i === 0 || stop[0] > stops[i - 1][0]));

/** Writing in the picture; the words are in the texts, so that they exist in every language. */
const checkSigns = (signs) => signs.filter(({ id, at, width, height, size, color, baseline, written }) => !(id && isPoint(at) && width > 0 && Number.isFinite(baseline) && (written ? height > 0 : size > 0 && color)))
  .map(({ id }) => `sign ${id}: needs id, at (its centre), width, baseline, and size and color, or height if it is written by hand`);

/** Everything that is wrong with the data of a scene, as a list of sentences. A `closeup` has no figure and so no floor. */
export function checkScene(scene) {
  const problems = checkSigns(scene.signs ?? []);
  const { width, height, depth, floor, start, pieces = [], closeup, view } = scene;
  if (!(width > 0 && height > 0)) return ['the scene needs a width and a height'];
  if (closeup) {
    if (view && !(isPoint(view.at) && view.close >= 1)) problems.push('view: needs a point and how near the camera is, at least 1');
    for (const { target, to, shape } of [...scene.hotspots ?? [], ...scene.exits ?? []]) if (!isShape(shape)) problems.push(`${target ?? to}: the shape needs at least three points`);
    for (const { id, box, baseline } of pieces) if (!isBox(box) || !Number.isFinite(baseline)) problems.push(`${id}: needs a box and a baseline`);
    return [...problems, ...checkEffects(scene)];
  }
  if (!isShape(floor)) return ['the floor needs at least three points'];
  const within = ([x, y]) => x >= 0 && x <= width && y >= 0 && y <= height;
  if (!floor.every(within)) problems.push('the floor leaves the picture');
  if (!(depth?.far?.y < depth?.near?.y)) problems.push('depth: far must be higher up in the picture than near');
  else if (!(depth.far.scale > 0 && depth.far.scale <= depth.near.scale)) problems.push('depth: figures must grow towards the viewer');
  if (!(depth?.foreshortening >= 1)) problems.push('depth: foreshortening must be at least 1');
  const ids = new Set();
  for (const { id, box, baseline, footprint } of pieces) {
    if (ids.has(id)) problems.push(`${id}: used twice`);
    ids.add(id);
    if (!(Array.isArray(box) && box.length === 4 && box[0] < box[2] && box[1] < box[3])) problems.push(`${id}: the box must be [left, top, right, bottom]`);
    if (!Number.isFinite(baseline)) problems.push(`${id}: needs a baseline`);
    if (footprint === undefined) continue;
    if (!isShape(footprint)) { problems.push(`${id}: the footprint needs at least three points`); continue; }
    const ys = footprint.map(([, y]) => y);
    if (baseline < Math.min(...ys) || baseline > Math.max(...ys)) problems.push(`${id}: the baseline must lie within the footprint`);
  }
  if (scene.zoom !== undefined && !isZoom(scene.zoom)) problems.push('zoom needs rising stops along x or y, each from 1 to 2');
  problems.push(...checkEffects(scene));
  if (problems.length) return problems;
  const area = walkAreaOf(scene);
  if (!isPoint(start?.at) || !area.contains(start.at)) return ['the start is not on the floor'];
  const { hotspots = [], exits = [], entries = {} } = scene;
  const reachable = (at) => isPoint(at) && area.contains(at) && area.nearest(at) === at
    && (area.findPath(start.at, at).at(-1) ?? at).every((value, i) => Math.abs(value - at[i]) < .01);
  for (const { target, to, shape, stand, facing } of [...hotspots, ...exits]) {
    const name = target ?? `exit to ${to}`;
    if (!isShape(shape)) problems.push(`${name}: the shape needs at least three points`);
    if (!reachable(stand)) problems.push(`${name}: nobody can walk to where it is used`);
    if (!FACINGS.includes(facing)) problems.push(`${name}: facing must be one of ${FACINGS.join(', ')}`);
  }
  for (const [from, { at }] of Object.entries(entries)) if (!reachable(at)) problems.push(`entry from ${from}: not on the floor`);
  return problems;
}
