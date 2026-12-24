import { giveDialogueItem, laterSearch } from '../../src/engine/roomVisit.js';
import { allItemsFound } from '../../src/engine/progress.js';
import { corridor } from './arrival.js';

/**
 * The story beats (`lowerDeck.json`, `upperDeck.json`): short line sequences that play once at an entry, a find
 * or a use. Everything is saved, so an interrupted beat continues after a reload and can still hand over
 * its items. The functions are pure; `runs.js` binds them to a session.
 */
export const upperCorridor = 'upper-corridor';

export const beginStory = save => ({ ...save, story: { heard: [], inspected: [], playing: null } });

/** Where the player is: a room, or the corridor of the current deck. */
export const placeOf = (save, upper) => save.location ?? (upper ? upperCorridor : corridor);

/**
 * Has the thing happened that a beat talks about? A beat without `after` is always possible. Of two versions of a beat
 * only one is ever `unheard`; `before` names a beat which may still follow later.
 */
export function possible(save, rooms, { after = {} }) {
  const { search, opened, unfinished, finished, used, sound, sender, inspected, uninspected, heard, unheard, before, found, owned, unowned } = after;
  const { story } = save;
  const has = item => [...save.inventory, ...save.consumed].some(({ id }) => id === item);
  const later = ([room, id]) => laterSearch(rooms[room], save, id);
  return (!search || allItemsFound(rooms[search], save.found[search] ?? []))
    && (!opened || later(opened).open) && (!unfinished || !later(unfinished).finished) && (!finished || later(finished).finished)
    && (!found || Boolean(save.found[found[0]]?.includes(found[1])))
    && (!owned || has(owned)) && (!unowned || !has(unowned))
    && (!used || Boolean(save.used[used[0]]?.includes(used[1])))
    && (!sound || Boolean(save.announced)) && (!sender || Boolean(save.circuit?.result))
    && (!inspected || story.inspected.includes(inspected)) && (!uninspected || !story.inspected.includes(uninspected))
    && (!heard || story.heard.includes(heard)) && (!unheard || !story.heard.includes(unheard))
    && (!before || !story.heard.includes(before));
}

export function playBeat(save, { events }, rooms, id, replay = false) {
  const { story } = save;
  const { room } = events[id];
  if (!story || story.quiet || story.playing || (!replay && story.heard.includes(id)) || !possible(save, rooms, events[id])) return save;
  if (Object.hasOwn(rooms, room) && save.location !== room) return save;
  return { ...save, story: { ...story, playing: { id, line: 0 } } };
}

/** Wind up the beetle for the ship: both things are at hand, in the room of the beat, and the ship has asked for help. */
export function windBeetle(save, deck, rooms, winding) {
  const { wind } = deck.beats;
  if (save.location !== deck.events[wind].room || !winding.every(id => save.inventory.some(entry => entry.id === id))) return save;
  return playBeat(save, deck, rooms, wind);
}

/** Both versions of the story before the one with the drafts, continued in this one. */
export const continueEarlierRun = (save, deck) => continueEarlierEnding(giveBeetle(save, deck), deck);

/** Until 2026-12-24 the ship confessed and sent in the Workshop. What each of these beats stands for now. */
const earlierEnding = {
  'workshop.before-sending': ['dodge', 'caught', 'confession'],
  'workshop.wind-beetle': ['wind'],
  'workshop.send': ['send'],
};

/**
 * Runs from before the beetle had a task (until 2026-12-23): the ship simply agreed, and Register kept key and beetle.
 * Whoever has heard the story of the name gets both, and a given consent counts as wound up.
 */
function giveBeetle(save, { events, beats }) {
  const { consent, ...story } = save.story;
  const missing = (events[beats.echo].grants ?? []).filter(({ itemId }) => !save.inventory.some(({ id }) => id === itemId));
  if (consent === undefined && (!missing.length || !story.heard.includes(beats.echo))) return save;
  const wound = 'workshop.wind-beetle';
  const heard = consent === true && !story.heard.includes(wound) ? [...story.heard, wound] : story.heard;
  const received = story.heard.includes(beats.echo) ? missing.map(({ itemId }) => ({ room: events[beats.echo].room, id: itemId })) : [];
  return { ...save, inventory: [...save.inventory, ...received], story: { ...story, heard } };
}

/**
 * What was heard then stays heard, and whoever knows the ship's reason skips the drafts. A line that was interrupted goes on
 * where the ending plays now. The song starts again, so that the player can answer it.
 */
function continueEarlierEnding(save, { events, beats }) {
  const { story } = save;
  const { playing } = story;
  const earlier = id => Object.hasOwn(earlierEnding, id);
  if (![...story.heard, playing?.id].some(id => id && earlier(id))) return save;
  const now = id => (earlier(id) ? earlierEnding[id].map(beat => beats[beat]) : [id]);
  const room = events[beats.farewell].room;
  const go = (heard, next, onDeck = true) => ({
    ...save, ...(onDeck && { location: room, searching: true }),
    story: { ...story, heard, playing: next, inspected: heard.includes(beats.confession) ? [...story.inspected, 'drafts'] : story.inspected },
  });
  const heard = story.heard.flatMap(now);
  const { id, line } = playing ?? {};
  if (id === 'workshop.before-sending') {
    return line < 2 ? go(heard, { id: beats.dodge, line: 0 }, false) : go([...heard, ...now(id)], null, false);
  }
  if (id === beats.reply) {
    if (heard.includes(beats.farewell)) return go(heard, null);
    return line < 3 ? go(heard, { id, line: 0 }) : go([...heard, id], { id: beats.farewell, line: [0, 3, 4][line - 3] });
  }
  if (id === beats.farewell) return go(heard, { id, line: line + 1 });
  return earlier(id) ? go(heard, { id: now(id)[0], line }) : go(heard, playing, false);
}

/** Start the first beat that belongs to this moment and place. A beat that `blocks` leaves no room for a later one. */
export function triggerBeat(save, deck, rooms, moment, place) {
  for (const id of deck.triggers[moment]) {
    const event = deck.events[id];
    if (event.room !== place || !possible(save, rooms, event)) continue;
    const next = playBeat(save, deck, rooms, id);
    if (next !== save || event.blocks) return next;
  }
  return save;
}

/** The line is over. Its item grants and the next line are saved in the same step. A beat may lead into another one, `then`. */
export function advanceBeat(save, { events }, rooms, id, line) {
  const { story } = save;
  if (story?.playing?.id !== id || story.playing.line !== line) return save;
  const { lines, grants = [], then } = events[id];
  const next = grants.filter(entry => entry.afterLineId === lines[line])
    .reduce((state, grant) => giveDialogueItem(state, rooms, grant, lines[line]), save);
  const done = line + 1 === lines.length;
  if (!done) return { ...next, story: { ...story, playing: { id, line: line + 1 } } };
  const heard = story.heard.includes(id) ? story.heard : [...story.heard, id];
  const over = { ...next, story: { ...story, heard, playing: null } };
  const follows = then && !heard.includes(then) && possible(over, rooms, events[then]);
  return follows ? { ...over, story: { ...over.story, playing: { id: then, line: 0 } } } : over;
}

/** Reject a saved story that claims beats, places or lines the rest of the save does not support. */
export function validStory(save, { events }, rooms, spots, upper) {
  const { heard, inspected, playing, quiet = false } = save.story;
  const known = (list, allowed) => Array.isArray(list) && new Set(list).size === list.length && list.every(id => allowed.includes(id));
  return known(heard, Object.keys(events)) && known(inspected, spots) && typeof quiet === 'boolean'
    && (quiet || heard.every(id => possible(save, rooms, { after: { ...events[id].after, unfinished: undefined, uninspected: undefined, unowned: undefined, before: undefined } })))
    && (playing === null || (Object.hasOwn(events, playing?.id) && possible(save, rooms, events[playing.id])
      && Number.isInteger(playing.line) && playing.line >= 0 && playing.line < events[playing.id].lines.length
      && events[playing.id].room === placeOf(save, upper)));
}
