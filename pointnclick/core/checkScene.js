import { scaleAt } from './perspective.js';
import { createWalkArea } from './walkArea.js';

const FACINGS = ['left', 'right', 'toward', 'away'];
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

/** Everything that is wrong with the data of a scene, as a list of sentences. */
export function checkScene(scene) {
  const problems = [];
  const { width, height, depth, floor, start, pieces = [] } = scene;
  if (!(width > 0 && height > 0)) return ['the scene needs a width and a height'];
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
