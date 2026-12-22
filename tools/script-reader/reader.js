import { resolveDialogue } from '../../src/engine/dialogue.js';

export const traceSource = 'tools/playtest-p1/validatedPlaythrough.json';
const languages = ['de', 'en'];

/** Project the recorded events and catalogue onto a read-only document. */
export function createReader(fixture, trace) {
  const { dialogue, mission, texts } = fixture;
  if (trace.version !== 1 || trace.mission !== mission.id || !Array.isArray(trace.events)) {
    throw new Error(`${traceSource}: invalid trace version, mission or event list`);
  }
  const lines = dialogue.lines;
  const spoken = new Set();
  const events = trace.events.map((event, index) => {
    const location = `${traceSource}#/events/${index}`;
    if (event.type === 'cue') return event;
    if (event.type !== 'dialogue') throw new Error(`${location}: unsupported event type ${event.type}`);
    const line = Object.hasOwn(lines, event.lineId) ? lines[event.lineId] : null;
    if (!line) throw new Error(`${location}: missing dialogue ID "${event.lineId}" in the shared catalogue`);
    if (event.speaker !== line.speaker) throw new Error(`${location}: speaker changed for "${line.id}"`);
    const text = Object.fromEntries(languages.map(lang => {
      const values = event.parameters?.[lang] ?? {};
      if (line.parameters.some(key => typeof values[key] !== 'string')) {
        throw new Error(`${location}: missing ${lang} parameters for "${line.id}" (source: ${line.source[lang]})`);
      }
      return [lang, resolveDialogue(lines, line.id, lang, values).text];
    }));
    const repeated = spoken.has(line.id);
    spoken.add(line.id);
    return { ...event, line, text, repeated };
  });
  // The lens needs a find that the preview does not have yet, so a complete run ends at its empty mount.
  const last = dialogue.refs.room.emptyMount;
  const first = events.find(event => event.type === 'dialogue');
  if (events[0]?.action !== 'start' || !first || events.at(-1)?.lineId !== last) {
    throw new Error(`${traceSource}: expected a fresh run ending with "${last}"`);
  }
  const other = Object.values(lines).filter(line => !spoken.has(line.id));
  return { events, other, inRun: spoken.size, total: spoken.size + other.length, cast: mission.cast, names: texts };
}
