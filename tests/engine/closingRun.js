import { cell, scanner, vestibule } from '../../tools/playtest-p1/arrival.js';
import { checkpoint, snapshot } from '../../tools/playtest-p1/runs.js';

/** The act right before its last beat: everything found, except for the `missing` things that no story line waits for. */
export function beforeLastBeat(fixture, missing = []) {
  const { events, beats } = fixture.lowerDeck;
  const store = checkpoint(fixture, 'send');
  // A save lists the arrival before everything that happens later.
  const { puzzle, announced, circuit, ...save } = store.state.save;
  const heard = new Set(save.story.heard);
  for (let id = beats.farewell; id; id = events[id].after?.heard) if (id !== beats.farewell) heard.add(id);
  for (const id of heard) if (fixture.rooms[events[id].after?.search]?.items.some(item => missing.includes(item.id))) heard.delete(id);
  // A beat that follows something read, such as the drafts, needs that reading in the save too.
  const inspected = new Set([...save.story.inspected, ...[...heard].map(id => events[id].after?.inspected).filter(Boolean)]);
  store.state.save = {
    ...save, location: events[beats.farewell].room, searching: true,
    arrival: { phase: 'settled', line: 0, inside: false, found: fixture.arrival.tools.map(({ id }) => id) },
    consumed: [...save.consumed, { room: vestibule, id: cell, by: scanner }],
    found: Object.fromEntries(Object.entries(save.found).map(([room, ids]) => [room, ids.filter(id => !missing.includes(id))])),
    story: { ...save.story, heard: [...heard], inspected: [...inspected], playing: { id: beats.farewell, line: 0 } },
    puzzle, announced, circuit,
  };
  return store;
}

export const closingSave = (fixture, revision, { lang = 'de', counts, missing } = {}) =>
  snapshot(beforeLastBeat(fixture, missing), revision, lang, {}, false, 1_798_000_000_000, counts);
