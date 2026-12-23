/**
 * Calm changes of place (owner requirement). Through a door the new place grows softly out of it while the old
 * picture goes dark. Without a door the new picture fades in over the old one, which stays lit underneath.
 * A browser without view transitions changes the place at once.
 */
export const DOOR_MS = 700;
export const FADE_MS = 500;

const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
const STEPS = 30;
const frames = (at) => Array.from({ length: STEPS + 1 }, (_, i) => ({ offset: i / STEPS, ...at(i / STEPS) }));

/** A soft oval starts in the door and grows past the picture, so that its edge never shows as a line. */
export function doorFrames(door, box) {
  const x = door.left + door.width / 2 - box.left, y = door.top + door.height / 2 - box.top;
  const wide = [door.width * 0.7, Math.max(x, box.width - x) * 3.6];
  const high = [door.height * 0.7, Math.max(y, box.height - y) * 3.6];
  return {
    next: frames((p) => {
      const grow = ease(p) ** 3;
      const rx = wide[0] + (wide[1] - wide[0]) * grow, ry = high[0] + (high[1] - high[0]) * grow;
      return { opacity: ease(p / 0.75), maskSize: `${2 * rx}px ${2 * ry}px`, maskPosition: `${x - rx}px ${y - ry}px` };
    }),
    last: frames((p) => ({ filter: `brightness(${1 - 0.88 * ease(p / 0.45)})` })),
  };
}

export const fadeFrames = () => frames((p) => ({ opacity: ease(p) }));

/** The picture and the bar below it change calmly, everything around them at once (`playtest.css`). */
const parts = { 'glimmer-place': (element) => element, 'glimmer-panel': (element) => element.querySelector('.glimmer-bar, .briefing') };
let latest = 0;

/**
 * Run `change` as a change of place.
 *
 * @param {() => void} change
 * @param {object} view `element`: picture and bar; `settle()`: resolves once the new place is on screen;
 *   `door`: the painted door the player chose, if any
 */
export function travel(change, { element, settle, door }) {
  if (!element || !document.startViewTransition) return change();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Where the door is has to be read before it is gone.
  const from = door && !still ? door.getBoundingClientRect() : null;
  const duration = from ? DOOR_MS : FADE_MS;
  const root = document.documentElement;
  const named = new Map();
  const name = () => {
    for (const [key, find] of Object.entries(parts)) {
      const part = find(element);
      const before = named.get(key);
      if (before && before !== part) before.style.viewTransitionName = '';
      if (part) { part.style.viewTransitionName = key; named.set(key, part); }
    }
  };
  const turn = ++latest;
  name();
  root.classList.add('glimmer-travel');
  root.classList.toggle('by-door', Boolean(from));
  root.style.setProperty('--travel', `${duration}ms`);
  const transition = document.startViewTransition(async () => {
    change();
    await settle();
    name();
  });
  const animations = [];
  transition.ready.then(() => {
    const animate = (pseudoElement, keyframes) => animations.push(root.animate(keyframes, { duration, fill: 'both', pseudoElement }));
    if (from) {
      const { next, last } = doorFrames(from, element.getBoundingClientRect());
      animate('::view-transition-new(glimmer-place)', next);
      animate('::view-transition-old(glimmer-place)', last);
    } else animate('::view-transition-new(glimmer-place)', fadeFrames());
    // A held last frame keeps the transition open, and it takes every click until it ends.
    return Promise.all(animations.map((animation) => animation.finished)).then(() => transition.skipTransition());
  }).catch(() => {}); // Skipped, for example in a hidden tab: the place has changed all the same.
  transition.finished.finally(() => {
    // Left alone, a held last frame would also lie on the next change of place.
    for (const animation of animations) animation.cancel();
    if (turn !== latest) return;
    for (const part of named.values()) part.style.viewTransitionName = '';
    root.classList.remove('glimmer-travel', 'by-door');
    root.style.removeProperty('--travel');
  });
}
