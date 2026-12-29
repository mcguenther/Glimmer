import { scaleAt } from './perspective.js';

/** Pixels per second at full size. */
export const WALK_SPEED = 330;
export const RUN_SPEED = 760;
/** Long pauses, such as a hidden tab, are cut into small steps, because speed depends on where the figure is. */
const STEP_MS = 20;

/** A figure on the floor. `travelled` is the way walked in pixels at full size; the gait follows it, never the clock. */
export const createWalker = ([x, y], facing = 'right') => ({ x, y, facing, path: [], travelled: 0, running: false });

export const isWalking = (walker) => walker.path.length > 0;

/** Send the figure somewhere. It turns around at once, also in the middle of a walk. */
export const walkTo = (walker, area, target, running = false) => ({ ...walker, running, path: area.findPath([walker.x, walker.y], target) });

/** Sideways unless the way leads clearly into the picture or out of it. */
export function facingOf(dx, dy, foreshortening) {
  const deep = dy * foreshortening;
  if (Math.abs(deep) > Math.abs(dx) * 1.4) return deep < 0 ? 'away' : 'toward';
  return dx < 0 ? 'left' : 'right';
}

/** The figure `ms` later. It walks slower on screen the smaller it is, and slower still into the picture. */
export function advance(walker, depth, ms) {
  let { x, y, facing, travelled } = walker;
  const speed = walker.running ? RUN_SPEED : WALK_SPEED;
  const path = [...walker.path];
  for (let left = ms; left > 0 && path.length; left -= STEP_MS) {
    const scale = scaleAt(depth, y);
    let budget = speed * Math.min(left, STEP_MS) / 1000;
    while (budget > 0 && path.length) {
      const [tx, ty] = path[0];
      const dx = tx - x, dy = ty - y;
      const way = Math.hypot(dx, dy * depth.foreshortening) / scale;
      if (way > 0) facing = facingOf(dx, dy, depth.foreshortening);
      const part = way > budget ? budget / way : 1;
      if (part === 1) { [x, y] = path.shift(); } else { x += dx * part; y += dy * part; }
      travelled += Math.min(way, budget);
      budget -= way;
    }
  }
  return { x, y, facing, path, travelled, running: walker.running };
}
