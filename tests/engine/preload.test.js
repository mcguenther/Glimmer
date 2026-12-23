import { describe, expect, it } from 'vitest';
import { createPreloader, neighbours, upperHall } from '../../tools/playtest-p1/preload.js';
import { corridor, vestibule } from '../../tools/playtest-p1/arrival.js';

const ship = { lower: ['cabinet', 'core'], upper: ['arboretum', 'deck'], hatch: 'workshop' };

describe('neighbouring places', () => {
  it('keeps shut ways out', () => {
    expect(neighbours(vestibule, ship)).toEqual([corridor]);
    expect(neighbours(corridor, ship)).toEqual(['cabinet', 'core']);
    expect(neighbours(upperHall, ship)).toEqual(['arboretum', 'deck', corridor]);
  });

  it('adds each way once it is open', () => {
    expect(neighbours(corridor, { ...ship, liftOpen: true, story: true })).toEqual(['cabinet', 'core', upperHall, vestibule]);
    expect(neighbours(upperHall, { ...ship, hatchOpen: true })).toEqual(['arboretum', 'deck', 'workshop', corridor]);
  });

  it('leads from a room back to its own corridor only', () => {
    expect(neighbours('core', ship)).toEqual([corridor]);
    expect(neighbours('workshop', ship)).toEqual([upperHall]);
  });
});

/** A loader that finishes only when told to. */
function manual() {
  const asked = [];
  const open = new Map();
  return {
    asked,
    load: (url) => new Promise((resolve) => { asked.push(url); open.set(url, resolve); }),
    async finish(url, image = {}) {
      open.get(url)(image);
      await new Promise((resolve) => { setTimeout(resolve); });
    },
  };
}

describe('preloader', () => {
  it('starts the next group only when the one before is there', async () => {
    const { asked, load, finish } = manual();
    createPreloader(load).start([['here-1', 'here-2'], ['next']]);
    await finish('here-1');
    expect(asked).toEqual(['here-1', 'here-2']);
    await finish('here-2');
    expect(asked).toEqual(['here-1', 'here-2', 'next']);
  });

  it('drops what was waiting when the place changes', async () => {
    const { asked, load, finish } = manual();
    const preloader = createPreloader(load, 1);
    preloader.start([['a', 'b'], ['c']]);
    preloader.start([['d']]);
    await finish('a');
    await finish('d');
    expect(asked).toEqual(['a', 'd']);
  });

  it('asks once for a loaded picture and again for a failed one', async () => {
    const { asked, load, finish } = manual();
    const preloader = createPreloader(load);
    preloader.start([['good', 'bad']]);
    await finish('good');
    await finish('bad', null);
    preloader.start([['good', 'bad']]);
    expect(asked).toEqual(['good', 'bad', 'bad']);
  });
});
