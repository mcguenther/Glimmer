import { execFile } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { expect, it } from 'vitest';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';

const { fixture } = loadFixture();
const { lines, refs } = fixture.dialogue;
const mission = `public/missions/${fixture.mission.id}`;
const execute = promisify(execFile);
const git = async (...args) => (await execute('git', args)).stdout.trim();

function makeCheckout(cwd) {
  for (const dir of ['public/missions', 'src', 'tools']) mkdirSync(join(cwd, dir), { recursive: true });
  copyFileSync('package.json', join(cwd, 'package.json'));
  symlinkSync(resolve('node_modules'), join(cwd, 'node_modules'), 'junction');
  symlinkSync(resolve('src/engine'), join(cwd, 'src/engine'), 'junction');
  cpSync('src/i18n', join(cwd, 'src/i18n'), { recursive: true });
  cpSync('tools/playtest-p1', join(cwd, 'tools/playtest-p1'), { recursive: true, filter: path => !path.endsWith('/dist') });
  cpSync('tools/script-reader', join(cwd, 'tools/script-reader'), { recursive: true, filter: path => !path.endsWith('/dist') });
  cpSync(mission, join(cwd, mission), { recursive: true });
}

function edit(id, language, revise) {
  const original = lines[id].text[language];
  return { id, language, original, revised: revise(original) };
}

it('validates, reviews and applies a bilingual batch to the authoritative sources', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'glimmer-dialogue-edits-'));
  try {
    const [gitDir, revision] = await Promise.all([git('rev-parse', '--absolute-git-dir'), git('rev-parse', 'HEAD')]);
    const env = { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: cwd };
    makeCheckout(cwd);
    const reused = fixture.rooms[fixture.goal.room].interactions[0].lineWithout;
    const example = Object.values(lines).find(line => line.id.startsWith('adventure.encounter.'));
    const changes = [
      edit(reused, 'de', text => `${text} Lokale Prüfung.`),
      edit(refs.room.answer, 'en', text => `${text}!`), // Punctuation alone invalidates the existing take.
      edit(refs.room.last, 'en', () => 'The last line was edited.'),
      edit(refs.guidance.wiring[0], 'de', text => `${text} Lokaler Hinweis.`),
      edit(example.id, 'en', () => 'Edited preview dialogue.'),
      edit(refs.hint.item, 'de', () => '{name} überprüft: {item}'),
    ];
    const files = [...new Set(changes.map(({ id, language }) => lines[id].source[language].split('#')[0]))];
    const fixturePath = join(cwd, 'tools/playtest-p1/fixture.json');
    // An unrelated local whitespace change has to survive byte for byte.
    writeFileSync(fixturePath, `\n  ${readFileSync(fixturePath, 'utf8')}`);
    const snapshot = () => files.map(file => readFileSync(join(cwd, file), 'utf8'));
    const before = snapshot();
    const exportPath = join(cwd, 'dialogue.json');
    const run = async (edits, apply = false, sourceRevision = revision) => {
      writeFileSync(exportPath, JSON.stringify({ version: 1, revision: sourceRevision, changes: edits }));
      try {
        const result = await execute('python3', ['tools/script-reader/apply_dialogue_edits.py', exportPath,
          ...(apply ? ['--apply'] : [])], { cwd, env });
        return { ...result, status: 0 };
      } catch (error) {
        if (typeof error.code !== 'number') throw error;
        return { status: error.code, stderr: error.stderr };
      }
    };

    for (const [valid, invalid, error] of [
      [changes[1], { ...changes[0], original: 'An earlier wording' }, /stale original/],
      [changes[0], { ...changes[0], revised: 'Conflicting edit' }, /duplicate or conflicting edit/],
      [changes[0], { ...changes[0], id: 'missing.line' }, /unknown line ID/],
      [changes[0], { ...changes.at(-1), revised: '{name} prüft: {invented}' }, /invalid placeholders/],
      [changes[0], { ...changes.at(-1), revised: '{name} prüft: {{item}}' }, /invalid placeholders/],
      [changes[0], { ...changes[1], revised: '  ' }, /nonempty/],
    ]) {
      const failed = await run([valid, invalid], true);
      expect(failed.status).toBe(1);
      expect(failed.stderr).toMatch(error);
      expect(snapshot()).toEqual(before);
    }
    const incompatible = await run(changes, true, '0000000000000000000000000000000000000000');
    expect(incompatible.status).toBe(1);
    expect(incompatible.stderr).toContain('incompatible source revision');
    expect(snapshot()).toEqual(before);

    const english = join(cwd, mission, 'text/en.json');
    const validEnglish = readFileSync(english, 'utf8');
    const duplicate = validEnglish.replace('"lines": {', `"lines": { "${refs.room.answer}": { "text": "Duplicate" },`);
    writeFileSync(english, duplicate);
    const ambiguous = await run(changes, true);
    expect(ambiguous.status).toBe(1);
    expect(ambiguous.stderr).toContain(`duplicate key ${refs.room.answer}`);
    expect(readFileSync(english, 'utf8')).toBe(duplicate);
    writeFileSync(english, validEnglish);
    expect(snapshot()).toEqual(before);

    const review = await run(changes);
    expect(review.stderr).toBe('');
    expect(review.status).toBe(0);
    expect(review.stdout).toContain(`Dry run: ${changes.length} edit(s) across ${files.length} source file(s).`);
    expect(review.stdout).toContain(`Translation review: ${refs.room.answer}, revised en, review de`);
    for (const file of files) expect(review.stdout).toContain(`+++ b/${file}`);
    expect(snapshot()).toEqual(before);

    const applied = await run(changes, true);
    expect(applied.stderr).toBe('');
    expect(applied.status).toBe(0);
    expect(applied.stdout).toContain(`Applied: ${changes.length} edit(s)`);
    const after = before.slice();
    for (const change of changes) {
      const file = lines[change.id].source[change.language].split('#')[0];
      const index = files.indexOf(file);
      after[index] = after[index].replace(JSON.stringify(change.original), JSON.stringify(change.revised));
    }
    expect(snapshot()).toEqual(after);
    expect((await run(changes, true)).stderr).toContain('stale original');
    expect(snapshot()).toEqual(after);

    writeFileSync(join(cwd, 'verify.mjs'), `
      import { writeFileSync } from 'node:fs';
      import { loadFixture } from './tools/playtest-p1/loadFixture.js';
      import { readDialogueJson } from './tools/playtest-p1/readDialogueJson.js';
      import { createReader, traceSource } from './tools/script-reader/reader.js';
      import { renderReader } from './tools/script-reader/renderReader.js';
      import { changedLanguages } from './tools/script-reader/authoringSources.js';
      import { resolveDialogue } from './src/engine/dialogue.js';
      const { fixture, assets } = loadFixture();
      const { changes, revision } = readDialogueJson('dialogue.json');
      const lines = fixture.dialogue.lines;
      const reader = createReader(fixture, readDialogueJson(traceSource));
      const review = await changedLanguages(Object.values(lines), revision, process.cwd());
      const views = Object.fromEntries(['de', 'en'].map(lang => [lang, renderReader(reader, lang, revision, true, review)]));
      writeFileSync('verified.json', JSON.stringify(changes.map(({id, language}) => ({
        line: resolveDialogue(lines, id, language),
        audio: assets.has('missions/' + fixture.mission.id + '/audio/voice/' + language + '/' + id + '.mp3'),
        shown: views[language].includes('data-line-id="' + id + '"'),
        review: review.get(id),
        occurrences: reader.events.filter(event => event.lineId === id).map(event => event.text[language]),
      }))));
    `);
    await execute(process.execPath, ['verify.mjs'], { cwd, env });
    const roundTrip = JSON.parse(readFileSync(join(cwd, 'verified.json'), 'utf8'));
    for (const [index, result] of roundTrip.entries()) {
      expect(result.line).toMatchObject({ text: changes[index].revised, voiced: false });
      expect(result.audio).toBe(false);
      expect(result.shown).toBe(true);
      expect(result.review).toEqual([changes[index].language]);
    }
    expect(roundTrip[0].occurrences).toEqual(Array(2).fill(changes[0].revised));
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}, 15000);
