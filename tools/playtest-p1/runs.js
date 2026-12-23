import { createRoomSession } from '../../src/game/roomSession.js';
import { normalizeSettings } from '../../src/engine/save.js';
import { arrivalAction, beginArrival, replayArrival } from './arrival.js';
import { objectiveOf } from './objective.js';

function requireStep(ok, step) {
  if (!ok) throw new Error(step);
}

function install(store, { room, interaction, needs }) {
  store.select(needs);
  requireStep(store.useInteraction(room, { id: interaction }, store.state.selected), 'insert');
  store.select(null);
}

/** Prepare in a detached session. A failed action never replaces the current run. */
export function checkpoint(fixture, step, compact = step !== 'upper', handoverId = null) {
  const { goal, tuning, transfer } = fixture;
  const rooms = { ...fixture.rooms };
  if (compact) {
    const source = rooms[transfer.source];
    rooms[source.id] = { ...source, items: source.items.slice(0, 3) };
  }
  const handover = handoverId ? fixture.dialogue.handovers[handoverId] : null;
  if (handover) {
    const room = rooms[handover.room];
    const item = room.items.find(item => item.id === handover.itemId);
    requireStep(item, 'handover item');
    const handoverItem = { ...item, inventorySource: 'dialogue' };
    rooms[room.id] = handover.searchRequired
      ? { ...room, items: room.items.map(entry => entry === item ? handoverItem : entry) }
      : { ...room, items: room.items.filter(entry => entry !== item), handoverItem };
  }
  const store = createRoomSession(rooms, { ...fixture, handovers: handover ? { [handoverId]: handover } : {} });
  const visit = store.visit;
  store.visit = (id) => {
    const arrival = store.state.save.arrival;
    return (!arrival || (!arrival.inside && arrival.phase === 'settled')) && visit(id);
  };
  store.arrival = (action) => {
    const save = store.state.save;
    const next = arrivalAction(save, fixture.arrival, action);
    if (next === save) return false;
    if (action.type === 'install') store.select(null);
    store.state.save = next;
    return true;
  };
  store.rooms = rooms;
  store.compact = compact;
  store.state.upper = ['upper', 'short', 'workshop'].includes(step);
  if (step === 'arrival') store.state.save = beginArrival(store.state.save);
  if (step === 'start' || step === 'arrival') return store;
  requireStep(['empty', 'carrying', 'inserted', 'partial', 'echo', 'memory', 'upper', 'short', 'workshop'].includes(step), 'checkpoint');
  if (step !== 'empty') {
    const source = Object.values(rooms).find((room) => room.items.some(i => i.id === goal.needs));
    requireStep(source && store.visit(source.id), 'source');
    for (const item of source.items) requireStep(store.markFound(source.id, item), 'collect');
    requireStep(store.state.save.inventory.some(entry => entry.id === goal.needs), 'reward');
    store.leave();
  }
  requireStep(store.visit(goal.room), 'visit');
  if (step === 'carrying') return store;
  requireStep(store.search(), 'search');
  for (const item of rooms[goal.room].items) requireStep(store.markFound(goal.room, item), item.id);
  if (step === 'empty') store.inspect(goal.room, goal.interaction);
  else install(store, fixture.goal);
  if (step === 'partial') {
    requireStep(store.tune('change', { ...tuning.start, pitch: .8 }) && !store.state.save.puzzle.result, 'partial');
    store.leave();
    requireStep(store.visit(goal.room), 'return');
  }
  if (step === 'echo' || step === 'memory' || store.state.upper) {
    requireStep(store.tune('change', tuning.target) && store.acknowledgeTuning(), 'tuning');
    store.leave();
    requireStep(store.visit(fixture.echo.room), 'echo');
    if (step !== 'echo') requireStep(store.markFound(fixture.echo.room, { id: fixture.echo.item }), 'memory');
    if (store.state.upper) store.leave();
  }
  if (step === 'workshop') {
    requireStep(store.visit(transfer.source), 'garden');
    for (const item of rooms[transfer.source].items) requireStep(store.markFound(transfer.source, item), 'garden find');
    store.leave();
    requireStep(store.visit(transfer.room), 'deck');
    install(store, transfer);
    requireStep(store.markFound(transfer.room, { id: transfer.target }), 'prism');
    store.leave();
  }
  return store;
}

/** A speaker example at its legal checkpoint, in the scene where the character can be addressed. */
export function exampleRun(fixture, id, searched = false) {
  const { checkpoint: step, scene, handoverId } = fixture.dialogue.examples[id];
  const store = checkpoint(fixture, step, undefined, handoverId);
  if (scene === 'hall') return store;
  requireStep(store.state.save.location === scene || store.visit(scene), `${id}: ${scene}`);
  if (searched && fixture.dialogue.handovers[handoverId]?.searchRequired) {
    for (const item of store.rooms[scene].items) requireStep(store.markFound(scene, item), item.id);
  }
  // The example starts with its conversation, so the room's arrival line is treated as heard.
  store.state.entries = [objectiveOf(fixture, store.state)];
  return store;
}

export function snapshot(store, revision, lang, conversations = {}) {
  const { save, settings, entries } = store.state;
  return JSON.stringify({ version: 1, revision, lang, save, settings, entries, compact: store.compact, upper: store.state.upper, conversations });
}

/** Rebuild via legal finds and use. Reject contradictory inventories, locks or outcomes. */
export function restore(fixture, revision, raw, handoverId = null) {
  const data = JSON.parse(raw);
  requireStep(data.version === 1 && data.revision === revision && ['en', 'de'].includes(data.lang), 'version');
  const { save } = data;
  requireStep(typeof data.compact === 'boolean' && typeof data.upper === 'boolean', 'variant');
  const store = checkpoint(fixture, save.arrival ? 'arrival' : 'start', data.compact, handoverId);
  const handover = handoverId ? fixture.dialogue.handovers[handoverId] : null;
  const received = handover && [...save.inventory, ...save.consumed].some(entry => entry.id === handover.itemId);
  const hasHandover = room => received && handover.room === room;
  function replayHandover(room) {
    if (hasHandover(room)) requireStep(store.completeHandover(handover.eventId, handover.afterLineId), 'handover');
  }
  if (save.arrival) replayArrival(store, save.arrival);
  const { transfer, circuit } = fixture;
  const foundRooms = new Set(Object.keys(save.found));
  if (received) foundRooms.add(handover.room);
  for (const room of foundRooms) {
    if (room === circuit.room || room === transfer.source || room === transfer.room) continue;
    const ids = save.found[room] ?? [];
    requireStep(Array.isArray(ids) && store.visit(room), 'room');
    if (ids.length && !store.state.save.searching) requireStep(store.search(), 'search');
    for (const id of ids) {
      // The response can only be collected after the installed console has been tuned.
      if (room === fixture.echo.room && id === fixture.echo.item) continue;
      requireStep(store.markFound(room, { id }), 'find');
    }
    replayHandover(room);
    store.leave();
    if (store.state.save.location) store.leave();
  }
  if (save.puzzle) {
    store.visit(fixture.goal.room);
    install(store, fixture.goal);
    const { result, values } = save.puzzle;
    requireStep(store.tune(result === 'assisted' ? 'assist' : 'change', values), 'values');
    if (save.announced) requireStep(store.acknowledgeTuning(), 'announcement');
    store.leave();
  }
  const { room, item } = fixture.echo;
  if (save.found[room]?.includes(item)) {
    requireStep(store.visit(room) && store.markFound(room, { id: item }), 'memory');
    store.leave();
  }
  if (data.upper || !data.compact) requireStep(store.found(room).includes(item), 'locked deck');
  store.state.upper = data.upper;
  for (const id of [transfer.source, transfer.room]) {
    const used = id === transfer.room && save.used[id]?.includes(transfer.interaction);
    if (!used && !save.found[id] && !hasHandover(id)) continue;
    requireStep(store.visit(id), 'upper room');
    if (used) install(store, transfer);
    for (const found of save.found[id] ?? []) requireStep(store.markFound(id, { id: found }), 'upper find');
    replayHandover(id);
    store.leave();
  }
  if (save.consumed.some(part => part.by === fixture.recipe.output)) {
    requireStep(store.combine(...fixture.recipe.inputs), 'assembly');
  }
  if (save.found[circuit.room]) {
    requireStep(store.visit(circuit.room), 'workshop');
    for (const id of save.found[circuit.room]) requireStep(store.markFound(circuit.room, { id }), 'bench');
    if (save.used[circuit.room]?.includes(circuit.interaction)) install(store, circuit);
    if (save.circuit) requireStep(store.wire(save.circuit.result === 'assisted' ? 'assist' : 'restore', save.circuit.tiles), 'circuit');
    store.leave();
  }
  if (save.location !== null) {
    requireStep(Boolean(store.rooms[save.location]?.requires) === data.upper, 'floor');
    requireStep(store.visit(save.location), 'location');
    if (save.searching && !store.state.save.searching) requireStep(store.search(), 'search');
  }
  if (save.arrival?.phase === 'settled' && save.arrival.inside) {
    requireStep(!data.upper && store.arrival({ type: 'return' }), 'arrival return');
  }
  // Room visits can be reconstructed in a different order. The order of IDs within each room still matters.
  const roomOrder = entries => Object.fromEntries(Object.keys(entries).sort().map(key => [key, entries[key]]));
  const comparable = state => JSON.stringify({ ...state, found: roomOrder(state.found), used: roomOrder(state.used) });
  requireStep(comparable(store.state.save) === comparable(save), 'inconsistent save');
  const known = new Set([...Object.keys(fixture.dialogue.refs.entry), 'sent']);
  requireStep(Array.isArray(data.entries) && data.entries.every(key => known.has(key)), 'entries');
  store.state.entries = [...new Set(data.entries)];
  store.state.settings = normalizeSettings(data.settings);
  return { store, lang: data.lang, conversations: data.conversations };
}
