import { giveDialogueItem } from '../../src/engine/roomVisit.js';
import { allItemsFound } from '../../src/engine/progress.js';
import { corridor } from './arrival.js';

/**
 * The lower deck's story beats (`lowerDeck.json`): short line sequences that play once at an entry, a find
 * or a use. Everything is saved, so an interrupted beat continues after a reload and can still hand over
 * its items. The functions are pure; `runs.js` binds them to a session.
 */
export const upperCorridor = 'upper-corridor';

export const beginStory = save => ({ ...save, story: { heard: [], inspected: [], playing: null } });

/** Where the player is: a room, or the corridor of the current deck. */
export const placeOf = (save, upper) => save.location ?? (upper ? upperCorridor : corridor);

/** Has the thing happened that a beat talks about? A beat without `after` is always possible. */
export function possible(save, rooms, { after = {} }) {
  const { search, found, unfound, used, sound, sender, inspected, uninspected, heard, unheard } = after;
  const { story } = save;
  const has = ([room, item]) => Boolean(save.found[room]?.includes(item));
  return (!search || allItemsFound(rooms[search], save.found[search] ?? []))
    && (!found || has(found)) && (!unfound || !has(unfound))
    && (!used || Boolean(save.used[used[0]]?.includes(used[1])))
    && (!sound || Boolean(save.announced)) && (!sender || Boolean(save.circuit?.result))
    && (!inspected || story.inspected.includes(inspected)) && (!uninspected || !story.inspected.includes(uninspected))
    && (!heard || story.heard.includes(heard)) && (!unheard || !story.heard.includes(unheard));
}

export function playBeat(save, { events }, rooms, id, replay = false) {
  const { story } = save;
  if (!story || story.quiet || story.playing || (!replay && story.heard.includes(id)) || !possible(save, rooms, events[id])) return save;
  return { ...save, story: { ...story, playing: { id, line: 0 } } };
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

/** The line is over. Its item grant and the next line are saved in the same step. */
export function advanceBeat(save, { events }, rooms, id, line) {
  const { story } = save;
  if (story?.playing?.id !== id || story.playing.line !== line) return save;
  const { lines, grants = [] } = events[id];
  const grant = grants.find(entry => entry.afterLineId === lines[line]);
  const next = grant ? giveDialogueItem(save, rooms, grant, lines[line]) : save;
  const done = line + 1 === lines.length;
  return {
    ...next,
    story: {
      ...story,
      heard: done && !story.heard.includes(id) ? [...story.heard, id] : story.heard,
      playing: done ? null : { id, line: line + 1 },
    },
  };
}

/** Reject a saved story that claims beats, places or lines the rest of the save does not support. */
export function validStory(save, { events }, rooms, spots, upper) {
  const { heard, inspected, playing, quiet = false } = save.story;
  const known = (list, allowed) => Array.isArray(list) && new Set(list).size === list.length && list.every(id => allowed.includes(id));
  return known(heard, Object.keys(events)) && known(inspected, spots) && typeof quiet === 'boolean'
    && (quiet || heard.every(id => possible(save, rooms, { after: { ...events[id].after, unfound: undefined, uninspected: undefined } })))
    && (playing === null || (Object.hasOwn(events, playing?.id) && possible(save, rooms, events[playing.id])
      && Number.isInteger(playing.line) && playing.line >= 0 && playing.line < events[playing.id].lines.length
      && events[playing.id].room === placeOf(save, upper)));
}
