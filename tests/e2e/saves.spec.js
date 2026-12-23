import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { MISSION } from './helpers.js';
import { fixture, revision } from '../engine/saveWordsOf.js';
import { checkpoint, snapshot } from '../../tools/playtest-p1/runs.js';

test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });

const key = `glimmer:adventure:${MISSION}`;
const play = '/spielen/eigentlich-nur-ein-kleines-missverstaendnis/';
const labels = JSON.parse(readFileSync(new URL('../../src/i18n/de.json', import.meta.url)));
const ui = name => labels[`saves.${name}`];
const names = Object.fromEntries(['core', 'cabinet', 'workshop'].map(id => [id, fixture.texts.de.rooms[id]]));

const run = (step, savedAt = Date.now()) => snapshot(checkpoint(fixture, step), revision, 'de', {}, false, savedAt);
const inCore = run('carrying'), inWorkshop = run('send'), inCabinet = run('memory');
const slot = (page, index) => page.locator(`[data-slot="${index}"]`);
const press = (within, name) => within.getByRole('button', { name }).click();
const stored = (page, name = key) => page.evaluate(item => JSON.parse(localStorage.getItem(item)), name);
const slots = async page => (await stored(page, `${key}:slots`)).slots.map(entry => entry && JSON.parse(entry.run).save.location);

/** A device with an automatic save and saves of its own. */
async function device(page, auto, own = []) {
  await page.goto('/de/');
  await page.evaluate(([name, first, runs]) => {
    if (first) localStorage.setItem(name, first);
    if (runs.length) localStorage.setItem(`${name}:slots`, JSON.stringify({ version: 1, previous: null, slots: Array.from({ length: 5 }, (_, i) => (runs[i] ? { run: runs[i] } : null)) }));
  }, [key, auto, own]);
}

async function openSaves(page) {
  await page.goto(play);
  await press(page, ui('title'));
  await expect(page.locator('[data-slot]')).toHaveCount(6);
}

test('saving into a used slot asks first, a free one does not', async ({ page }) => {
  await device(page, inWorkshop, [inCore]);
  await openSaves(page);
  await expect(slot(page, 'auto')).toContainText(names.workshop);
  await expect(slot(page, 'auto').getByRole('button', { name: ui('delete') })).toHaveCount(0);
  await press(slot(page, 2), ui('save'));
  await expect(slot(page, 2)).toContainText(names.workshop);

  await press(slot(page, 1), ui('overwrite'));
  await press(page.getByRole('dialog'), ui('cancel'));
  expect(await slots(page)).toEqual(['core', 'workshop', null, null, null]);
  await press(slot(page, 1), ui('overwrite'));
  await press(page.getByRole('dialog'), ui('replace.yes'));
  await expect(slot(page, 1)).toContainText(names.workshop);
  expect(await slots(page)).toEqual(['workshop', 'workshop', null, null, null]);

  await press(slot(page, 1), ui('delete'));
  expect(await slots(page)).toEqual([null, 'workshop', null, null, null]);
  await press(page.locator('.notice'), ui('undo'));
  expect(await slots(page)).toEqual(['workshop', 'workshop', null, null, null]);
});

test('loading starts the game at once and the run before it can be brought back', async ({ page }) => {
  await device(page, inWorkshop, [inCore]);
  await openSaves(page);
  await press(slot(page, 1), ui('load'));
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  expect((await stored(page)).save).toEqual(JSON.parse(inCore).save);
  await press(page.locator('.notice'), ui('undo'));
  await expect(slot(page, 'auto')).toContainText(names.workshop);
  expect((await stored(page)).save).toEqual(JSON.parse(inWorkshop).save);

  await press(slot(page, 1), ui('load'));
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await page.reload();
  await press(page, ui('title'));
  await press(page, new RegExp(ui('previous').split(':')[0]));
  await expect(slot(page, 'auto')).toContainText(names.workshop);
  await press(slot(page, 'auto'), labels['game.continue']);
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  expect((await stored(page)).save).toEqual(JSON.parse(inWorkshop).save);
});

test('a running game goes on after a look at the saves', async ({ page }) => {
  await device(page, inCore);
  await page.goto(play);
  await press(page, labels['game.continue']);
  await press(page, labels['game.settings']);
  await press(page.getByRole('dialog'), ui('title'));
  await press(slot(page, 5), ui('save'));
  await press(page, ui('back'));
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  expect((await stored(page)).save).toEqual(JSON.parse(inCore).save);
});

test('a save sent to a device with full slots goes only where the player puts it', async ({ page, browser }) => {
  await device(page, inWorkshop);
  await openSaves(page);
  await press(slot(page, 'auto'), ui('send'));
  await press(page.getByRole('dialog'), ui('copy'));
  await expect(page.getByText(ui('copied'))).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, reducedMotion: 'reduce' });
  const tablet = await context.newPage();
  const own = Array(5).fill(inCabinet);
  await device(tablet, inCore, own);
  await tablet.goto(link);
  await expect(tablet.getByRole('heading', { name: ui('choose') })).toBeVisible();
  await expect(slot(tablet, 'auto').getByRole('button')).toHaveCount(0);
  // Undecided, it is still there after a reload.
  await tablet.reload();
  await press(slot(tablet, 3), ui('replace.yes'));
  await press(tablet.getByRole('dialog'), ui('cancel'));
  expect(await slots(tablet)).toEqual(Array(5).fill('cabinet'));
  await press(slot(tablet, 3), ui('replace.yes'));
  await press(tablet.getByRole('dialog'), ui('replace.yes'));
  await expect(slot(tablet, 3)).toContainText(names.workshop);
  expect(await slots(tablet)).toEqual(['cabinet', 'cabinet', 'workshop', 'cabinet', 'cabinet']);
  expect((await stored(tablet)).save).toEqual(JSON.parse(inCore).save);
  expect(new URL(tablet.url()).hash).toBe('');
  await press(slot(tablet, 3), ui('load'));
  await expect(tablet.locator('.glimmer-scene')).toBeVisible();
  expect((await stored(tablet)).save).toEqual(JSON.parse(inWorkshop).save);
  await context.close();
});

test('a save arrives as pasted link or file on a device without a game, a damaged one does not', async ({ page, browser }) => {
  await device(page, null, [inCore]);
  await openSaves(page);
  await press(slot(page, 1), ui('send'));
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: ui('file') }).click();
  const file = await (await download).path();
  const link = readFileSync(file, 'utf8');

  const context = await browser.newContext();
  const other = await context.newPage();
  await openSaves(other);
  await press(other, ui('receive'));
  await other.getByLabel(ui('link')).fill(link.slice(0, -20));
  await press(other, ui('next'));
  await expect(other.getByText(ui('unreadable'))).toBeVisible();
  await other.getByLabel(ui('link')).fill(link);
  await press(other, ui('next'));
  await press(slot(other, 1), ui('put'));
  await press(other, ui('receive'));
  await other.locator('input[type=file]').setInputFiles(file);
  await press(slot(other, 4), ui('put'));
  expect(await slots(other)).toEqual(['core', null, null, 'core', null]);
  await other.goto(`${play}#save=1broken`);
  await expect(other.getByRole('alert')).toHaveText(ui('unreadable'));
  expect(await slots(other)).toEqual(['core', null, null, 'core', null]);
  await context.close();
});
