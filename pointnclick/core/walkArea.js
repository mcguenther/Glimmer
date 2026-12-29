/**
 * Where a figure can walk: an outline with blocked areas in it (the footprints of furniture). Pure geometry.
 * Points are `[x, y]` in pixels of the scene. Shapes may be concave, and a blocked area may overlap the outline
 * or another one. The edge itself can be walked on.
 */
const EPS = 1e-6;
/** How far off an edge a point may be and still count as on it. */
const ON_EDGE = 1e-3;

const distance = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay);
const between = ([ax, ay], [bx, by], t) => [ax + (bx - ax) * t, ay + (by - ay) * t];
const edgesOf = (points) => points.map((point, i) => [point, points[(i + 1) % points.length]]);

function closestOn([a, b], p) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1);
  return between(a, b, Math.min(1, Math.max(0, t)));
}

export function insideShape(points, [x, y]) {
  let inside = false;
  for (const [[ax, ay], [bx, by]] of edgesOf(points)) {
    if (ay > y !== by > y && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
  }
  return inside;
}

const onEdge = (points, p) => edgesOf(points).some((edge) => distance(closestOn(edge, p), p) <= ON_EDGE);

/** Where along `a`–`b` (0–1) it meets or touches the edge `c`–`d`. */
function meetings([a, b], [c, d]) {
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1];
  const cross = rx * sy - ry * sx;
  const qx = c[0] - a[0], qy = c[1] - a[1];
  const length = rx * rx + ry * ry;
  if (!length) return [];
  if (Math.abs(cross) < EPS) {
    // Parallel: only edges on the same line matter, and there both their ends.
    if (Math.abs(qx * ry - qy * rx) / Math.sqrt(length) > ON_EDGE) return [];
    return [c, d].map(([x, y]) => ((x - a[0]) * rx + (y - a[1]) * ry) / length).filter((t) => t > 0 && t < 1);
  }
  const t = (qx * sy - qy * sx) / cross, u = (qx * ry - qy * rx) / cross;
  return t > 0 && t < 1 && u >= -EPS && u <= 1 + EPS ? [t] : [];
}

/** Prepare an area once per scene; `blocked` is a list of outlines. */
export function createWalkArea(outline, blocked = []) {
  const shapes = [outline, ...blocked];
  const edges = shapes.flatMap(edgesOf);

  const contains = (p) => (insideShape(outline, p) || onEdge(outline, p))
    && !blocked.some((shape) => insideShape(shape, p) && !onEdge(shape, p));

  /** Cut a line wherever it meets an edge. Between two cuts it is walkable as a whole or not at all. */
  const pieces = ([a, b]) => {
    const cuts = [0, ...edges.flatMap((edge) => meetings([a, b], edge)), 1].sort((x, y) => x - y);
    return cuts.slice(1).map((t, i) => [between(a, b, cuts[i]), between(a, b, t)]).filter(([c, d]) => distance(c, d) > ON_EDGE);
  };
  const walkable = (piece) => contains(between(...piece, .5));
  const clear = (a, b) => pieces([a, b]).every(walkable);

  // The edges a figure can really reach, and their ends as the corners of every path.
  const rim = edges.flatMap(pieces).filter(walkable);
  const corners = [];
  for (const p of rim.flat()) if (!corners.some((q) => distance(p, q) <= ON_EDGE)) corners.push(p);
  const links = corners.map(() => []);
  for (let i = 0; i < corners.length; i++) {
    for (let j = i + 1; j < corners.length; j++) {
      if (!clear(corners[i], corners[j])) continue;
      const length = distance(corners[i], corners[j]);
      links[i].push([j, length]);
      links[j].push([i, length]);
    }
  }

  const nearestOf = (candidates, p) => candidates.map((edge) => closestOn(edge, p))
    .reduce((best, q) => (best && distance(best, p) <= distance(q, p) ? best : q), null);
  /** The point itself, or the closest one a figure can stand on. */
  const nearest = (p) => (contains(p) ? p : nearestOf(rim, p));

  /** Shortest way from `start` over the corners (Dijkstra; a scene has a few dozen corners). */
  function explore(start) {
    const cost = corners.map((corner) => (clear(start, corner) ? distance(start, corner) : Infinity));
    const from = corners.map(() => -1);
    const open = new Set(corners.keys());
    while (open.size) {
      let next = -1;
      for (const i of open) if (next < 0 || cost[i] < cost[next]) next = i;
      open.delete(next);
      if (cost[next] === Infinity) break;
      for (const [to, length] of links[next]) {
        if (cost[next] + length < cost[to]) { cost[to] = cost[next] + length; from[to] = next; }
      }
    }
    return { cost, from };
  }

  /**
   * The points to walk through, without the start. A target nobody can stand on, or which cannot be reached,
   * leads as close to it as possible. Empty when the figure is already there.
   */
  function findPath(from, to) {
    const start = nearest(from);
    let goal = nearest(to);
    if (clear(start, goal)) return distance(from, goal) > ON_EDGE ? [goal] : [];
    const { cost, from: before } = explore(start);
    const lastCorner = (p) => corners.reduce((best, corner, i) => {
      const total = cost[i] === Infinity || !clear(corner, p) ? Infinity : cost[i] + distance(corner, p);
      return total < best.total ? { i, total } : best;
    }, { i: -1, total: Infinity }).i;
    let corner = lastCorner(goal);
    if (corner < 0) {
      const reached = rim.filter((edge) => edge.some((end) => corners.some((p, i) => cost[i] < Infinity && distance(p, end) <= ON_EDGE)));
      goal = nearestOf(reached, to) ?? start;
      if (clear(start, goal)) return distance(from, goal) > ON_EDGE ? [goal] : [];
      corner = lastCorner(goal);
    }
    const path = [goal];
    for (; corner >= 0; corner = before[corner]) if (distance(corners[corner], path[0]) > ON_EDGE) path.unshift(corners[corner]);
    return path.filter((p, i) => i > 0 || distance(p, from) > ON_EDGE);
  }

  return { contains, nearest, findPath, clear };
}
