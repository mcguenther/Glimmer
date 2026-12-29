import { createWalkArea } from './walkArea.js';

const isPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const isShape = (points) => Array.isArray(points) && points.length >= 3 && points.every(isPoint);

/** The walk area of a scene: its floor without the footprints of what stands on it. */
export const walkAreaOf = ({ floor, pieces }) => createWalkArea(floor, pieces.filter((piece) => piece.footprint).map((piece) => piece.footprint));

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
  if (!isPoint(start?.at) || !walkAreaOf(scene).contains(start.at)) problems.push('the start is not on the floor');
  return problems;
}
