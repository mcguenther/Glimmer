import { allItemsFound } from '../../src/engine/progress.js';

/** Search orders shown at once; the rest of a longer search waits its turn. */
export const OPEN_ORDERS = 6;

const liftSpots = fixture => Object.fromEntries(fixture.lowerDeck.lift.fixtures.map(spot => [spot.id, spot]));

/** What the preview knows about a run: the facts its next task, its helpers and its script entries depend on. */
export function factsOf(fixture, { save, upper }) {
  const { goal, echo, lowerDeck: { lift, beats } } = fixture;
  const { story } = save;
  const { 'lift-grille': grille, 'lift-panel': panel } = liftSpots(fixture);
  const owned = [...save.inventory, ...save.consumed].map(({ id }) => id);
  const facts = {
    upper: Boolean(upper),
    location: save.location,
    found: id => save.found[id] ?? [],
    used: id => save.used[id] ?? [],
    carries: id => save.inventory.some(entry => entry.id === id),
    owned: id => owned.includes(id),
    searchDone: id => allItemsFound(fixture.rooms[id], save.found[id] ?? []),
    soundDone: Boolean(save.puzzle?.result),
    senderDone: Boolean(save.circuit?.result),
    forkNeeded: story.inspected.includes(goal.interaction),
    liftInspected: lift.fixtures.some(({ id }) => story.inspected.includes(id)),
  };
  facts.liftReady = facts.used(lift.place).includes(panel.id);
  facts.keyTrapped = !facts.used(lift.place).includes(grille.id);
  facts.listClosed = !facts.searchDone(echo.room);
  // The list is done, but nobody knew yet what the fork is for. Now the player can ask Register for it.
  facts.forkToAsk = facts.forkNeeded && story.heard.includes(beats.early) && !facts.owned(goal.needs);
  return facts;
}

/** What the player should do next. It picks the task in the bar, Pip's help and the line on entering a room. */
export function objectiveOf(fixture, state) {
  const facts = factsOf(fixture, state);
  const { goal, echo } = fixture;
  if (facts.senderDone) return 'finished';
  if (facts.upper) return upperObjective(fixture, facts);
  if (facts.location === echo.room) {
    if (facts.soundDone && !facts.found(echo.room).includes(echo.item)) return 'echoCue';
    if (facts.listClosed) return state.save.searching ? 'cabinet' : 'cabinetTalk';
  }
  // The sound and the lift are independent. In the corridor a lift that was looked at comes first.
  const lift = !facts.liftReady && (facts.soundDone || (facts.location !== goal.room && facts.liftInspected));
  if (lift) return facts.carries(liftSpots(fixture)['lift-panel'].needs) ? 'liftKey' : facts.liftInspected ? 'lift' : 'liftLocked';
  if (facts.soundDone) return missingRing(fixture, facts) ?? 'ascend';
  return soundObjective(fixture, facts, state.save.searching);
}

/** Without the magnet, the hints for the lift end differently. */
export function helpTopicOf(fixture, state) {
  const objective = objectiveOf(fixture, state);
  return objective === 'lift' && !factsOf(fixture, state).carries(liftSpots(fixture)['lift-grille'].needs) ? 'liftNoMagnet' : objective;
}

function soundObjective({ goal: { room, interaction, needs } }, facts, searching) {
  const { location } = facts;
  const carrying = facts.carries(needs);
  if (facts.used(room).includes(interaction)) return 'tune';
  const missing = facts.forkToAsk ? 'askFork' : facts.forkNeeded ? 'need' : null;
  if (location !== room) return carrying ? (location ? 'returnWith' : 'carry') : missing ?? 'intro';
  if (!facts.searchDone(room)) return searching ? 'search' : 'explore';
  return carrying ? 'use' : missing ?? 'uncovered';
}

function upperObjective(fixture, facts) {
  const { transfer, circuit, recipe } = fixture;
  const { location } = facts;
  if (location === circuit.room) {
    if (facts.used(circuit.room).includes(circuit.interaction)) return 'connect';
    if (!facts.searchDone(circuit.room)) return 'clearBench';
  }
  const ring = missingRing(fixture, facts);
  if (ring) return ring;
  if (facts.found(transfer.room).includes(transfer.target)) {
    return location !== circuit.room ? 'transferDone' : facts.carries(recipe.output) ? 'socket' : 'assemble';
  }
  if (facts.used(transfer.room).includes(transfer.interaction)) return 'prism';
  if (facts.carries(transfer.needs)) return location === transfer.room ? 'light' : 'bringLight';
  if (location === transfer.source) return 'garden';
  return location === transfer.room ? 'dark' : 'seekLight';
}

/** The ring for the lens is not part of this preview yet. Say so once everything else is ready for it. */
function missingRing({ transfer, circuit, recipe: { inputs, output } }, facts) {
  const missing = facts.found(transfer.room).includes(transfer.target) && facts.searchDone(circuit.room)
    && !facts.owned(output) && !inputs.every(facts.carries);
  return missing ? (facts.soundDone ? 'missingRing' : 'missingRingSound') : null;
}

/** The conversation Register or the ship offers in this state, and which of its replies fit. */
export function storyTalkOf({ goal, echo, dialogue: { conversations } }, facts) {
  let id = null;
  if (facts.location === goal.room && !facts.soundDone) id = 'core.ship-talk';
  else if (facts.location === echo.room && facts.forkToAsk) id = 'cabinet.register-lend-talk';
  else if (facts.location === echo.room && facts.listClosed) id = 'cabinet.register-talk';
  if (!id) return null;
  const known = { ...facts, liftInspected: facts.liftInspected && !facts.liftReady };
  return { id, dialogue: conversations[id], open: choice => !choice.when || known[choice.when] };
}
