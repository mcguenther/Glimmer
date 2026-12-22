/**
 * Print every line of one character, e.g. to restyle a voice. Read-only.
 * Usage: npm run lines -- --speaker pip [--room cabinet|story] [--lang de] [--mission small-misunderstanding]
 */
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { NAMES, STORY, textFiles } from '../../src/engine/missionText.js';

const { values: { speaker, room, lang, mission } } = parseArgs({ options: {
  speaker: { type: 'string' }, room: { type: 'string' }, lang: { type: 'string' },
  mission: { type: 'string', default: 'small-misunderstanding' },
} });
const base = `public/missions/${mission}`;
const read = (path) => JSON.parse(readFileSync(new URL(`../../${base}/${path}`, import.meta.url), 'utf8'));
const { cast, helper, rooms } = read('mission.json');
const files = textFiles(rooms).filter((file) => file !== NAMES);

function check(name, value, allowed) {
  if (allowed.includes(value)) return;
  console.error(`--${name} must be one of: ${allowed.join(', ')}`);
  process.exit(1);
}
check('speaker', speaker, Object.keys(cast));
if (room) check('room', room, files);
if (lang) check('lang', lang, ['en', 'de']);

function print(file, id, text) {
  console.log(`${base}/text/${file}.json  ${id}`);
  for (const l of lang ? [lang] : ['en', 'de']) console.log(`  ${l}: ${text[l]}`);
}
for (const file of room ? [room] : files) {
  const content = read(`text/${file}.json`);
  for (const [id, line] of Object.entries(content.lines)) if (line.speaker === speaker) print(file, id, line.text);
  // The helper's barks have no line id; they belong to the character with the helper's voice.
  if (file !== STORY || cast[speaker].voice !== helper.voice) continue;
  const { idle, hint, found } = content.helper;
  for (const [name, barks] of Object.entries({ idle, 'hint.0': hint[0], 'hint.1': hint[1], 'hint.2': hint[2], found })) {
    barks.forEach((text, i) => print(file, `helper.${name}.${i}`, text));
  }
}
