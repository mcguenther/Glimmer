import { allItemsFound, collectableItems, interactionOutcome } from './progress.js';

export function emptyRoomVisit() {
  return { location: null, found: {}, used: {}, inventory: [], consumed: [] };
}

export function visitRoom(state, rooms, roomId) {
  if (!Object.hasOwn(rooms, roomId) || state.location === roomId) return state;
  return { ...state, location: roomId };
}

export function findRoomItem(state, rooms, roomId, itemId) {
  if (state.location !== roomId || !Object.hasOwn(rooms, roomId)) return state;
  const room = rooms[roomId];
  const found = state.found[roomId] ?? [];
  if (!collectableItems(room, found, state.used[roomId]).includes(itemId)) return state;

  const item = room.items.find((entry) => entry.id === itemId);
  const known = [...state.inventory, ...state.consumed].some((entry) => entry.id === itemId);
  return {
    ...state,
    found: { ...state.found, [roomId]: [...found, itemId] },
    inventory: item.inventory && !known ? [...state.inventory, { room: roomId, id: itemId }] : state.inventory,
  };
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

  return {
    ...state,
    used: { ...state.used, [roomId]: [...used, interactionId] },
    inventory: state.inventory.filter((_, position) => position !== index),
    consumed: [...state.consumed, { ...state.inventory[index], by: roomId }],
  };
}
