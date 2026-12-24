// node tools/audio/adventureLines.js   the spoken lines of Act I as JSON, for voice_mission.py --adventure
import { spokenLines } from '../playtest-p1/spokenLines.js';
import { loadFixture } from '../playtest-p1/loadFixture.js';

const lines = spokenLines(loadFixture().fixture.dialogue.lines);
console.log(JSON.stringify(Object.fromEntries(lines.map(({ id, speaker, text }) => [id, { speaker, text }]))));
