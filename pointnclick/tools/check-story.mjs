import { globSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkStory, describe } from '../core/checkStory.js';

const kit = join(import.meta.dirname, '..');
const files = process.argv.length > 2 ? process.argv.slice(2) : globSync('stories/*/story.json', { cwd: kit }).map((file) => relative('.', join(kit, file)));

for (const file of files) {
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    console.log(`${file}: cannot be read: ${error.message}`);
    process.exitCode = 1;
    continue;
  }
  const { complete, states, findings } = checkStory(data);
  console.log(`${file}: ${states} states, ${findings.length ? `${findings.length} finding(s)` : 'no findings'}${complete ? '' : ', NOT FULLY CHECKED'}`);
  for (const finding of findings) {
    console.log(`  ${finding.level} [${finding.kind}] ${describe(finding)}`);
    if (finding.route) console.log(`    route: ${finding.route.map((move) => move.step ?? `go ${move.go}`).join(' > ') || '(at the start)'}`);
  }
  if (!complete || findings.some((finding) => finding.level === 'error')) process.exitCode = 1;
}
