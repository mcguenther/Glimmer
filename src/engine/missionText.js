/**
 * Where a mission's texts live, and how they are put together. Each file in text/ holds both languages:
 * names.json (rooms and items), <room>.json (the lines of one room) and story.json (all other lines, helper barks).
 */
export const NAMES = 'names';
export const STORY = 'story';

/** Text files of a mission without ".json", names first. `rooms` are the manifest's room ids. */
export function textFiles(rooms) {
  const files = [NAMES, ...rooms, STORY];
  if (new Set(files).size !== files.length) throw new Error(`Room ids must be unique and not "${NAMES}" or "${STORY}": ${rooms}`);
  return files;
}

/** The file a line belongs to: "core.x", "core-enter.x" and "core-leave.x" are in "core", the rest in "story". */
export function lineFile(lineId, rooms) {
  const context = lineId.split('.')[0].replace(/-(enter|leave)$/, '');
  return rooms.includes(context) ? context : STORY;
}

/** The texts in one language, { rooms, items, lines, helper }, from the parsed files ({ <file>: content }). */
export function mergeMissionText(files, rooms, lang) {
  const pick = (entries) => Object.fromEntries(Object.entries(entries).map(([id, text]) => [id, text[lang]]));
  const lines = {};
  for (const file of textFiles(rooms).slice(1)) {
    for (const [id, { speaker, text }] of Object.entries(files[file].lines)) {
      if (Object.hasOwn(lines, id)) throw new Error(`text/${file}.json: duplicate line id ${id}`);
      lines[id] = { speaker, text: text?.[lang] };
    }
  }
  const { idle, hint, found } = files[STORY].helper;
  const barks = (list) => list.map((text) => text[lang]);
  return { rooms: pick(files[NAMES].rooms), items: pick(files[NAMES].items), lines,
    helper: { idle: barks(idle), hint: hint.map(barks), found: barks(found) } };
}
