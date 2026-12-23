import { allItemsFound, collectableItems, interactionOutcome } from './progress.js';

export function emptyRoomVisit() {
  return { location: null, searching: false, found: {}, used: {}, inventory: [], consumed: [] };
}

export function visitRoom(state, rooms, roomId) {
  if (!Object.hasOwn(rooms, roomId) || state.location === roomId) return state;
  const gate = rooms[roomId].requires;
  if (gate && !gateOpen(gate, state)) return state;
  return { ...state, location: roomId, searching: startsSearching(roomForVisit(rooms[roomId], state), state) };
}

/** What has to happen first: `{ puzzle: true }`, `{ room, interaction }` or `{ room, item }`. None of it can be undone. */
function gateOpen(gate, state) {
  if (gate.puzzle) return Boolean(state.puzzle?.result);
  return Boolean(gate.interaction ? state.used[gate.room]?.includes(gate.interaction) : state.found[gate.room]?.includes(gate.item));
}

/** A room with a search on request opens quietly. A search that is under way continues on return. */
function startsSearching(room, state) {
  if (!room.searchOnRequest) return !room.exitBox;
  const found = state.found[room.id] ?? [];
  return (room.targets ?? room.items).some(({ id }) => found.includes(id)) && !allItemsFound(room, found);
}

export function enterSearch(state, rooms) {
  const room = roomForVisit(rooms[state.location], state);
  if (!(room?.exitBox || room?.searchOnRequest) || state.searching || allItemsFound(room, state.found[state.location])) return state;
  return { ...state, searching: true };
}

export function leaveArea(state, rooms) {
  const nested = state.searching && rooms[state.location]?.exitBox;
  return { ...state, searching: false, location: nested ? state.location : null };
}

/**
 * How far a room's searches are. A room can have `laterSearches`: `[{ id, after, items }]`. Each opens once
 * the search before it is complete and its gate `after` is open, so no reward ever waits for a later search.
 * Everything is derived from saved facts; there is no flag that could disagree with them.
 */
function searchProgress(room, state) {
  const searches = [{ id: null, items: room.items }, ...(room.laterSearches ?? [])];
  const complete = ({ items }) => allItemsFound({ items }, state.found[room.id]);
  let current = 0;
  while (searches[current + 1] && complete(searches[current]) && gateOpen(searches[current + 1].after, state)) current++;
  return { searches, current, finished: complete(searches[current]) };
}

/** Is a later search `open` (its room has changed) and is it `finished`? */
export function laterSearch(room, state, searchId) {
  const { searches, current, finished } = searchProgress(room, state);
  const index = searches.findIndex(({ id }) => id === searchId);
  if (index < 0) return { open: false, finished: false };
  return { open: index <= current, finished: index < current || (index === current && finished) };
}

/**
 * The room as this visit shows it. Only the current search is listed (`targets`); earlier finds stay removed
 * and the things of a search that is still to come are patched over (`hidden`). `change` names the search
 * whose sign of change belongs in the picture.
 */
export function roomForVisit(room, state) {
  if (!room?.laterSearches) return room;
  const { searches, current, finished } = searchProgress(room, state);
  const { id, items } = searches[current];
  return {
    ...room,
    items: searches.slice(0, current + 1).flatMap(search => search.items),
    targets: items,
    hidden: [...(room.hidden ?? []), ...searches.slice(current + 1).flatMap(search => search.items)],
    change: finished ? null : id,
  };
}

export function findRoomItem(state, rooms, roomId, itemId) {
  if (state.location !== roomId || !Object.hasOwn(rooms, roomId)) return state;
  const room = roomForVisit(rooms[roomId], state);
  if (!state.searching) return state;
  const found = state.found[roomId] ?? [];
  if (!collectableItems(room, found, state.used[roomId]).includes(itemId)) return state;

  const item = room.items.find((entry) => entry.id === itemId);
  const nextFound = [...found, itemId];
  // A completed search can grant several keepsakes in one atomic transition.
  const rewards = room.rewardOnComplete
    ? (allItemsFound(room, nextFound) ? room.items : [])
    : [item];
  const known = new Set([...state.inventory, ...state.consumed].map(entry => entry.id));
  const grants = rewards.filter(entry => entry.inventory && entry.inventorySource !== 'dialogue' && !known.has(entry.id))
    .map(entry => ({ room: roomId, id: entry.id }));
  return {
    ...state,
    searching: !(room.exitBox || room.searchOnRequest) || !allItemsFound(room, nextFound),
    found: { ...state.found, [roomId]: nextFound },
    inventory: grants.length ? [...state.inventory, ...grants] : state.inventory,
  };
}

/** An authored handover belongs to one room and may require the search with its item to be complete. */
export function handoverAvailable(state, rooms, handover) {
  if (!handover || state.location !== handover.room) return false;
  const room = rooms[handover.room];
  const search = [room, ...(room?.laterSearches ?? [])].find(entry => entry?.items.some(({ id }) => id === handover.itemId)) ?? room;
  const item = search?.items.find(entry => entry.id === handover.itemId) ?? room?.handoverItem;
  return Boolean(item?.inventory && item.id === handover.itemId && item.inventorySource === 'dialogue')
    && (!handover.searchRequired || allItemsFound(search, state.found[handover.room]));
}

/** Commit the handover when its line finishes. A spent physical item also counts as received. */
export function giveDialogueItem(state, rooms, handover, lineId) {
  if (!handoverAvailable(state, rooms, handover) || handover.afterLineId !== lineId) return state;
  const { room, itemId } = handover;
  if ([...state.inventory, ...state.consumed].some(entry => entry.id === itemId)) return state;
  return { ...state, inventory: [...state.inventory, { room, id: itemId }] };
}

/** The renderer and the action guard share the same search prerequisite. */
export function interactionsAvailable(room, found) {
  return !room.searchFirst || allItemsFound(room, found);
}

export function useRoomItem(state, rooms, roomId, interactionId, selectedItemId) {
  if (state.location !== roomId || !Object.hasOwn(rooms, roomId)) return state;

  if (!interactionsAvailable(rooms[roomId], state.found[roomId])) return state;
  const used = state.used[roomId] ?? [];
  const spot = (rooms[roomId].interactions ?? []).find((entry) => entry.id === interactionId);
  if (!spot || interactionOutcome(spot, used, selectedItemId) !== 'use') return state;

  const index = state.inventory.findIndex((entry) => entry.id === selectedItemId);
  if (index === -1) return state;

  const next = { ...state, used: { ...state.used, [roomId]: [...used, interactionId] } };
  // A tool stays in the case, as with a fixture.
  if (spot.keep) return next;
  return {
    ...next,
    inventory: state.inventory.filter((_, position) => position !== index),
    consumed: [...state.consumed, { ...state.inventory[index], by: roomId }],
  };
}

/**
 * Use a carried item on a fixture outside the rooms, once per fixture. A tool marked `keep` stays in the
 * case; `grants` puts one new item into the case. `place` is `{ place, fixtures: [{ id, needs, keep, grants }] }`.
 */
export function useFixture(state, { place, fixtures }, fixtureId, selectedItemId) {
  const fixture = fixtures.find(entry => entry.id === fixtureId);
  const used = state.used[place] ?? [];
  const item = state.inventory.find(entry => entry.id === selectedItemId);
  if (state.location || !fixture || !item || used.includes(fixtureId) || fixture.needs !== item.id) return state;
  const received = [...state.inventory, ...state.consumed].some(entry => entry.id === fixture.grants);
  return {
    ...state,
    used: { ...state.used, [place]: [...used, fixtureId] },
    inventory: [
      ...state.inventory.filter(entry => fixture.keep || entry !== item),
      ...(fixture.grants && !received ? [{ room: place, id: fixture.grants }] : []),
    ],
    consumed: fixture.keep ? state.consumed : [...state.consumed, { ...item, by: place }],
  };
}

/** Assemble a single case item, independent of selection order. Never consume a partial match. */
export function assembleItem(state, recipe, first, second) {
  if (!recipe || !first || !second || first === second ||
      !recipe.inputs.includes(first) || !recipe.inputs.includes(second)) return state;
  const parts = state.inventory.filter(entry => recipe.inputs.includes(entry.id));
  if (parts.length !== 2 || parts[0].id === parts[1].id ||
      [...state.inventory, ...state.consumed].some(entry => entry.id === recipe.output)) return state;
  return {
    ...state,
    inventory: [...state.inventory.filter(entry => !parts.includes(entry)), { room: 'case', id: recipe.output }],
    consumed: [...state.consumed, ...parts.map(entry => ({ ...entry, by: recipe.output }))],
  };
}
