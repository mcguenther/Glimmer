import { giveDialogueItem, laterSearch, visitRoom } from '../../src/engine/roomVisit.js';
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
  const { search, opened, unfinished, finished, used, sound, sender, inspected, uninspected, heard, unheard, before, found, owned, unowned, consent } = after;
  const { story } = save;
  const has = item => [...save.inventory, ...save.consumed].some(({ id }) => id === item);
  const later = ([room, id]) => laterSearch(rooms[room], save, id);
  return (!search || allItemsFound(rooms[search], save.found[search] ?? []))
    && (!opened || later(opened).open) && (!unfinished || !later(unfinished).finished) && (!finished || later(finished).finished)
    && (!found || Boolean(save.found[found[0]]?.includes(found[1])))
    && (!owned || has(owned)) && (!unowned || !has(unowned))
    && (!consent || Boolean(story.consent))
    && (!used || Boolean(save.used[used[0]]?.includes(used[1])))
    && (!sound || Boolean(save.announced)) && (!sender || Boolean(save.circuit?.result))
    && (!inspected || story.inspected.includes(inspected)) && (!uninspected || !story.inspected.includes(uninspected))
    && (!heard || story.heard.includes(heard)) && (!unheard || !story.heard.includes(unheard))
    && (!before || !story.heard.includes(before));
}

/** Some beats take the player along to another room and back. */
const move = (save, rooms, room) => (room && save.location && room !== save.location ? visitRoom(save, rooms, room) : save);

export function playBeat(save, { events }, rooms, id, replay = false) {
  const { story } = save;
  if (!story || story.quiet || story.playing || (!replay && story.heard.includes(id)) || !possible(save, rooms, events[id])) return save;
  return { ...move(save, rooms, events[id].room), story: { ...story, playing: { id, line: 0 } } };
}

/** The ship agrees to send. Only its confession leads there. */
export function giveConsent(save, { beats }) {
  const { story } = save;
  if (!story || story.playing || story.consent || !story.heard.includes(beats.confession)) return save;
  return { ...save, story: { ...story, consent: true } };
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

/**
 * The line is over. Its item grant and the next line are saved in the same step. A beat may lead into another one,
 * `then`, in the room of that one, or back to a room of its own, `returnTo`.
 */
export function advanceBeat(save, { events }, rooms, id, line) {
  const { story } = save;
  if (story?.playing?.id !== id || story.playing.line !== line) return save;
  const { lines, grants = [], then, returnTo } = events[id];
  const grant = grants.find(entry => entry.afterLineId === lines[line]);
  const next = grant ? giveDialogueItem(save, rooms, grant, lines[line]) : save;
  const done = line + 1 === lines.length;
  if (!done) return { ...next, story: { ...story, playing: { id, line: line + 1 } } };
  const heard = story.heard.includes(id) ? story.heard : [...story.heard, id];
  const over = { ...next, story: { ...story, heard, playing: null } };
  const follows = then && !heard.includes(then) && possible(over, rooms, events[then]);
  return {
    ...move(over, rooms, follows ? events[then].room : returnTo),
    story: { ...over.story, playing: follows ? { id: then, line: 0 } : null },
  };
}

/** Reject a saved story that claims beats, places or lines the rest of the save does not support. */
export function validStory(save, { events, beats }, rooms, spots, upper) {
  const { heard, inspected, playing, quiet = false, consent } = save.story;
  const known = (list, allowed) => Array.isArray(list) && new Set(list).size === list.length && list.every(id => allowed.includes(id));
  return known(heard, Object.keys(events)) && known(inspected, spots) && typeof quiet === 'boolean'
    && (consent === undefined || (consent === true && heard.includes(beats.confession)))
    && (quiet || heard.every(id => possible(save, rooms, { after: { ...events[id].after, unfinished: undefined, uninspected: undefined, unowned: undefined, before: undefined } })))
    && (playing === null || (Object.hasOwn(events, playing?.id) && possible(save, rooms, events[playing.id])
      && Number.isInteger(playing.line) && playing.line >= 0 && playing.line < events[playing.id].lines.length
      && events[playing.id].room === placeOf(save, upper)));
}
