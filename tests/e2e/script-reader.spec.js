import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import { createServer } from 'vite';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { gameUrl } from '../../tools/playtest-p1/passages.js';
import { passageVersion } from '../../tools/playtest-p1/passageVersion.js';
import { readDialogueJson } from '../../tools/playtest-p1/readDialogueJson.js';
import { draftSource, draftTarget, loadDraft } from '../../tools/script-reader/draft.js';
import { localSavePath } from '../../tools/script-reader/localDialogueSave.js';
import { createReader, traceSource } from '../../tools/script-reader/reader.js';
import { copyReaderCheckout } from '../readerCheckout.js';

const { fixture } = loadFixture();
const trace = readDialogueJson(new URL('../../' + traceSource, import.meta.url));
const reader = createReader(fixture, trace);
const run = reader.events.filter(event => event.type === 'dialogue');
const last = run.at(-1);
const origin = 'http://localhost:4402';
const execute = promisify(execFile);
const draft = loadDraft();
const sentinels = {
  [`glimmer:save:${fixture.mission.id}`]: 'save sentinel',
  'glimmer:settings': '{"muted":false}',
  'glimmer:lang': 'en',
};

test('presents the entire catalogue in German and English without scripts', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 820, height: 615 } });
  try {
    const page = await context.newPage();
    await page.goto(origin);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    for (const lang of ['de', 'en']) {
      const occurrences = page.locator('#run [data-line-id]');
      const other = page.locator('#other-dialogue [data-line-id]');
      await expect(occurrences.locator('.words')).toHaveText(run.map(event => event.text[lang]));
      await expect(other.locator('.words')).toHaveText(reader.other.map(line => line.text[lang]));
      const ids = elements => elements.map(element => element.dataset.lineId);
      expect(await occurrences.evaluateAll(ids)).toEqual(run.map(event => event.lineId));
      expect(await other.evaluateAll(ids)).toEqual(reader.other.map(line => line.id));
      for (const key of ['run', 'other', 'total']) {
        await expect(page.locator(`[data-count="${key}"]`)).toHaveText(String(
          { run: reader.inRun, other: reader.other.length, total: reader.total }[key],
        ));
      }

      await expect(page.locator('#edit-mode')).toBeHidden();
      await expect(occurrences.first().locator('.editor')).toBeHidden();
      await expect(other.filter({ has: page.locator('.triggers li') })).toHaveCount(reader.other.length);
      const first = occurrences.first();
      await first.locator('.source summary').focus();
      await page.keyboard.press('Enter');
      await expect(first.getByText(run[0].line.source[lang], { exact: true })).toBeVisible();

      // The selected language needs no route changes or expansion to search either section.
      for (const text of [last.text[lang], reader.other.at(-1).text[lang]]) {
        const match = await page.evaluate(query => {
          getSelection().collapse(document.body, 0);
          return window.find(query);
        }, text);
        expect(match).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(820);

      if (lang === 'de') {
        await page.getByRole('link', { name: 'English' }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      }
    }
  } finally {
    await context.close();
  }
});

test('shares bilingual drafts across occurrences, reload and navigation and exports only changes', async ({ page }) => {
  await page.goto(origin);
  await page.getByRole('button', { name: 'Dialoge bearbeiten' }).click();
  const reused = fixture.rooms[fixture.goal.room].interactions[0].lineWithout;
  const rows = page.locator(`#run [data-line-id="${reused}"]`);
  const editor = rows.first().locator('.editor');
  await editor.locator('summary').click();
  const german = 'Erster Entwurf & Prüfung <Test>.';
  await editor.locator('textarea').fill(german);
  await expect(rows.locator('.words')).toHaveText([german, german]);
  await rows.last().locator('.editor summary').click();
  await expect(rows.last().locator('textarea')).toHaveValue(german);
  await expect(editor.locator('.original')).toHaveText(fixture.dialogue.lines[reused].text.de);

  const hint = fixture.dialogue.refs.hint.item;
  const hintRow = page.locator(`#run [data-line-id="${hint}"]`).first();
  await hintRow.locator('.editor summary').click();
  await hintRow.locator('textarea').fill('{name} prüft:');
  await expect(hintRow.locator('textarea')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#export-draft summary').click();
  await expect(page.getByRole('button', { name: 'JSON herunterladen' })).toBeDisabled();
  await hintRow.locator('textarea').fill('{name} prüft: {item}');
  await expect(hintRow.locator('.words')).toContainText('Pip prüft:');
  await expect(hintRow.locator('textarea')).toHaveValue('{name} prüft: {item}');
  await hintRow.getByRole('button', { name: 'Änderung verwerfen' }).click();

  await page.getByRole('link', { name: 'English' }).click();
  const other = reader.other.find(line => line.id.startsWith('adventure.encounter.'));
  const otherRow = page.locator(`#other-dialogue [data-line-id="${other.id}"]`);
  await otherRow.locator('.editor summary').click();
  const english = 'Revision for local review.';
  await otherRow.locator('textarea').fill(english);
  await page.reload();
  await expect(otherRow.locator('.words')).toHaveText(english);
  await page.locator('#export-draft summary').click();
  const [file] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', { name: 'Download JSON' }).click(),
  ]);
  const downloaded = JSON.parse(await readFile(await file.path(), 'utf8'));
  expect(downloaded).toEqual({
    version: 1,
    revision: await page.locator('[data-revision]').getAttribute('data-revision'),
    changes: expect.arrayContaining([
      { id: reused, language: 'de', original: fixture.dialogue.lines[reused].text.de, revised: german },
      { id: other.id, language: 'en', original: other.text.en, revised: english },
    ]),
  });
  expect(downloaded.changes).toHaveLength(2);
  expect(downloaded.revision).toMatch(/^[a-f0-9]{40}$/);
  expect(file.suggestedFilename()).toBe(`glimmer-dialogue-${downloaded.revision.slice(0, 12)}.json`);

  await page.getByRole('link', { name: 'Deutsch' }).click();
  await expect(rows.locator('.words')).toHaveText([german, german]);
  await rows.first().locator('.editor summary').click();
  await rows.first().getByRole('button', { name: 'Änderung verwerfen' }).click();
  await expect(rows.locator('.words')).toHaveText(Array(2).fill(fixture.dialogue.lines[reused].text.de));
  await expect(page.locator('#draft-count')).toHaveText('(1)');
});

test('validates and saves local changes from the browser in a disposable checkout', async ({ page, request }) => {
  const cwd = await mkdtemp(join(tmpdir(), 'glimmer-reader-save-'));
  let server;
  try {
    await execute('git', ['clone', '--shared', '--no-checkout', process.cwd(), cwd]);
    copyReaderCheckout(cwd, fixture.mission.id);
    server = await createServer({
      configFile: join(cwd, 'tools/script-reader/vite.config.js'),
      cacheDir: join(cwd, 'vite-cache'),
      server: { port: 0 },
    });
    await server.listen();
    const { port } = server.httpServer.address();
    const local = `http://localhost:${port}`;
    const endpoint = local + localSavePath;
    await page.goto(local);
    await page.getByRole('button', { name: 'Dialoge bearbeiten' }).click();
    const id = fixture.dialogue.refs.room.answer;
    const line = fixture.dialogue.lines[id];
    const german = `${line.text.de} Lokaler Entwurf.`;
    const english = `${line.text.en} Local draft.`;
    // Both languages of a line live in one file.
    const path = join(cwd, line.source.de.split('#')[0]);
    expect(join(cwd, line.source.en.split('#')[0])).toBe(path);
    const before = await readFile(path, 'utf8');
    const replace = (contents, original, revised) => contents.replace(JSON.stringify(original), JSON.stringify(revised));
    const revision = await page.locator('[data-revision]').getAttribute('data-revision');
    const post = (body, headers = {}) => request.post(endpoint, { headers: { Origin: local, ...headers }, data: body });
    const single = (original, revised) => ({ version: 1, revision, changes: [{ id, language: 'de', original, revised }] });
    const draft = single(line.text.de, german);
    expect((await post(draft, { Origin: 'https://other.example' })).status()).toBe(403);
    expect((await post(draft, { Host: 'different.example' })).status()).toBe(403);
    expect((await post(draft, { 'Content-Type': 'text/plain' })).status()).toBe(415);
    expect(await readFile(path, 'utf8')).toBe(before);

    const row = page.locator(`[data-line-id="${id}"]`).first();
    const input = row.locator('.editor textarea');
    await expect(page.getByRole('button', { name: 'Lokal speichern' })).toBeDisabled();
    await row.locator('.editor summary').click();
    await input.fill(german);
    const newerGerman = `${line.text.de} Externe Änderung.`;
    const newer = replace(before, line.text.de, newerGerman);
    await writeFile(path, newer);
    const rejected = page.waitForResponse(response => response.url() === endpoint);
    await page.getByRole('button', { name: 'Lokal speichern' }).click();
    expect((await rejected).status()).toBe(409);
    await expect(page.locator('#edit-status')).toContainText('Speichern fehlgeschlagen');
    await expect(page.locator('#save-detail')).toContainText('stale original');
    await expect(input).toHaveValue(german);
    expect(await readFile(path, 'utf8')).toBe(newer);

    await page.reload();
    await expect(row.locator('.words')).toHaveText(newerGerman);
    await page.locator('#stale-drafts summary').click();
    await expect(page.locator('#stale-json')).toHaveValue(/Lokaler Entwurf/);
    await row.locator('.editor summary').click();
    const savedGerman = `${newerGerman} Lokal geprüft.`;
    await input.fill(savedGerman);
    await page.getByRole('link', { name: 'English' }).click();
    await row.locator('.editor summary').click();
    await input.fill(english);

    const applied = page.waitForResponse(response => response.url() === endpoint);
    await page.getByRole('button', { name: 'Save locally' }).click();
    expect((await applied).status()).toBe(200);
    await expect(page.locator('#edit-status')).toContainText('Changes saved locally.');
    await expect(page.locator('#draft-count')).toHaveText('(0)');
    await expect(row.locator('.words')).toHaveText(english);
    await expect(page.locator('#stale-drafts')).toBeVisible();
    // The save keeps the outside change and adds the edits of both languages.
    const saved = replace(replace(newer, line.text.en, english), newerGerman, savedGerman);
    expect(await readFile(path, 'utf8')).toBe(saved);

    const concurrent = single(savedGerman, `${savedGerman} Gleichzeitig.`);
    const responses = await Promise.all([post(concurrent), post(concurrent)]);
    expect(responses.map(response => response.status()).sort()).toEqual([200, 409]);
    expect(await readFile(path, 'utf8')).toBe(replace(saved, savedGerman, concurrent.changes[0].revised));
    await page.getByRole('link', { name: 'Deutsch' }).click();
    await expect(row.locator('.words')).toHaveText(concurrent.changes[0].revised);
  } finally {
    await server?.close();
    await rm(cwd, { force: true, recursive: true });
  }
});

test('retires applied drafts and never masks a newer authoring source', async ({ page }) => {
  await page.goto(origin);
  const [applied, changed] = run;
  await page.evaluate(({ ids, appliedText }) => {
    sessionStorage.setItem('glimmer:script-reader:draft', JSON.stringify({
      revision: document.querySelector('[data-revision]').dataset.revision,
      editing: true,
      changes: [
        { id: ids[0], language: 'de', original: 'Previous source text', revised: appliedText },
        { id: ids[1], language: 'de', original: 'Previous source text', revised: 'Outdated draft' },
      ],
    }));
  }, { ids: [applied.lineId, changed.lineId], appliedText: applied.line.text.de });
  await page.reload();
  await expect(page.locator('#draft-count')).toHaveText('(0)');
  await expect(page.locator('#edit-status')).toContainText('passen nicht mehr');
  for (const event of [applied, changed]) {
    await expect(page.locator(`#run [data-line-id="${event.lineId}"] .words`).first()).toHaveText(event.text.de);
  }
});

test('stays apart from the game: storage untouched, no service worker, nothing in the production build', async ({ page, request }) => {
  // Only the local dev server saves; the static preview has no endpoint for it.
  const save = await request.post(origin + localSavePath, { headers: { Origin: origin }, data: {} });
  expect(save.status()).toBe(404);
  await page.goto(origin);
  await page.evaluate(values => {
    for (const [key, value] of Object.entries(values)) {
      localStorage.setItem(key, value);
      sessionStorage.setItem(key, value);
    }
  }, sentinels);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('link', { name: 'Deutsch' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  expect(await page.evaluate(() => ({
    local: Object.fromEntries(Object.entries(localStorage)),
    session: Object.fromEntries(Object.entries(sessionStorage)),
    controlled: Boolean(navigator.serviceWorker.controller),
  }))).toEqual({ local: sentinels, session: sentinels, controlled: false });
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  for (const route of ['/script-reader/', '/tools/script-reader/', '/en.html', '/draft.html']) {
    expect((await request.get(route)).status()).toBe(404);
  }
  const prod = new URL('../../dist/', import.meta.url);
  const files = await readdir(prod, { recursive: true });
  expect(files.filter(path => /reader|validatedPlaythrough/.test(path))).toEqual([]);
  const output = files.filter(path => /\.(html|js|xml|webmanifest)$/.test(path));
  expect(output).toEqual(expect.arrayContaining(['sw.js', 'sitemap-index.xml']));
  for (const path of output) {
    const contents = await readFile(new URL(path, prod), 'utf8');
    expect(contents, path).not.toMatch(/script-reader|validatedPlaythrough|id="other-dialogue"/);
  }
});

test('filters the script, opens a match in its context or in the game and returns to the same place', async ({ page }) => {
  await page.goto(origin);
  const visible = page.locator('.line:visible');
  const ids = () => visible.evaluateAll(rows => rows.map(row => row.dataset.lineId));
  const speaker = page.getByLabel('Figur', { exact: true });
  const section = page.getByLabel('Abschnitt', { exact: true });
  const others = check => reader.other.filter(check).map(line => line.id);
  const spoken = check => run.filter(check).map(event => event.lineId);

  // One speaker across every room and both parts of the script, then one room with both visits in order.
  await speaker.selectOption('ship');
  expect(await ids()).toEqual([...spoken(event => event.speaker === 'ship'), ...others(line => line.speaker === 'ship')]);
  await speaker.selectOption('');
  await page.getByLabel('Raum', { exact: true }).selectOption('cabinet');
  expect(await ids()).toEqual([...spoken(event => event.room === 'cabinet'), ...others(line => reader.rooms[line.id].includes('cabinet'))]);
  await expect(page.locator('.room:visible')).toHaveText([/^Szene 04Kuriositätenkabinett$/, /^Szene 07 · 2\. BesuchKuriositätenkabinett$/]);
  await section.selectOption('scene-07');
  await speaker.selectOption('ship');
  expect(await ids()).toEqual(spoken(event => event.room === 'cabinet' && event.speaker === 'ship').slice(-2));
  await page.getByRole('searchbox').fill('Zzz');
  await expect(visible).toHaveCount(0);
  await page.locator('#no-matches').getByRole('button', { name: 'Filter zurücksetzen' }).click();
  await expect(visible).toHaveCount(run.length + reader.other.length);

  // Into the context and back, also after a reload in between.
  await speaker.selectOption('pip');
  const pip = await ids();
  const row = page.locator(`#${await visible.nth(30).getAttribute('id')}`);
  await row.scrollIntoViewIfNeeded();
  const top = () => row.evaluate(element => Math.round(element.getBoundingClientRect().top));
  const before = await top();
  await row.getByRole('button', { name: 'Im Kontext' }).click();
  await expect(visible).toHaveCount(run.length + reader.other.length);
  await expect(row).toBeInViewport();
  await page.reload();
  await page.getByRole('button', { name: 'Zurück zu den Treffern' }).click();
  expect(await ids()).toEqual(pip);
  expect(Math.abs(await top() - before)).toBeLessThanOrEqual(2);

  // Into the game, which passages.spec.js covers, and back through its link.
  await page.route(`${gameUrl}**`, route => route.fulfill({ contentType: 'text/html', body: '' }));
  const id = await row.getAttribute('id');
  await row.hover();
  await row.getByRole('link', { name: 'Ab hier im Spiel testen' }).click();
  await expect(page).toHaveURL(`${gameUrl}?passage=${id.replace('passage-', '')}&v=${passageVersion(fixture, trace)}&lang=de`);
  await page.goto(`${origin}/#${id}`);
  expect(await ids()).toEqual(pip);
  await expect.poll(async () => Math.abs(await top() - before)).toBeLessThanOrEqual(2);
});

test('keeps draft edits apart from game drafts, discards them and exports them for the draft', async ({ page }) => {
  // The same ID exists in the game. Its draft must not carry over.
  const id = 'stillgrund.opening.pip-welcome';
  await page.goto(`${origin}/draft.html`);
  const row = page.locator(`[data-line-id="${id}"]`);
  await row.locator('.words').click();
  await row.locator('textarea').fill('Entwurf im Plan.');
  await page.reload();
  await expect(row.locator('.words')).toHaveText('Entwurf im Plan.');
  await expect(row.locator('.draft-review')).toBeHidden();
  await page.locator('#export-draft summary').click();
  expect(JSON.parse(await page.locator('#draft-json').inputValue())).toEqual({
    version: 1,
    revision: await page.locator('[data-revision]').getAttribute('data-revision'),
    source: draftTarget,
    changes: [{ id, language: 'de', original: draft.lines[id].text, revised: 'Entwurf im Plan.' }],
  });

  await page.getByRole('link', { name: 'Im Spiel', exact: true }).click();
  await expect(page.locator('#draft-count')).toHaveText('(0)');
  await page.goto(`${origin}/draft.html`);
  await row.locator('.words').click();
  await row.getByRole('button', { name: 'Änderung verwerfen' }).click();
  await expect(row.locator('.words')).toHaveText(draft.lines[id].text);
  await expect(page.locator('#draft-count')).toHaveText('(0)');
});

test('saves a draft edit locally into the editorial source and reads it back', async ({ page }) => {
  const cwd = await mkdtemp(join(tmpdir(), 'glimmer-draft-save-'));
  let server;
  try {
    await execute('git', ['clone', '--shared', '--no-checkout', process.cwd(), cwd]);
    copyReaderCheckout(cwd, fixture.mission.id);
    server = await createServer({
      configFile: join(cwd, 'tools/script-reader/vite.config.js'),
      cacheDir: join(cwd, 'vite-cache'),
      server: { port: 0 },
    });
    await server.listen();
    await page.goto(`http://localhost:${server.httpServer.address().port}/draft.html`);
    const id = 'stillgrund.cabinet.register-loans';
    const path = join(cwd, draftSource);
    const before = await readFile(path, 'utf8');
    const row = page.locator(`[data-line-id="${id}"]`);
    await row.locator('.words').click();
    const revised = `${draft.lines[id].text} Lokal gelesen.`;
    await row.locator('textarea').fill(revised);
    await page.getByRole('button', { name: 'Lokal speichern' }).click();
    await expect(page.locator('#edit-status')).toContainText('Änderungen wurden lokal gespeichert.');
    await expect(row.locator('.words')).toHaveText(revised);
    await expect(page.locator('#draft-count')).toHaveText('(0)');
    expect(await readFile(path, 'utf8'))
      .toBe(before.replace(JSON.stringify(draft.lines[id].text), JSON.stringify(revised)));
  } finally {
    await server?.close();
    await rm(cwd, { force: true, recursive: true });
  }
});
