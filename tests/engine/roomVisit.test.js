import { describe, expect, it } from 'vitest';
import { enterSearch, leaveArea, emptyRoomVisit, findRoomItem, giveDialogueItem, useRoomItem, visitRoom } from '../../src/engine/roomVisit.js';

const rooms = {
  source: { items: [{ id: 'tool', inventory: true }, { id: 'extra' }] },
  destination: { items: [], interactions: [{ id: 'fixture', needs: 'tool' }] },
};

describe('room visits', () => {
  it.each(['source', 'destination'])('allows starting in %s and keeps progress across visits', (start) => {
    let state = visitRoom(emptyRoomVisit(), rooms, start);
    expect(state.location).toBe(start);
    if (start === 'destination') expect(useRoomItem(state, rooms, 'destination', 'fixture', null)).toBe(state);

    state = visitRoom(state, rooms, 'source');
    state = findRoomItem(state, rooms, 'source', 'tool');
    expect(state.inventory).toEqual([{ room: 'source', id: 'tool' }]);

    state = visitRoom(state, rooms, 'destination');
    expect(useRoomItem(state, rooms, 'destination', 'fixture')).toBe(state);
    state = useRoomItem(state, rooms, 'destination', 'fixture', 'tool');
    expect(state.inventory).toEqual([]);
    expect(state.consumed).toEqual([{ room: 'source', id: 'tool', by: 'destination' }]);
    expect(state.used.destination).toEqual(['fixture']);

    state = visitRoom(state, rooms, 'source');
    expect(state.found.source).toEqual(['tool']);
    expect(findRoomItem(state, rooms, 'source', 'tool')).toBe(state);
    state = findRoomItem(state, rooms, 'source', 'extra');
    expect(state.inventory).toEqual([]);

    state = visitRoom(state, rooms, 'destination');
    expect(state.used.destination).toEqual(['fixture']);
    expect(useRoomItem(state, rooms, 'destination', 'fixture', 'tool')).toBe(state);
    expect(state.consumed).toHaveLength(1);
  });

  it('rejects unknown, inactive, wrong-room, and unowned inputs without mutating state', () => {
    const source = visitRoom(emptyRoomVisit(), rooms, 'source');
    expect(visitRoom(source, rooms, 'unlisted')).toBe(source);
    expect(visitRoom(source, rooms, 'toString')).toBe(source);
    expect(findRoomItem(source, rooms, 'source', 'inactive')).toBe(source);
    expect(findRoomItem(source, rooms, 'destination', 'tool')).toBe(source);

    const carrying = findRoomItem(source, rooms, 'source', 'tool');
    expect(useRoomItem(carrying, rooms, 'destination', 'fixture', 'tool')).toBe(carrying);
    const destination = visitRoom(carrying, rooms, 'destination');
    expect(useRoomItem(destination, rooms, 'destination', 'unlisted', 'tool')).toBe(destination);
    expect(useRoomItem(destination, rooms, 'destination', 'fixture', 'extra')).toBe(destination);

    const empty = visitRoom(emptyRoomVisit(), rooms, 'destination');
    expect(useRoomItem(empty, rooms, 'destination', 'fixture', 'tool')).toBe(empty);
  });
});

it('requires the complete local search before use, even on a return with the right item', () => {
  const gated = {
    ...rooms,
    destination: { ...rooms.destination, searchFirst: true, items: [{ id: 'one' }, { id: 'two' }] },
  };
  let state = visitRoom(emptyRoomVisit(), gated, 'destination');
  state = findRoomItem(state, gated, 'destination', 'one');
  state = visitRoom(state, gated, 'source');
  state = findRoomItem(state, gated, 'source', 'tool');
  state = visitRoom(state, gated, 'destination');
  const use = () => useRoomItem(state, gated, 'destination', 'fixture', 'tool');
  expect(use()).toBe(state);
  expect(state.inventory).toHaveLength(1);
  state = findRoomItem(state, gated, 'destination', 'two');
  state = use();
  expect(state.used.destination).toEqual(['fixture']);
  expect(state.inventory).toEqual([]);
  expect(use()).toBe(state);
});

it('separates exploration, interrupted search, room exit and completed search', () => {
  const areas = { lab: { exitBox: [1, 2, 3, 4], items: [{ id: 'a' }, { id: 'b' }] } };
  let s = visitRoom(emptyRoomVisit(), areas, 'lab');
  expect(findRoomItem(s, areas, 'lab', 'a')).toBe(s);
  s = findRoomItem(enterSearch(s, areas), areas, 'lab', 'a');
  s = leaveArea(s, areas);
  expect(s).toMatchObject({ location: 'lab', searching: false });
  s = leaveArea(s, areas);
  expect(s.location).toBeNull();
  s = enterSearch(visitRoom(s, areas, 'lab'), areas);
  s = findRoomItem(s, areas, 'lab', 'b');
  expect(s).toMatchObject({ location: 'lab', searching: false, found: { lab: ['a', 'b'] } });
  expect(enterSearch(s, areas)).toBe(s);
});

it.each([true, false])('awards a dialogue-only item once, including after consumption (search required: %s)', searchRequired => {
  const areas = {
    ...rooms,
    source: {
      items: [{ id: 'tool', inventory: true, inventorySource: 'dialogue' }, { id: 'extra', inventory: true }],
      rewardOnComplete: true,
    },
  };
  const handover = { room: 'source', itemId: 'tool', afterLineId: 'give', searchRequired };
  const give = state => giveDialogueItem(state, areas, handover, 'give');
  const empty = emptyRoomVisit();
  expect(give(empty)).toBe(empty);
  let state = visitRoom(empty, areas, 'source');
  expect(giveDialogueItem(state, areas, handover, 'ask')).toBe(state);
  expect(giveDialogueItem(state, areas, { ...handover, itemId: 'extra' }, 'give')).toBe(state);
  if (searchRequired) {
    expect(give(state)).toBe(state);
    state = findRoomItem(state, areas, 'source', 'tool');
    expect(give(state)).toBe(state);
    state = findRoomItem(state, areas, 'source', 'extra');
    expect(state.inventory.map(entry => entry.id)).toEqual(['extra']);
  }
  state = give(state);
  expect(state.inventory.filter(entry => entry.id === 'tool')).toEqual([{ room: 'source', id: 'tool' }]);
  expect(give(state)).toBe(state);
  state = visitRoom(state, areas, 'destination');
  state = useRoomItem(state, areas, 'destination', 'fixture', 'tool');
  expect(state.consumed).toEqual([{ room: 'source', id: 'tool', by: 'destination' }]);
  state = visitRoom(state, areas, 'source');
  if (!searchRequired) {
    expect(state.found.source).toBeUndefined();
    state = findRoomItem(state, areas, 'source', 'extra');
    state = findRoomItem(state, areas, 'source', 'tool');
  }
  expect(state.inventory.map(entry => entry.id)).toEqual(['extra']);
  expect(give(state)).toBe(state);
});
