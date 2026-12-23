/**
 * How Flick is put together: pure data for FlickFigure.vue and for the test that he covers no search item.
 * All positions are pixels of the painting (assets-src/stillgrund/figures/flick.png); its bases have their own.
 */

/** The part of the painting's canvas that the figure takes up in the room (`places.flick` in stage.js). */
export const canvas = [300, 0, 1000, 1000];

/** Where each cut-out part was in its painting: x, y, width, height. */
export const parts = {
  body: [548, 339, 439, 459],
  head: [544, 50, 444, 272],
  nozzle: [194, 431, 110, 221],
  tray: [74, 798, 399, 62],
  hat: [1087, 765, 309, 168],
  spool: [1127, 421, 219, 221],
  'upper-left': [78, 102, 206, 60],
  'fore-left': [86, 251, 259, 80],
  'upper-right': [1088, 103, 244, 59],
  'fore-right': [1094, 241, 298, 101],
  treadle: [126, 606, 517, 327],
  wheel: [1057, 680, 187, 187],
};

/** The point `from` of a part lies at `at`. */
export const placed = {
  treadle: { from: [384, 630], at: [767, 797], scale: 1 / 1.54 },
  wheel: { from: [1151, 773], at: [767, 850], scale: .52 },
  spool: { from: [1237, 532], at: [1022, 610], scale: .56 },
  nozzle: { from: [249, 481], at: [767, 512], scale: .62 },
  tray: { from: [273, 798], at: [767, 709], scale: .74 },
  hat: { from: [1242, 933], at: [767, 716], scale: .5 },
};

/** The hood sits a little lower than in the painting, where a gap kept it apart. */
export const neck = 42;

/** The left arm is drawn mirrored, so its angles read like those of the right one. */
export const arms = {
  right: { shoulder: [963, 467], upper: { from: [1117, 132], length: 190 }, fore: { from: [1116, 291], length: 249 } },
  left: { shoulder: [572, 468], mirrored: true, upper: { from: [106, 132], length: 155 }, fore: { from: [109, 291], length: 209 } },
};

/** Degrees at the shoulder and at the elbow. `reach` takes the hat out of the chamber, `show` holds it out. */
export const poses = {
  rest: { right: [-52, 104], left: [-49, 106] },
  talk: { right: [-54, 84], left: [-68, 83] },
  listen: { right: [-41, 111], left: [-32, 104] },
  reach: { right: [58, 111], left: [-49, 106] },
  show: { right: [-75, 90], left: [-49, 106] },
};

/** The glasses of the hood: x, y, radius. */
export const lenses = [[692, 225, 54], [848, 227, 38]];

/** The search item which Flick keeps safe once it is found: on his hood. */
export const rescued = 'tiny-top-hat';

/** How much of the thumb hat is finished: the brim at first, the crown once the bench is clear, all of it with the lens. */
export const hatStages = [.42, .72, 1];

const rad = Math.PI / 180;
/** Where a point of a part of an arm ends up in a pose, in pixels of the painting. */
export function onArm(side, part, [x, y], [atShoulder, atElbow]) {
  const { shoulder, mirrored, upper, fore } = arms[side];
  const turn = ([px, py], degrees) => [px * Math.cos(degrees * rad) - py * Math.sin(degrees * rad), px * Math.sin(degrees * rad) + py * Math.cos(degrees * rad)];
  // Both paintings show the part lying flat with its joint at the left end.
  let point = [x - (part === 'upper' ? upper : fore).from[0], y - (part === 'upper' ? upper : fore).from[1]];
  if (part === 'fore') {
    point = turn(point, atElbow);
    point[0] += upper.length;
  }
  point = turn(point, atShoulder);
  return [shoulder[0] + (mirrored ? -point[0] : point[0]), shoulder[1] + point[1]];
}
