import { circuitAction } from '../engine/visitCircuit.js';
import { installTuning, tune } from '../engine/visitTuning.js';
import { reactive } from 'vue';
import { assembleItem, emptyRoomVisit, enterSearch, leaveArea, findRoomItem, giveDialogueItem, handoverAvailable, useFixture, useRoomItem, visitRoom } from '../engine/roomVisit.js';
import { defaultSettings, normalizeSettings } from '../engine/save.js';

/** In-memory room visits with the state interface used by Room and SettingsDialog. */
export function createRoomSession(rooms, { goal, tuning, circuit, recipe, fixtures, handovers = {} } = {}) {
  const state = reactive({ entries: [], selected: null, inspected: null, save: emptyRoomVisit(), settings: defaultSettings() });
  const handover = eventId => Object.hasOwn(handovers, eventId) ? handovers[eventId] : null;
  const update = (next) => {
    if (next === state.save) return false;
    state.save = next;
    return true;
  };

  return {
    state,
    inspect(roomId, spotId) { state.inspected = { roomId, spotId }; },
    found(roomId) { return state.save.found[roomId] ?? []; },
    used(roomId) { return state.save.used[roomId] ?? []; },
    select(id) {
      state.selected = state.save.inventory.some((entry) => entry.id === id) ? id : null;
    },
    combine(first, second) {
      if (!update(assembleItem(state.save, recipe, first, second))) return false;
      state.selected = null;
      return true;
    },
    search() { return update(enterSearch(state.save, rooms)); },
    leave() { return update(leaveArea(state.save, rooms)); },
    visit(roomId) { return update(visitRoom(state.save, rooms, roomId)); },
    markFound(roomId, item) { return update(findRoomItem(state.save, rooms, roomId, item?.id)); },
    canOfferHandover(eventId) { return handoverAvailable(state.save, rooms, handover(eventId)); },
    completeHandover(eventId, lineId) {
      return update(giveDialogueItem(state.save, rooms, handover(eventId), lineId));
    },
    useInteraction(roomId, interaction, selectedItemId) {
      const next = useRoomItem(state.save, rooms, roomId, interaction?.id, selectedItemId);
      if (next === state.save) return false;
      return update(tuning ? installTuning(next, goal, tuning) : next);
    },
    useFixture(fixtureId, selectedItemId) {
      return Boolean(fixtures) && update(useFixture(state.save, fixtures, fixtureId, selectedItemId));
    },
    wire(action, value) { return update(circuitAction(state.save, circuit, action, value)); },
    tune(action, values) {
      return Boolean(tuning) && update(tune(state.save, goal, tuning, action, values));
    },
    acknowledgeTuning() {
      const { save } = state;
      if (!save.puzzle?.result || save.announced || save.location !== goal.room) return false;
      return update({ ...save, announced: true });
    },
    setSettings(patch) { state.settings = normalizeSettings({ ...state.settings, ...patch }); },
    reset() { state.entries = []; state.selected = null; state.inspected = null; state.save = emptyRoomVisit(); },
  };
}
