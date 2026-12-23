/**
 * Loading ahead: which places are one step away, and fetching their pictures once the current place has
 * its own. What a place shows is listed in `placePictures.js`.
 */
import { corridor, vestibule } from './arrival.js';

export const upperHall = 'upper-corridor';
export const liftCloseup = 'lift-closeup';

/**
 * The ship's map: the rooms behind the doors of each corridor and the one through the upper hatch.
 * The corridors draw their doors from it and loading ahead follows it, so a new room goes here.
 */
export function shipOf({ echo, goal, transfer, circuit }) {
  return { lower: [echo.room, goal.room], upper: [transfer.source, transfer.room], hatch: circuit.room };
}

/**
 * The places the player can reach from `place` with one step, on the map of `shipOf`. The lift leads to
 * its close-up until it is repaired, and upstairs afterwards. `ahead` is where the story itself goes next.
 */
export function neighbours(place, { lower, upper, hatch, story = false, liftReady = false, ahead = null }) {
  if (place === vestibule) return [corridor];
  if (place === corridor) return [...lower, liftReady ? upperHall : liftCloseup, ...(story ? [vestibule] : [])];
  if (place === liftCloseup) return [...(liftReady ? [upperHall] : []), corridor];
  if (place === upperHall) return [...upper, hatch, corridor];
  return [...(ahead ? [ahead] : []), lower.includes(place) ? corridor : upperHall];
}

/** One picture, at low priority so that it does not compete with what is on screen; null if it fails. */
export function loadPicture(picture) {
  return new Promise((resolve) => {
    const image = new Image();
    image.fetchPriority = 'low';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    if (typeof picture === 'string') image.src = picture;
    else {
      image.sizes = picture.sizes;
      image.srcset = picture.srcset;
    }
  });
}

/**
 * Loads groups of pictures one group after the other, a few files at a time. A picture is a URL or a
 * responsive `{ srcset, sizes }`. Loaded pictures are held, so the page can show them without asking again.
 */
export function createPreloader(load = loadPicture, lanes = 4) {
  const held = new Map();
  let run = 0;

  function keep(picture) {
    const key = typeof picture === 'string' ? picture : `${picture.srcset} ${picture.sizes}`;
    if (!held.has(key)) {
      held.set(key, load(picture).then((image) => {
        // A failure is forgotten, so a later visit tries again.
        if (!image) held.delete(key);
        return image;
      }));
    }
    return held.get(key);
  }

  return {
    /** No further files are started; those on their way finish. */
    stop() { run++; },
    /** Replaces whatever was waiting. */
    async start(groups) {
      const own = ++run;
      for (const group of groups) {
        const queue = [...group];
        await Promise.all(Array.from({ length: lanes }, async () => {
          while (own === run && queue.length) await keep(queue.shift());
        }));
      }
    },
  };
}
