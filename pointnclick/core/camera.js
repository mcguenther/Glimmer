import { between } from './stops.js';

/**
 * The camera looks at a point of the scene, `x` and `y`, from as near as `close`: at 1 the scene just covers the
 * window, at 1.5 everything is half as large again. Only a scene that must be seen whole, such as a
 * close-up, may leave bars. Lengths are in pixels of the scene.
 */

/** The figure moves freely in the middle of the screen, this share of its width. Outside it the camera follows. */
const FREE = .24;
/** Room below the feet and above the head, as shares of the height. */
const BELOW = .08;
const ABOVE = .2;
/** In a conversation: how near at most, the room beside the two, and how far down their heads are. */
const TALK = 1.3;
const BESIDE = 240;
const HEADS = .3;
/** How long the camera takes, sideways and for coming nearer. */
const FOLLOW_MS = 260;
const ZOOM_MS = 300;

/** The nearest value from `low` to `high`; the middle if they don't leave room for one. */
const within = (value, low, high) => (low > high ? (low + high) / 2 : Math.min(Math.max(value, low), high));
const inside = (centre, size, whole) => within(centre, size / 2, whole - size / 2);

/** What a camera shows in a window `[width, height]`; `zoom`: screen pixels for each pixel of the scene. */
export function viewOf({ x, y, close }, [windowWidth, windowHeight], scene) {
  const zoom = Math[scene.closeup || scene.whole ? 'min' : 'max'](windowWidth / scene.width, windowHeight / scene.height) * close;
  const [width, height] = [windowWidth / zoom, windowHeight / zoom];
  return { zoom, width, height, left: inside(x, width, scene.width) - width / 2, top: inside(y, height, scene.height) - height / 2 };
}

/** How near the camera comes to a figure that stands at `point`. */
const closeAt = ({ zoom }, point) => (zoom ? between(zoom.stops, point[zoom.along === 'y' ? 1 : 0])[0] : 1);

const settledIn = (camera, window, scene) => {
  const { left, top, width, height } = viewOf(camera, window, scene);
  return { close: camera.close, x: left + width / 2, y: top + height / 2 };
};

/** Where the camera has to go for a figure `{ x, y, head }`, coming from `camera`. */
export function aim(camera, { x, y, head }, window, scene) {
  const close = closeAt(scene, [x, y]);
  const { width, height } = viewOf({ x, y, close }, window, scene);
  return settledIn({
    close,
    x: within(camera.x, x - width * FREE / 2, x + width * FREE / 2),
    // As low as the head allows, because the floor is what the player clicks.
    y: within(scene.height - height / 2, y - height * (.5 - BELOW), head + height * (.5 - ABOVE)),
  }, window, scene);
}

/** Where the camera has to go for two who talk: near, but with both in the picture and their heads above the replies. */
export function aimAtBoth(figure, other, window, scene) {
  const base = closeAt(scene, [figure.x, figure.y]);
  const whole = viewOf({ x: 0, y: 0, close: 1 }, window, scene).width;
  const close = within(whole / (Math.abs(figure.x - other.x) + 2 * BESIDE), 1, Math.max(TALK, base));
  const { height } = viewOf({ x: 0, y: 0, close }, window, scene);
  return settledIn({ close, x: (figure.x + other.x) / 2, y: Math.min(figure.head, other.head) + height * (.5 - HEADS) }, window, scene);
}

function ease(value, target, ms, time, enough) {
  const next = target + (value - target) * Math.exp(-ms / time);
  return Math.abs(next - target) < enough ? target : next;
}

/** The camera `ms` later. It eases towards its target and settles exactly on it. */
export const follow = (camera, target, ms) => ({
  close: ease(camera.close, target.close, ms, ZOOM_MS, .0015),
  x: ease(camera.x, target.x, ms, FOLLOW_MS, .1),
  y: ease(camera.y, target.y, ms, FOLLOW_MS, .1),
});

export const sameShot = (a, b) => a.close === b.close && a.x === b.x && a.y === b.y;
