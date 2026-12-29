/**
 * The part of a wide scene that is on screen. The scene always covers the window, so there are never bars.
 * All results are in pixels of the scene, except `zoom`: screen pixels per scene pixel.
 */
export function viewOf(scene, windowWidth, windowHeight) {
  const zoom = Math.max(windowWidth / scene.width, windowHeight / scene.height);
  return { zoom, width: windowWidth / zoom, height: windowHeight / zoom };
}

const clamp = (value, max) => Math.min(Math.max(value, 0), Math.max(0, max));

/** The figure moves freely in the middle of the screen, this share of its width. Outside it the camera follows. */
const FREE = .24;
const FOLLOW_MS = 260;

/** Left edge that shows `x` in the middle, for entering a scene. */
export const centred = (x, view, scene) => clamp(x - view.width / 2, scene.width - view.width);

/** Where the left edge has to go for a figure at `x`, coming from `left`. */
export function cameraTarget(left, x, view, scene) {
  const margin = view.width * (1 - FREE) / 2;
  const wanted = Math.min(Math.max(left, x - view.width + margin), x - margin);
  return clamp(wanted, scene.width - view.width);
}

/** The left edge `ms` later. It eases towards its target and settles exactly on it. */
export function follow(left, target, ms) {
  const next = target + (left - target) * Math.exp(-ms / FOLLOW_MS);
  return Math.abs(next - target) < .1 ? target : next;
}

/** Everything above and below that does not fit is cut evenly. */
export const topOf = (view, scene) => (scene.height - view.height) / 2;
