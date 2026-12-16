import { createRoomSession } from '../../src/game/roomSession.js';
import { normalizeSettings } from '../../src/engine/save.js';

function requireStep(ok, step) {
  if (!ok) throw new Error(step);
}

function install(store, fixture) {
  const { room, interaction, needs } = fixture.goal;
  store.select(needs);
  requireStep(store.useInteraction(room, { id: interaction }, store.state.selected), 'insert');
  store.select(null);
}

/** Prepare in a detached session. A failed action never replaces the current run. */
export function checkpoint(fixture, step) {
  const { rooms, goal, tuning } = fixture;
  const store = createRoomSession(rooms, fixture);
  if (step === 'start') return store;
  requireStep(['empty', 'carrying', 'inserted', 'partial', 'echo', 'memory'].includes(step), 'checkpoint');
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
  else install(store, fixture);
  if (step === 'partial') {
    requireStep(store.tune('change', { ...tuning.start, pitch: .8 }) && !store.state.save.puzzle.result, 'partial');
    store.leave();
    requireStep(store.visit(goal.room), 'return');
  }
  if (step === 'echo' || step === 'memory') {
    requireStep(store.tune('change', tuning.target) && store.acknowledgeTuning(), 'tuning');
    store.leave();
    requireStep(store.visit(fixture.echo.room), 'echo');
    if (step === 'memory') requireStep(store.markFound(fixture.echo.room, { id: fixture.echo.item }), 'memory');
  }
  return store;
}

export function snapshot(store, revision, lang) {
  const { save, settings, entries } = store.state;
  return JSON.stringify({ version: 1, revision, lang, save, settings, entries });
}

/** Rebuild via legal finds and use. Reject contradictory inventories, locks or outcomes. */
export function restore(fixture, revision, raw) {
  const data = JSON.parse(raw);
  requireStep(data.version === 1 && data.revision === revision && ['en', 'de'].includes(data.lang), 'version');
  const { save } = data;
  const store = checkpoint(fixture, 'start');
  for (const [room, ids] of Object.entries(save.found)) {
    requireStep(Array.isArray(ids) && store.visit(room), 'room');
    if (!store.state.save.searching) requireStep(store.search(), 'search');
    for (const id of ids) {
      // The response can only be collected after the installed console has been tuned.
      if (room === fixture.echo.room && id === fixture.echo.item) continue;
      requireStep(store.markFound(room, { id }), 'find');
    }
    store.leave();
    if (store.state.save.location) store.leave();
  }
  if (save.puzzle) {
    store.visit(fixture.goal.room);
    install(store, fixture);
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
  if (save.location !== null) {
    requireStep(store.visit(save.location), 'location');
    if (save.searching && !store.state.save.searching) requireStep(store.search(), 'search');
  }
  requireStep(JSON.stringify(store.state.save) === JSON.stringify(save), 'inconsistent save');
  const known = new Set([...Object.keys(fixture.entryLines), ...Object.keys(fixture.ui[data.lang].entryText)]);
  requireStep(Array.isArray(data.entries) && data.entries.every(key => known.has(key)), 'entries');
  store.state.entries = [...new Set(data.entries)];
  store.state.settings = normalizeSettings(data.settings);
  return { store, lang: data.lang };
}
