import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { draftSource, draftTarget, loadDraft } from '../../tools/script-reader/draft.js';
import { renderDraft } from '../../tools/script-reader/renderDraft.js';
import notes from '../../tools/script-reader/reviewNotes.json' with { type: 'json' };
import { copyReaderCheckout } from '../readerCheckout.js';

const { fixture } = loadFixture();
const draft = loadDraft();
const execute = promisify(execFile);
const render = source => renderDraft({ draft: source, notes, fixture, revision: 'local-test' });
const entities = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&amp;': '&' };
/** Visible wording only, so a value kept in an attribute does not count. */
const textOf = html => html.replace(/<[^>]*>/g, ' ').replace(/&(lt|gt|quot|#39|amp);/g, entity => entities[entity]);
const lineIds = html => [...html.matchAll(/class="line" data-line-id="([^"]+)"/g)].map(match => match[1]);
const problems = html => textOf(html.match(/<div class="problems"[\s\S]*?<\/div>/)?.[0] ?? '');

function strings(value, path = []) {
  if (typeof value === 'string') return [[path, value]];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, entry]) => strings(entry, [...path, key]));
}

describe('planned draft review', () => {
  it('shows every line, target, condition, outcome and note of the draft without problems', () => {
    const html = render(draft);
    const shown = textOf(html);
    expect(new Set(lineIds(html))).toEqual(new Set(Object.keys(draft.lines)));
    // Anchors only decide where a note appears.
    const missing = strings(draft).filter(([path, value]) => !path.includes('anchor') && !shown.includes(value));
    expect(missing).toEqual([]);
    expect(problems(html)).toBe('');
    expect(html).not.toContain('class="unknown"');
  });

  it('keeps a line beside each of its references in authored order', () => {
    const expected = draft.scenes.flatMap(scene => [
      ...(scene.events ?? []).flatMap(event => event.lines ?? []),
      ...(scene.conversations ?? []).flatMap(conversation => Object.values(conversation.nodes).flatMap(node => [
        ...(node.line ? [node.line] : []), ...node.choices.flatMap(choice => [choice.line, ...choice.response]),
      ])),
      ...(scene.hints ?? []).flatMap(hint => hint.lines),
    ]);
    expect(lineIds(render(draft))).toEqual(expected);
  });

  it('reports broken references, unknown fields and unplaced lines on the page', () => {
    const broken = structuredClone(draft);
    const [opening, corridor, cabinet] = broken.scenes;
    opening.events[0].lines = ['missing.line'];
    opening.events[1].opensSearch = 'missing.search';
    opening.searches[0].onCompleteEventId = 'missing.event';
    corridor.conversations[0].nodes.questions.choices[0].next = 'missing.node';
    cabinet.events[1].itemGrants[0].afterLineId = 'missing.anchor';
    cabinet.events[0].surprise = 'Unexpected <value>';
    broken.lines['orphan.line'] = { speaker: 'nobody', text: 'Vergessene Zeile.' };
    broken.editorialOpportunities[0].anchor.searchId = 'missing.anchor-search';
    const html = render(broken);
    const report = problems(html);
    for (const reference of ['missing.line', 'missing.search', 'missing.event', 'missing.node', 'missing.anchor',
      'surprise', 'nobody', 'missing.anchor-search', 'keiner Szene zugeordnet']) {
      expect(report).toContain(reference);
    }
    expect(textOf(html)).toContain('Unexpected <value>');
    expect(textOf(html)).toContain('Vergessene Zeile.');
    expect(textOf(html)).toContain('Bestandsaufnahme ausbauen'); // The idea survives its broken anchor.
    expect(html).not.toContain('Unexpected <value>');
  });

  it('marks planned lines against the game and the pending monocle revision', () => {
    const html = render(draft);
    expect(html).toContain('bereits im Spiel');
    expect(textOf(html)).toContain(fixture.dialogue.lines['stillgrund.opening.pip-mission'].text.de);
    expect(textOf(html)).toContain('Das Monokel kommt erst aus der zweiten');
  });

  it('applies draft edits to the editorial source only and rejects stale ones', async () => {
    const cwd = mkdtempSync(join(tmpdir(), 'glimmer-draft-edits-'));
    try {
      const git = async (...args) => (await execute('git', args)).stdout.trim();
      const [gitDir, revision] = await Promise.all([git('rev-parse', '--absolute-git-dir'), git('rev-parse', 'HEAD')]);
      const env = { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: cwd };
      copyReaderCheckout(cwd, fixture.mission.id);
      const path = join(cwd, draftSource);
      // This ID also exists in the game catalogue, which must stay untouched.
      const shared = 'stillgrund.opening.pip-welcome';
      const gamePath = join(cwd, fixture.dialogue.lines[shared].source.de.split('#')[0]);
      const gameBefore = readFileSync(gamePath, 'utf8');
      const before = `\n${readFileSync(path, 'utf8')}`;
      writeFileSync(path, before);
      const changes = [shared, 'stillgrund.cabinet.register-loans'].map(id => ({
        id, language: 'de', original: draft.lines[id].text, revised: `${draft.lines[id].text} „Neu“ gelesen.`,
      }));
      const exportPath = join(cwd, 'draft.json');
      const run = async (edits, extra = {}) => {
        writeFileSync(exportPath, JSON.stringify({ version: 1, revision, source: draftTarget, ...extra, changes: edits }));
        try {
          const result = await execute('python3',
            ['tools/script-reader/apply_dialogue_edits.py', exportPath, '--apply'], { cwd, env });
          return { ...result, status: 0 };
        } catch (error) {
          return { status: error.code, stderr: error.stderr };
        }
      };

      for (const [edits, extra, error] of [
        [[changes[1], { ...changes[0], original: 'Ältere Fassung' }], {}, /stale original/],
        [[{ ...changes[0], id: 'missing.line' }], {}, /unknown line ID/],
        [[{ ...changes[0], language: 'en' }], {}, /unknown line ID/],
        [changes, { source: 'other' }, /version 1 script reader export/],
      ]) {
        const failed = await run(edits, extra);
        expect(failed.status).toBe(1);
        expect(failed.stderr).toMatch(error);
        expect(readFileSync(path, 'utf8')).toBe(before);
      }

      const applied = await run(changes);
      expect(applied.status).toBe(0);
      expect(applied.stdout).not.toContain('Translation review');
      const expected = changes.reduce((source, { original, revised }) =>
        source.replace(JSON.stringify(original), JSON.stringify(revised)), before);
      expect(readFileSync(path, 'utf8')).toBe(expected);
      expect(readFileSync(gamePath, 'utf8')).toBe(gameBefore);
      expect((await run(changes)).stderr).toMatch(/stale original/);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

});
