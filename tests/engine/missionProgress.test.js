import { describe, expect, it } from 'vitest';
import { adventureKey, missionProgress, shelfFinds } from '../../src/engine/missionProgress.js';
import { emptySave } from '../../src/engine/save.js';

const storageOf = entries => ({ getItem: key => entries[key] ?? null });
const id = 'some-mission';
const adventure = { id, play: 'adventure', rooms: ['hall', 'attic'] };
const old = { ...emptySave(id), room: 2, found: { hall: ['key', 'cup'] } };
const run = (found, finished) => JSON.stringify({ version: 3, finished, save: { found } });

describe('progress outside the game', () => {
  it('reads a mission played room by room from its save', () => {
    const storage = storageOf({ [`glimmer:save:${id}`]: JSON.stringify(old) });
    expect(missionProgress(storage, { id, rooms: 3 })).toEqual({ started: true, finished: false, done: 2, found: old.found });
    expect(missionProgress(storage, { id, rooms: 2 }).finished).toBe(true);
    expect(missionProgress(storageOf({}), { id, rooms: 3 }).started).toBe(false);
  });

  it('reads an adventure from its own run and ignores the save of the mission it replaced', () => {
    const before = { [`glimmer:save:${id}`]: JSON.stringify(old) };
    expect(missionProgress(storageOf(before), adventure)).toEqual({ started: false, finished: false, done: 0, found: {} });
    const playing = storageOf({ ...before, [adventureKey(id)]: run({ attic: ['hat'] }) });
    expect(missionProgress(playing, adventure)).toEqual({ started: true, finished: false, done: 0, found: { attic: ['hat'] } });
    expect(missionProgress(storageOf({ [adventureKey(id)]: run({}, true) }), adventure).finished).toBe(true);
  });

  it('keeps earlier finds on the shelf and shows each find once', () => {
    const storage = storageOf({ [`glimmer:save:${id}`]: JSON.stringify(old), [adventureKey(id)]: run({ hall: ['cup', 'bell'] }) });
    expect(shelfFinds(storage, adventure).map(({ room, item }) => `${room}/${item}`)).toEqual(['hall/key', 'hall/cup', 'hall/bell']);
  });

  it('survives missing storage and broken runs', () => {
    for (const raw of ['{', 'null', '{"save":1}', '{"save":{"found":{"hall":"cup"}}}']) {
      expect(shelfFinds(storageOf({ [adventureKey(id)]: raw }), adventure)).toEqual([]);
    }
    expect(missionProgress(undefined, adventure).started).toBe(false);
  });
});
