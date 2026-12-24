import { describe, expect, it } from 'vitest';
import { enterSearch, laterSearch, leaveArea, emptyRoomVisit, findRoomItem, giveDialogueItem, roomForVisit, useFixture, useRoomItem, visitRoom } from '../../src/engine/roomVisit.js';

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

it('opens quietly when the search waits for a request, and continues a search that is under way', () => {
  const areas = { archive: { id: 'archive', searchOnRequest: true, items: [{ id: 'a' }, { id: 'b' }] } };
  let s = visitRoom(emptyRoomVisit(), areas, 'archive');
  expect(s.searching).toBe(false);
  expect(findRoomItem(s, areas, 'archive', 'a')).toBe(s);
  s = leaveArea(enterSearch(s, areas), areas);
  expect(s).toMatchObject({ location: null, searching: false });
  s = findRoomItem(enterSearch(visitRoom(s, areas, 'archive'), areas), areas, 'archive', 'a');
  s = visitRoom(leaveArea(s, areas), areas, 'archive');
  expect(s.searching).toBe(true);
  s = findRoomItem(s, areas, 'archive', 'b');
  expect(s.searching).toBe(false);
  expect(visitRoom(leaveArea(s, areas), areas, 'archive').searching).toBe(false);
});

it('uses a kept tool and a spent key once each on fixtures outside the rooms', () => {
  const place = {
    place: 'passage',
    fixtures: [{ id: 'slot', needs: 'hook', keep: true, grants: 'key' }, { id: 'lock', needs: 'key' }],
  };
  const start = { ...emptyRoomVisit(), inventory: [{ room: 'source', id: 'hook' }, { room: 'source', id: 'spare' }] };
  const use = (state, id, item) => useFixture(state, place, id, item);
  for (const [id, item] of [['slot', 'spare'], ['slot', null], ['lock', 'key'], ['lock', 'hook'], ['other', 'hook']]) {
    expect(use(start, id, item)).toBe(start);
  }
  expect(use({ ...start, location: 'source' }, 'slot', 'hook').used).toEqual({});
  let s = use(start, 'slot', 'hook');
  expect(s.inventory.map(({ id }) => id)).toEqual(['hook', 'spare', 'key']);
  expect(s.consumed).toEqual([]);
  expect(use(s, 'slot', 'hook')).toBe(s);
  s = use(s, 'lock', 'key');
  expect(s.inventory.map(({ id }) => id)).toEqual(['hook', 'spare']);
  expect(s.consumed).toEqual([{ room: 'passage', id: 'key', by: 'passage' }]);
  expect(s.used).toEqual({ passage: ['slot', 'lock'] });
  expect(use(s, 'lock', 'key')).toBe(s);
});

describe('a later search in the same room', () => {
  const attic = {
    id: 'attic', searchOnRequest: true, items: [{ id: 'a' }, { id: 'b' }],
    laterSearches: [
      { id: 'storm', after: { puzzle: true }, items: [{ id: 'c' }, { id: 'gift', inventory: true, inventorySource: 'dialogue' }] },
      { id: 'calm', after: { room: 'attic', item: 'c' }, items: [{ id: 'd' }] },
    ],
  };
  const all = { attic, hall: { id: 'hall', items: [] } };
  const ids = items => items.map(({ id }) => id);
  const shown = state => {
    const { targets, hidden, change } = roomForVisit(attic, state);
    return { targets: ids(targets), hidden: ids(hidden), change };
  };
  const enter = state => visitRoom(state, all, 'attic');
  const collect = (state, ...items) => items.reduce((next, id) => findRoomItem(next, all, 'attic', id), state);
  const solved = state => ({ ...state, puzzle: { result: 'assisted' } });

  it('opens only when the search before it is complete and its gate is open', () => {
    let state = collect(enterSearch(enter(emptyRoomVisit()), all), 'a');
    expect(shown(solved(state))).toEqual({ targets: ['a', 'b'], hidden: ['c', 'gift', 'd'], change: null });
    expect(collect(solved(state), 'c')).toEqual(solved(state));
    state = collect(state, 'b');
    expect(shown(state)).toEqual({ targets: ['a', 'b'], hidden: ['c', 'gift', 'd'], change: null });
    expect(enterSearch(state, all)).toBe(state);
    expect(shown(solved(state))).toEqual({ targets: ['c', 'gift'], hidden: ['d'], change: 'storm' });
  });

  it('leaves things in the picture that can be seen from the start', () => {
    const [storm, calm] = attic.laterSearches;
    const { hidden } = roomForVisit({ ...attic, laterSearches: [{ ...storm, inView: true }, calm] }, emptyRoomVisit());
    expect(ids(hidden)).toEqual(['d']);
  });

  it('waits for a request, continues after leaving midway and hands over its item once', () => {
    const loan = { room: 'attic', itemId: 'gift', searchRequired: true, afterLineId: 'line' };
    let state = solved(collect(enterSearch(enter(emptyRoomVisit()), all), 'a', 'b'));
    state = enter(leaveArea(state, all));
    expect(state.searching).toBe(false);
    state = collect(enterSearch(state, all), 'c');
    expect(giveDialogueItem(state, all, loan, 'line')).toBe(state);
    state = enter(leaveArea(state, all));
    expect(state.searching).toBe(true);
    expect(collect(state, 'a')).toBe(state);
    state = collect(state, 'gift');
    expect(state.inventory).toEqual([]);
    expect(laterSearch(attic, state, 'storm')).toEqual({ open: true, finished: true });
    // The gate of the third search is open already, so it follows at once.
    expect(shown(state)).toEqual({ targets: ['d'], hidden: [], change: 'calm' });
    state = giveDialogueItem(state, all, loan, 'line');
    expect(state.inventory).toEqual([{ room: 'attic', id: 'gift' }]);
    expect(giveDialogueItem(state, all, loan, 'line')).toBe(state);
  });
});

it('keeps a tool that a spot does not use up', () => {
  const areas = { garden: { id: 'garden', items: [{ id: 'can', inventory: true }], interactions: [{ id: 'pot', needs: 'can', keep: true }] } };
  let state = findRoomItem(visitRoom(emptyRoomVisit(), areas, 'garden'), areas, 'garden', 'can');
  expect(useRoomItem(state, areas, 'garden', 'pot', null)).toBe(state);
  state = useRoomItem(state, areas, 'garden', 'pot', 'can');
  expect(state).toMatchObject({ used: { garden: ['pot'] }, inventory: [{ room: 'garden', id: 'can' }], consumed: [] });
  expect(useRoomItem(state, areas, 'garden', 'pot', 'can')).toBe(state);
});
