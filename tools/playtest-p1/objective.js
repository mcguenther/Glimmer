import { interactionsAvailable } from '../../src/engine/roomVisit.js';

/** What the player should do next. It picks the task in the bar, Pip's help and the line on entering a room. */
export function objectiveOf(fixture, { save, upper, inspected }) {
  const { echo, transfer, circuit, recipe, rooms, goal: { room, interaction, needs } } = fixture;
  const { location } = save;
  const found = id => save.found[id] ?? [];
  const used = id => save.used[id] ?? [];
  const holds = id => save.inventory.some(entry => entry.id === id);
  if (found(echo.room).includes(echo.item)) {
    if (save.circuit?.result) return 'finished';
    if (!upper) return 'ascend';
    if (found(transfer.room).includes(transfer.target)) {
      const bench = circuit.room;
      if (location !== bench) return 'transferDone';
      if (used(bench).includes(circuit.interaction)) return 'connect';
      if (!interactionsAvailable(rooms[bench], found(bench))) return 'clearBench';
      return holds(recipe.output) ? 'socket' : 'assemble';
    }
    if (used(transfer.room).includes(transfer.interaction)) return 'prism';
    if (holds(transfer.needs)) return location === transfer.room ? 'light' : 'bringLight';
    if (location === transfer.source) return 'garden';
    return location === transfer.room ? 'dark' : 'seekLight';
  }
  if (save.puzzle?.result) return location === echo.room ? 'echoCue' : 'returnCue';
  if (used(room).includes(interaction)) return 'tune';
  const carrying = holds(needs);
  const ready = interactionsAvailable(rooms[room], found(room));
  if (!location) return carrying ? 'carry' : ready ? 'need' : 'intro';
  if (location !== room) return carrying ? 'returnWith' : 'cabinet';
  if (!ready) return save.searching ? 'search' : 'explore';
  if (carrying) return 'use';
  return inspected?.roomId === room && inspected.spotId === interaction ? 'need' : 'uncovered';
}
