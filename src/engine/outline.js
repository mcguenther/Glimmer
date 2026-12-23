/** Outlines of painted objects: points `[x, y]` in pixels of the picture, in order around the object. */
const round = (value) => Math.round(value * 1000) / 1000;

/**
 * The outline as a closed SVG path in percent of `box` (`[x0, y0, x1, y1]`). The curve runs through the middle of
 * each side and rounds the corners, so few points follow a painted shape. A point given twice is a sharp corner.
 */
export function outlinePath([x0, y0, x1, y1], points) {
  const at = points.map(([x, y]) => [(x - x0) / (x1 - x0) * 100, (y - y0) / (y1 - y0) * 100]);
  const write = ([x, y]) => `${round(x)} ${round(y)}`;
  const middle = index => at[index].map((value, axis) => (value + at[(index + 1) % at.length][axis]) / 2);
  return `M${write(middle(at.length - 1))}` + at.map((point, index) => `Q${write(point)} ${write(middle(index))}`).join('') + 'Z';
}

/** Whether a point lies inside the outline or at most `tolerance` pixels beside it. */
export function inOutline(points, x, y, tolerance = 0) {
  let inside = false;
  for (const [index, [ax, ay]] of points.entries()) {
    const [bx, by] = points[(index + 1) % points.length];
    const dx = bx - ax, dy = by - ay;
    if (ay > y !== by > y && x < ax + dx * (y - ay) / dy) inside = !inside;
    const along = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(x - ax - along * dx, y - ay - along * dy) <= tolerance) return true;
  }
  return inside;
}
