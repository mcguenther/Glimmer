import { loadSave } from './save.js';

/** Where the published adventure of a mission keeps its run. */
export const adventureKey = missionId => `glimmer:adventure:${missionId}`;

const strings = value => (Array.isArray(value) ? value.filter(entry => typeof entry === 'string') : []);

function adventureRun(storage, missionId) {
  try {
    const data = JSON.parse(storage?.getItem(adventureKey(missionId)));
    if (!data?.save || typeof data.save !== 'object') return null;
    const found = Object.fromEntries(Object.entries(data.save.found ?? {}).map(([room, ids]) => [room, strings(ids)]));
    return { found, finished: data.finished === true };
  } catch {
    return null;
  }
}

/**
 * What the pages outside the game show about a mission: whether it was started or finished, the number of
 * finished rooms (`done`, only for missions played room by room) and the finds per room.
 */
export function missionProgress(storage, { id, play = 'rooms', rooms }) {
  if (play === 'adventure') {
    const run = adventureRun(storage, id);
    return { started: Boolean(run), finished: Boolean(run?.finished), done: 0, found: run?.found ?? {} };
  }
  const save = loadSave(storage, id);
  const started = save.room > 0 || Object.keys(save.found).length > 0 || save.seenScenes.length > 0;
  return { started, finished: rooms !== undefined && save.room >= rooms, done: save.room, found: save.found };
}

/** All finds of a mission for the shelf. Those from before a mission became an adventure stay on it. */
export function shelfFinds(storage, { id, play, rooms }) {
  const earlier = play === 'adventure' ? loadSave(storage, id).found : {};
  const { found } = missionProgress(storage, { id, play });
  return rooms.flatMap(room => [...new Set([...earlier[room] ?? [], ...found[room] ?? []])].map(item => ({ room, item })));
}
