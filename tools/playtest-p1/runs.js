import { createRoomSession } from '../../src/game/roomSession.js';
import { roomForVisit } from '../../src/engine/roomVisit.js';
import { normalizeSettings } from '../../src/engine/save.js';
import { savedCounts } from './closing/counts.js';
import { arrivalAction, beginArrival, replayArrival } from './arrival.js';
import { advanceBeat, beginStory, continueEarlierRun, placeOf, playBeat, triggerBeat, validStory, windBeetle } from './lowerDeck.js';

const [grille, panel] = ['lift-grille', 'lift-panel'];

function requireStep(ok, step) {
  if (!ok) throw new Error(step);
}

export const isWinding = ({ winding }, first, second) => first !== second && [first, second].every(id => winding.includes(id));

/** Hear the current story beat to its end, or only up to a saved line of it. */
export function finishBeat(store, until = null) {
  for (;;) {
    const { playing } = store.state.save.story;
    if (!playing || (playing.id === until?.id && playing.line === until.line)) return;
    requireStep(store.advanceBeat(playing.id, playing.line), 'story');
  }
}

function install(store, { room, interaction, needs }, until = null) {
  store.select(needs);
  requireStep(store.useInteraction(room, { id: interaction }, store.state.selected), 'insert');
  store.select(null);
  finishBeat(store, until);
}

function enter(store, room) {
  requireStep(store.visit(room), `visit ${room}`);
  finishBeat(store);
}

/** The targets of the search that is on in this room now. */
function openTargets(store, room) {
  const { targets, items } = roomForVisit(store.rooms[room], store.state.save);
  return targets ?? items;
}

function findAll(store, room) {
  if (!store.state.save.searching) requireStep(store.search(), 'search');
  for (const item of openTargets(store, room)) {
    requireStep(store.markFound(room, item), item.id);
    finishBeat(store);
  }
}

function repair(store, spot) {
  const { needs } = store.lift.fixtures.find(entry => entry.id === spot);
  requireStep(store.useFixture(spot, needs), spot);
  finishBeat(store);
}

/** The session of one run. Story beats start inside the guarded actions, so every way to play triggers them. */
function openRun(fixture, { handoverId, quiet = false }) {
  const { lowerDeck: deck } = fixture;
  const rooms = { ...fixture.rooms };
  if (quiet) {
    // A speaker example has no story beats, so nobody could announce a later search or hand over its reward.
    for (const room of Object.values(rooms).filter(room => room.laterSearches)) {
      const { laterSearches, ...rest } = room;
      rooms[room.id] = { ...rest, hidden: [...(room.hidden ?? []), ...laterSearches.flatMap(search => search.items)] };
    }
  }
  const handover = handoverId ? fixture.dialogue.handovers[handoverId] : null;
  if (handover) {
    const room = rooms[handover.room];
    const item = [...room.items, room.handoverItem].find(item => item?.id === handover.itemId);
    requireStep(item, 'handover item');
    const handoverItem = { ...item, inventorySource: 'dialogue' };
    rooms[room.id] = handover.searchRequired
      ? { ...room, items: room.items.map(entry => entry === item ? handoverItem : entry) }
      : { ...room, items: room.items.filter(entry => entry !== item), handoverItem };
  }
  const store = createRoomSession(rooms, { ...fixture, fixtures: deck.lift, handovers: handover ? { [handoverId]: handover } : {} });
  const { state } = store;
  const apply = (next) => {
    if (next === state.save) return false;
    state.save = next;
    return true;
  };
  const place = () => placeOf(state.save, state.upper);
  const trigger = moment => apply(triggerBeat(state.save, deck, rooms, moment, place()));
  /** Nothing moves on while a beat is spoken; afterwards the action may start the next one. */
  function guard(method, moment, allowed = () => true) {
    const run = store[method];
    store[method] = (...args) => {
      if (state.save.story.playing || !allowed() || run(...args) === false) return false;
      if (moment) trigger(moment);
      return true;
    };
  }
  const { combine, inspect } = store;
  const settled = () => {
    const { arrival } = state.save;
    return !arrival || (!arrival.inside && arrival.phase === 'settled');
  };
  guard('visit', 'enter', settled);
  guard('leave');
  guard('search');
  guard('markFound', 'find');
  guard('useInteraction', 'use');
  guard('useFixture', 'use', () => settled() && !state.upper);
  guard('acknowledgeTuning', 'tuned');
  guard('wire', 'wired');
  Object.assign(store, {
    rooms, lift: deck.lift,
    arrival(action) {
      const next = arrivalAction(state.save, fixture.arrival, action);
      if (next !== state.save && action.type === 'install') store.select(null);
      return apply(next);
    },
    /** What has been looked at stays known: replies and hints refer to it. */
    inspect(room, spot) {
      inspect(room, spot);
      const { story } = state.save;
      if (!story.inspected.includes(spot)) state.save = { ...state.save, story: { ...story, inspected: [...story.inspected, spot] } };
      trigger(room === deck.lift.place ? 'inspect-lift' : 'inspect');
    },
    /** Leave a room whose pictures never came. Its welcome was not heard, so the next visit starts it again. */
    turnBack() {
      const { story } = state.save;
      if (deck.triggers.enter.includes(story.playing?.id)) state.save = { ...state.save, story: { ...story, playing: null } };
      return store.leave();
    },
    playBeat(id, replay) { return apply(playBeat(state.save, deck, rooms, id, replay)); },
    advanceBeat(id, line) { return apply(advanceBeat(state.save, deck, rooms, id, line)); },
    /** The key fits the beetle at any time, but it only keeps ticking for the ship. Both stay in the case. */
    combine(first, second) {
      if (!isWinding(fixture, first, second)) return combine(first, second);
      return apply(windBeetle(state.save, deck, rooms, fixture.winding));
    },
    /** Sends once. Afterwards only the reply can be heard again. */
    send() { return apply(playBeat(state.save, deck, rooms, deck.beats.send)); },
    takeLift() {
      if (state.save.story.playing || state.save.location || !store.used(deck.lift.place).includes(panel)) return false;
      state.upper = !state.upper;
      trigger('lift');
      return true;
    },
  });
  state.upper = false;
  state.save = beginStory(state.save);
  return store;
}

export const steps = ['empty', 'carrying', 'lift', 'inserted', 'partial', 'echo', 'memory', 'upper', 'workshop', 'send', 'deck', 'greeting', 'ending'];

/**
 * Prepare in a detached session. A failed action never replaces the current run. `quiet` is for the speaker
 * examples: their story beats count as over, so only the example's own conversation is heard.
 */
export function checkpoint(fixture, step, handoverId = null, quiet = false) {
  const { goal, tuning, garden, transfer, echo, circuit, recipe } = fixture;
  const store = openRun(fixture, { handoverId, quiet });
  const { state } = store;
  if (step === 'arrival') state.save = beginArrival(state.save);
  else if (step !== 'start') {
    requireStep(steps.includes(step), 'checkpoint');
    prepare();
  }
  if (quiet) state.save = { ...state.save, story: { ...state.save.story, quiet } };
  return store;

  function prepare() {
    const lens = ['workshop', 'send', 'deck', 'greeting', 'ending'].includes(step);
    const upstairs = step === 'upper' || lens;
    // Register only lends the fork once the uncovered console has shown that it is needed.
    enter(store, goal.room);
    findAll(store, goal.room);
    store.inspect(goal.room, goal.interaction);
    if (step === 'empty') return;
    store.leave();
    const source = Object.values(store.rooms).find((room) => room.items.some(i => i.id === goal.needs));
    requireStep(source, 'source');
    enter(store, source.id);
    findAll(store, source.id);
    requireStep(state.save.inventory.some(entry => entry.id === goal.needs), 'reward');
    store.leave();
    if (step === 'lift' || upstairs) {
      store.inspect(store.lift.place, panel);
      finishBeat(store);
      if (step === 'lift') return;
      repair(store, grille);
      repair(store, panel);
    }
    enter(store, goal.room);
    if (step === 'carrying') return;
    install(store, goal);
    if (step === 'partial') {
      requireStep(store.tune('change', { ...tuning.start, pitch: .8 }) && !state.save.puzzle.result, 'partial');
      store.leave();
      enter(store, goal.room);
    }
    if (!['echo', 'memory'].includes(step) && !upstairs) return;
    requireStep(store.tune('change', tuning.target) && store.acknowledgeTuning(), 'tuning');
    finishBeat(store);
    store.leave();
    if (['echo', 'memory'].includes(step) || lens) {
      requireStep(store.visit(echo.room), 'changed room');
      // The changed room is entered at the moment its scene begins, so the test entry plays it.
      if (step === 'echo') return;
      finishBeat(store);
      findAll(store, echo.room);
      if (step === 'memory') return;
      store.leave();
    }
    requireStep(store.takeLift(), 'lift');
    finishBeat(store);
    if (!lens) return;
    enter(store, garden.room);
    findAll(store, garden.room);
    install(store, garden);
    store.leave();
    enter(store, transfer.room);
    findAll(store, transfer.room);
    install(store, transfer);
    findAll(store, transfer.room);
    store.leave();
    if (step === 'workshop') return;
    enter(store, circuit.room);
    findAll(store, circuit.room);
    requireStep(store.combine(...recipe.inputs), 'assembly');
    install(store, circuit);
    requireStep(store.wire('assist'), 'circuit');
    finishBeat(store);
    if (step === 'send') return;
    store.inspect(circuit.room, circuit.interaction);
    finishBeat(store);
    store.leave();
    if (step === 'deck') return;
    const { events, beats } = fixture.lowerDeck;
    enter(store, transfer.room);
    store.inspect(transfer.room, events[beats.confession].after.inspected);
    requireStep(store.playBeat(beats.confession), 'confession');
    finishBeat(store);
    requireStep(store.combine(...fixture.winding), 'beetle');
    finishBeat(store);
    if (step === 'greeting') return;
    requireStep(store.send(), 'send');
    finishBeat(store);
    // Only the last line is left before the closing screen.
    requireStep(store.playBeat(beats.farewell), 'farewell');
    finishBeat(store, { id: beats.farewell, line: events[beats.farewell].lines.length - 1 });
  }
}

/** A speaker example at its legal checkpoint, in the scene where the character can be addressed. */
export function exampleRun(fixture, id, searched = false) {
  const { checkpoint: step, scene, handoverId } = fixture.dialogue.examples[id];
  const store = checkpoint(fixture, step, handoverId, true);
  if (scene === 'hall') return store;
  requireStep(store.state.save.location === scene || store.visit(scene), `${id}: ${scene}`);
  if (searched && fixture.dialogue.handovers[handoverId]?.searchRequired) {
    for (const item of store.rooms[scene].items) requireStep(store.markFound(scene, item), item.id);
  }
  return store;
}

/** `finished` is only for the pages that list progress (src/engine/missionProgress.js), `savedAt` for the player, `counts` for the closing log. */
export function snapshot(store, revision, lang, conversations = {}, finished = false, savedAt = undefined, counts = null) {
  const { save, settings, upper } = store.state;
  return JSON.stringify({ version: 3, revision, lang, savedAt, save, settings, upper, conversations, finished, counts: counts ?? undefined });
}

/** Rebuild via legal finds and use. Reject contradictory inventories, locks or outcomes. */
export function restore(fixture, revision, raw, handoverId = null) {
  const data = JSON.parse(raw);
  requireStep(data.version === 3 && data.revision === revision && ['en', 'de'].includes(data.lang), 'version');
  requireStep(typeof data.upper === 'boolean' && data.save.story, 'variant');
  const save = Array.isArray(data.save.story.heard) && Array.isArray(data.save.inventory) ? continueEarlierRun(data.save, fixture.lowerDeck) : data.save;
  const { goal, echo, garden, transfer, circuit, lowerDeck: deck } = fixture;
  const store = openRun(fixture, { handoverId, quiet: save.story.quiet });
  const { state } = store;
  if (save.arrival) {
    state.save = beginArrival(state.save);
    replayArrival(store, save.arrival);
  }
  const handover = handoverId ? fixture.dialogue.handovers[handoverId] : null;
  const received = handover && [...save.inventory, ...save.consumed].some(entry => entry.id === handover.itemId);
  const hasHandover = room => received && handover.room === room;
  function replayHandover(room) {
    if (hasHandover(room)) requireStep(store.completeHandover(handover.eventId, handover.afterLineId), 'handover');
  }
  const { playing } = save.story;
  // Hearing a beat again hands over nothing, so only a first playing can still owe an item.
  const interrupted = playing && !save.story.heard.includes(playing.id) && (deck.events[playing.id]?.grants || deck.events[playing.id]?.then) ? playing : null;
  const leave = () => { while (state.save.location) requireStep(store.leave(), 'leave'); };
  function replayFinds(room, ids, until) {
    requireStep(Array.isArray(ids), 'finds');
    if (state.save.location !== room) enter(store, room);
    if (ids.length && !state.save.searching) requireStep(store.search(), 'search');
    for (const id of ids) {
      requireStep(store.markFound(room, { id }), 'find');
      finishBeat(store, until);
    }
  }

  if (save.found[goal.room]) {
    replayFinds(goal.room, save.found[goal.room]);
    leave();
  }
  // Whether the console had been inspected decides if Register lent the fork with the list or on request later.
  const { early, lend } = deck.beats;
  const learnedLater = save.story.heard.includes(early) || playing?.id === early;
  const learn = () => { if (save.story.inspected.includes(goal.interaction)) store.inspect(goal.room, goal.interaction); };
  if (!learnedLater) learn();
  /** Things of a room's first search; the others belong to a later one. */
  const first = room => id => store.rooms[room].items.some(item => item.id === id);
  const listed = first(echo.room);
  if (save.found[echo.room]) {
    // The second search only opens after the installed console has been tuned.
    replayFinds(echo.room, save.found[echo.room].filter(listed), interrupted);
    if (!state.save.story.playing) leave();
  }
  if (learnedLater) learn();
  if (save.story.heard.includes(lend)) {
    enter(store, echo.room);
    requireStep(store.playBeat(lend), 'fork');
    finishBeat(store);
    leave();
  }
  for (const { id } of deck.lift.fixtures) if (save.used[deck.lift.place]?.includes(id)) repair(store, id);
  if (save.puzzle) {
    enter(store, goal.room);
    install(store, goal);
    const { result, values } = save.puzzle;
    requireStep(store.tune(result === 'assisted' ? 'assist' : 'change', values), 'values');
    if (save.announced) requireStep(store.acknowledgeTuning(), 'announcement');
    finishBeat(store);
    leave();
  }
  if (data.upper) {
    requireStep(store.takeLift(), 'locked deck');
    finishBeat(store);
  }
  // While Ranke still hands over the bloom the player has to stay, so an interrupted gift comes last.
  const watered = save.used[garden.room]?.includes(garden.interaction);
  const giving = playing?.id === deck.beats.water && interrupted;
  if (save.found[garden.room] || hasHandover(garden.room)) {
    replayFinds(garden.room, save.found[garden.room] ?? []);
    if (watered && !giving) install(store, garden);
    replayHandover(garden.room);
    leave();
  }
  // The same goes for the prism, which Pip hands over.
  const deckFinds = save.found[transfer.room] ?? [];
  const inLight = deckFinds.filter(id => !first(transfer.room)(id));
  const handing = interrupted && deck.events[interrupted.id].grants?.some(({ itemId }) => itemId === transfer.target);
  if (deckFinds.length) {
    replayFinds(transfer.room, deckFinds.filter(first(transfer.room)));
    if (save.used[transfer.room]?.includes(transfer.interaction)) install(store, transfer);
    if (!handing) replayFinds(transfer.room, inLight);
    leave();
  }
  if (save.found[circuit.room]) {
    replayFinds(circuit.room, save.found[circuit.room]);
    leave();
  }
  // Last of all searches: an interrupted handover keeps the player in the Cabinet, and the lens needs its item.
  const later = save.found[echo.room]?.filter(id => !listed(id)) ?? [];
  if (later.length) {
    replayFinds(echo.room, later, interrupted);
    if (!state.save.story.playing) leave();
  }
  if (save.consumed.some(part => part.by === fixture.recipe.output)) {
    requireStep(store.combine(...fixture.recipe.inputs), 'assembly');
  }
  if (save.used[circuit.room] || save.circuit) {
    enter(store, circuit.room);
    if (save.used[circuit.room]?.includes(circuit.interaction)) install(store, circuit);
    if (save.circuit) requireStep(store.wire(save.circuit.result === 'assisted' ? 'assist' : 'restore', save.circuit.tiles), 'circuit');
    finishBeat(store);
    leave();
  }
  if (giving) {
    enter(store, garden.room);
    install(store, garden, interrupted);
  }
  if (handing) {
    // What has been heard decides which version of the scene is under way.
    state.save = { ...state.save, story: { ...save.story, playing: null } };
    enter(store, transfer.room);
    replayFinds(transfer.room, inLight, interrupted);
  }
  if (save.location !== null && state.save.location !== save.location) {
    requireStep(Boolean(store.rooms[save.location]?.requires) === data.upper, 'floor');
    enter(store, save.location);
    if (save.searching && !state.save.searching) requireStep(store.search(), 'search');
  }
  if (save.arrival?.phase === 'settled' && save.arrival.inside) {
    requireStep(!data.upper && store.arrival({ type: 'return' }), 'arrival return');
  }
  // Rooms and the two independent repairs can be rebuilt in another order than they were played.
  // The order of the finds within each room still matters. The story is checked on its own.
  const roomOrder = entries => Object.fromEntries(Object.keys(entries).sort().map(key => [key, entries[key]]));
  const itemOrder = entries => [...entries].sort((a, b) => a.id < b.id ? -1 : 1);
  const comparable = save => JSON.stringify({
    ...save, story: null, found: roomOrder(save.found), used: roomOrder(save.used),
    inventory: itemOrder(save.inventory), consumed: itemOrder(save.consumed),
  });
  requireStep(comparable(state.save) === comparable(save), 'inconsistent save');
  requireStep(validStory(save, deck, store.rooms, [...deck.lift.fixtures.map(spot => spot.id), goal.interaction,
    garden.interaction, transfer.interaction, circuit.interaction, 'drafts'], data.upper), 'story');
  state.save = structuredClone(save);
  state.settings = normalizeSettings(data.settings);
  return { store, lang: data.lang, conversations: data.conversations, counts: savedCounts(data.counts) };
}
