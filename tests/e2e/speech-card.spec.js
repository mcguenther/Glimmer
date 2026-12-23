import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { MISSION, openRoom, saveAt, inside } from './helpers.js';

const read = (file) => JSON.parse(fs.readFileSync(`public/missions/${MISSION}/${file}`, 'utf8'));
const { cast, cutscenes } = read('mission.json');
const lineText = (id, lang) => read(`text/${id.split('.')[0].replace(/-(enter|leave)$/, '').replace(/^(intro|epilogue)$/, 'story')}.json`).lines[id].text[lang];
const card = (page) => page.locator('.speech-card');
const words = (page) => page.locator('.speech-card .glimmer-subs');
const count = (page) => page.locator('.speech-card .speech-count');
/** A click on the card's words moves on; the card has no buttons. */
async function next(page) {
  await expect(card(page).getByRole('button')).toHaveCount(0);
  const { x, y, width, height } = await words(page).boundingBox();
  await page.mouse.click(x + width / 2, y + height / 2);
}

/** The room's save with one of its scenes still ahead; for the lines after a search everything is found. */
function before(scene, index) {
  const save = saveAt(index);
  save.seenScenes = save.seenScenes.filter((id) => id !== scene);
  if (!scene.endsWith('-leave')) return save;
  const id = scene.replace('-leave', '');
  const room = read(`rooms/${id}/room.json`);
  return { ...save, found: { [id]: room.items.map((i) => i.id) }, used: { [id]: room.interactions.map((i) => i.id) }, minigames: [id] };
}
const clickItem = async (page, room, id) => {
  const { bbox: [x0, y0, x1, y1] } = read(`rooms/${room}/room.json`).items.find((i) => i.id === id);
  const b = await page.locator('.glimmer-scene').boundingBox();
  await page.mouse.click(b.x + b.width * (x0 + x1) / 2 / 2752, b.y + b.height * (y0 + y1) / 2 / 1536);
};
/** The visible part of the room's picture; its edges may be cropped. */
const room = (page) => page.locator('.glimmer-scene').locator('..');
const stage = (page) => page.locator('.glimmer-stage');
/** Fully visible, at the bottom of the picture, in the middle. */
async function expectAtBottom(page, picture) {
  const [area, box] = [await picture.boundingBox(), await card(page).boundingBox()];
  expect(inside(area, box)).toBe(true);
  expect(area.y + area.height - (box.y + box.height)).toBeLessThan(area.height * .06);
  expect(Math.abs(box.x + box.width / 2 - (area.x + area.width / 2))).toBeLessThan(2);
}

test('entering a room shows it at once; the search rests until the last line and starts in the same picture', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await openRoom(page, before('cabinet-enter', 0));
  const scene = page.locator('.glimmer-scene');
  await scene.evaluate((el) => { el.dataset.same = 'yes'; });
  const lines = cutscenes['cabinet-enter'].lines;
  await expect(words(page)).toHaveText(lineText(lines[0], 'de'));
  await expectAtBottom(page, room(page));
  // The search waits: list, helper and picture are inert. A click beside the card only moves on.
  await expect(page.locator('.glimmer-bar ul').first()).toHaveJSProperty('inert', true);
  await expect(scene).toHaveJSProperty('inert', true);
  await clickItem(page, 'cabinet', 'quill');
  await expect(words(page)).toHaveText(lineText(lines[1], 'de'));
  await expect(page.getByText('0/12')).toBeVisible();

  // The settings stop the line. Escape closes them and does not skip the scene.
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await expect(page.locator('.glimmer-dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.glimmer-dialog[open]')).toHaveCount(0);
  await expect(words(page)).toHaveText(lineText(lines[1], 'de'));

  for (const id of lines.slice(2)) {
    await next(page);
    await expect(words(page)).toHaveText(lineText(id, 'de'));
  }
  // Pip's list is one line of this dialogue like any other.
  await expect(words(page)).toContainText('Verdächtigenliste');
  await page.keyboard.press('Enter');
  await expect(card(page)).toHaveCount(0);
  await expect(scene).toHaveAttribute('data-same', 'yes');
  await clickItem(page, 'cabinet', 'quill');
  await expect(page.getByText('1/12')).toBeVisible();
});

test('after the last find the lines run in the same picture, then the next room opens', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const save = before('cabinet-leave', 0);
  save.found.cabinet = save.found.cabinet.filter((id) => id !== 'quill');
  save.seenScenes = save.seenScenes.filter((id) => id !== 'arboretum-enter');
  await openRoom(page, save);
  await page.locator('.glimmer-scene').evaluate((el) => { el.dataset.same = 'yes'; });
  await expect(card(page)).toHaveCount(0);
  await clickItem(page, 'cabinet', 'quill');
  await expect(words(page)).toHaveText(lineText(cutscenes['cabinet-leave'].lines[0], 'de'), { timeout: 8000 });
  await expect(page.locator('.glimmer-scene')).toHaveAttribute('data-same', 'yes');
  await page.keyboard.press('Escape');
  await expect(words(page)).toHaveText(lineText(cutscenes['arboretum-enter'].lines[0], 'de'));
  await expect(page.locator('.glimmer-bar')).toContainText('Arboretum');
});

test('leaving for the menu in the middle of the lines starts them again next time', async ({ page }) => {
  await openRoom(page, before('cabinet-enter', 0));
  await next(page);
  await page.getByRole('button', { name: 'Menü' }).click();
  await expect(card(page)).toHaveCount(0);
  await page.getByRole('button', { name: /Weiterspielen|Los geht/ }).first().click();
  await expect(words(page)).toHaveText(lineText(cutscenes['cabinet-enter'].lines[0], 'de'));
});

test('a line triggered by a click has the same card without controls and lets clicks through', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openRoom(page, saveAt(4));
  const { interactions, items } = read('rooms/core/room.json');
  const scene = await page.locator('.glimmer-scene').boundingBox();
  const at = ([x0, y0, x1, y1]) => [scene.x + scene.width * (x0 + x1) / 2 / 2752, scene.y + scene.height * (y0 + y1) / 2 / 1536];
  await page.mouse.click(...at(interactions[0].bbox));
  await expect(words(page)).toHaveText(lineText(interactions[0].lineWithout, 'de'));
  await expect(card(page).locator('button')).toHaveCount(0);
  await expectAtBottom(page, room(page));
  // Nothing of the card takes a click: the picture below it answers.
  const box = await card(page).boundingBox();
  expect(await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x, y).closest('.glimmer-scene')), [box.x + box.width / 2, box.y + box.height / 2])).toBe(true);
  await clickItem(page, 'core', items[1].id);
  await expect(page.getByText(`1/${items.length}`)).toBeVisible();
});

for (const [width, height, lang] of [[1280, 720, 'de'], [1440, 900, 'en'], [1024, 768, 'de'], [2560, 1080, 'de']]) {
  test(`intro and longest lines fit their card at ${width}x${height} (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const rooms = read('mission.json').rooms;
    const inRooms = Object.entries(cutscenes).filter(([id]) => /-(enter|leave)$/.test(id));
    const length = (id) => lineText(id, lang).length;
    const [longest, { lines }] = inRooms.sort(([, a], [, b]) => Math.max(...b.lines.map(length)) - Math.max(...a.lines.map(length)))[0];
    const walk = async (ids, picture) => {
      let spot = null;
      for (const [i, id] of ids.entries()) {
        await expect(words(page)).toHaveText(lineText(id, lang));
        await expectAtBottom(page, picture);
        // Same name and colour as in the cast; the line count stays where it is from line to line.
        const { speaker } = read(`text/${id.startsWith('intro') ? 'story' : id.split('.')[0].replace(/-(enter|leave)$/, '')}.json`).lines[id];
        await expect(card(page).locator('.glimmer-speaker')).toHaveText(cast[speaker].name[lang]);
        expect(await card(page).evaluate((el) => el.style.getPropertyValue('--speaker'))).toBe(cast[speaker].look.color);
        expect(await card(page).locator('.speech-bubble').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
        const { x, y, width } = await count(page).boundingBox();
        if (spot) expect([Math.round(x + width), Math.round(y)]).toEqual(spot);
        spot = [Math.round(x + width), Math.round(y)];
        if (i < ids.length - 1) await next(page);
      }
    };
    await openRoom(page, before(longest, rooms.indexOf(longest.replace(/-(enter|leave)$/, ''))), lang);
    await walk(lines, room(page));

    await page.evaluate((key) => localStorage.removeItem(key), `glimmer:save:${MISSION}`);
    await page.reload();
    await page.getByRole('button', { name: lang === 'de' ? /Los geht/ : /^Start$/ }).first().click();
    await walk(cutscenes.intro.lines, stage(page));
  });
}
