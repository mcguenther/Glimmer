import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { MISSION } from './helpers.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const readRoom = (id) => JSON.parse(readFileSync(new URL(`../../public/missions/${MISSION}/rooms/${id}/room.json`, import.meta.url)));
const core = readRoom('core');
const cabinet = readRoom('cabinet');
const consoleBox = core.interactions.find((spot) => spot.id === 'song-console').bbox;
const light = (page) => page.locator('.glimmer-light');
const patch = (page, id) => page.locator(`.glimmer-patch[src$="/${id}/patch.webp"]`);
const forkButton = (page) => page.locator('.case-item').filter({ hasText: /tuning fork|Stimmgabel/i });
const toolCase = (page) => page.locator('.tool-case');
async function selectFork(page) {
  await toolCase(page).click();
  await forkButton(page).click();
  await expect(page.locator('.case-dialog')).not.toBeVisible();
}

async function startSearch(page) {
  await expect(page.locator('.leave-area')).toHaveCount(0);
  await page.locator('.scene-search').click();
  await expect(page.locator('.finds')).toBeVisible();
  await expect(page.locator('.scene-door')).toHaveCount(0);
  await expectRoomInsideViewport(page);
}

async function clickScene(page, x, y, touch = false) {
  const box = await page.locator('.glimmer-scene').boundingBox();
  const point = [box.x + box.width * x, box.y + box.height * y];
  if (touch) await page.touchscreen.tap(...point);
  else await page.mouse.click(...point);
}

async function clickSpot(page, [x0, y0, x1, y1], touch = false) {
  await clickScene(page, (x0 + x1 + 1) / 2 / core.scene.width, (y0 + y1 + 1) / 2 / core.scene.height, touch);
}

/** Use the actual mask rather than assuming an item's painted pixels fill its box. */
async function clickItem(page, id, touch = false) {
  const room = cabinet.items.some((item) => item.id === id) ? cabinet : core;
  const { bbox } = room.items.find((item) => item.id === id);
  const [x, y] = await page.evaluate(async ({ path, bbox }) => {
    const image = new Image();
    image.src = path;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const [x0, y0, x1, y1] = bbox.map((value) => Math.floor(value / 2));
    const { data } = context.getImageData(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    const pixel = data.findIndex((value, index) => index % 4 === 0 && value === 255) / 4;
    if (pixel < 0) throw new Error(`No painted pixel in ${path}`);
    const px = x0 + pixel % (x1 - x0 + 1);
    const py = y0 + Math.floor(pixel / (x1 - x0 + 1));
    return [(px + 0.5) / canvas.width, (py + 0.5) / canvas.height];
  }, { path: `/missions/${MISSION}/rooms/${room.id}/items/${id}/mask.png`, bbox });
  await clickScene(page, x, y, touch);
}

async function start(page, label) {
  await page.getByRole('button', { name: label, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: label, exact: true }).click();
  await expect(page.locator('.door')).toHaveCount(2);
  await expect(page.locator('.passage')).toBeVisible();
  await expect(page.locator('.passage')).toHaveCSS('background-image', /corridor.*svg/);
  for (const sign of await page.locator('.door span').all()) {
    expect(await sign.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  }
}

async function enter(page, label) {
  await page.getByRole('button', { name: label, exact: true }).click();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect(page.locator('.door')).toHaveCount(0);
  await expectRoomInsideViewport(page);
}

async function leave(page) {
  await page.locator('.leave-area, .scene-door').click();
  if (await page.locator('.scene-door').count()) await page.locator('.scene-door').click();
  await expect(page.locator('.door')).toHaveCount(2);
}

async function expectRoomInsideViewport(page) {
  await expect.poll(() => page.evaluate(() => {
    const controlsAndScene = document.querySelectorAll('.glimmer-bar button, .glimmer-scene');
    const exit = document.querySelector('.leave-area')?.getBoundingClientRect();
    const bar = document.querySelector('.glimmer-bar').getBoundingClientRect();
    if (exit && (exit.height < bar.height * .8 || innerWidth - exit.right > 18)) return false;
    if (bar.top < document.querySelector('.glimmer-scene').getBoundingClientRect().bottom - 1) return false;
    return [...controlsAndScene].every((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return left >= -1 && right <= innerWidth + 1 && top >= -1 && bottom <= innerHeight + 1;
    });
  })).toBe(true);
}

test('Core first: inspect, leave early, keep both removal patches, use once and reset', async ({ page }) => {
  await page.goto('/');
  const sentinels = {
    [`glimmer:save:${MISSION}`]: 'save sentinel',
    'glimmer:settings': '{"muted":true}',
    'glimmer:lang': 'de',
  };
  await page.evaluate((data) => Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value)), sentinels);
  await page.reload();
  await page.getByRole('combobox', { name: 'Language' }).selectOption('en');
  await expect(page.getByText('Revision', { exact: false })).toBeVisible();
  await expect(page.locator('input[type=radio]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.glimmer-scene')).toHaveCount(0);
  await start(page, 'Start fresh');

  await expect(page.getByText(/song console in the Core/)).toBeVisible();
  await expect(page.locator('.leave-area')).toHaveCount(0);
  await toolCase(page).click();
  await expect(page.locator('.case-empty')).toBeVisible();
  await page.keyboard.press('Escape');
  await enter(page, 'The Core');
  await expect(page.locator('.glimmer-shutter')).toBeVisible();
  await clickItem(page, 'prototype-wing');
  await expect(patch(page, 'prototype-wing')).not.toHaveClass(/\bon\b/);
  await startSearch(page);
  await clickItem(page, 'prototype-wing');
  await leave(page);
  await enter(page, 'The Core');
  await expect(patch(page, 'prototype-wing')).toHaveClass(/\bon\b/);
  await startSearch(page);
  await clickItem(page, 'origami-star');
  await expect(page.locator('.glimmer-shutter')).toBeVisible();
  await clickItem(page, 'folded-map');
  await expect(page.locator('.glimmer-uncovered')).toBeVisible();
  await expect(page.locator('.leave-area')).toHaveCount(0);
  await expect(page.locator('.scene-door')).toBeVisible();
  await expect(page.locator('.glimmer-light, .glimmer-reveal')).toHaveCount(0);
  await clickSpot(page, consoleBox);
  await expect(page.locator('.guide p')).toHaveCount(0);
  await expect(page.getByText(/needs a clean reference tone/)).toBeVisible();
  await expect(light(page)).toHaveCount(0);
  await leave(page);
  await enter(page, 'Cabinet of Curiosities');

  await expect(page.locator('.glimmer-patch')).toHaveCount(3);
  await clickItem(page, 'quill');
  await expect(patch(page, 'quill')).toHaveClass(/\bon\b/);
  await clickItem(page, 'tuning-fork');
  await expect(patch(page, 'tuning-fork')).toHaveClass(/\bon\b/);
  await expect(page.getByText(/The tuning fork is in the case/)).toBeVisible();
  await clickItem(page, 'monocle');
  await expect(page.locator('.case-count')).toHaveText('2');
  await toolCase(page).click();
  await forkButton(page).hover();
  await expect(forkButton(page).locator('.case-mouse-hints')).toHaveCSS('opacity', '1');
  await forkButton(page).click({ button: 'right' });
  await expect(page.locator('.case-detail')).toContainText('musical note');
  await page.locator('.case-back').click();
  await page.locator('.case-item').filter({ hasText: /Monocle/ }).click();
  await expect(page.getByText(/doesn’t fit here/)).toBeVisible();

  await leave(page);
  await enter(page, 'The Core');
  await clickSpot(page, consoleBox);
  await expect(light(page)).toHaveCount(0);
  await expect(page.getByText(/doesn’t respond/)).toBeVisible();
  await selectFork(page);
  await expect(page.locator('.glimmer-target')).toHaveCount(1);
  await clickSpot(page, consoleBox);
  await expect(light(page)).toHaveCount(1);
  await expect(page.locator('.case-count')).toHaveText('1');
  await expect(page.getByText(/The ship has its pitch back/)).toBeVisible();
  await expect(page.getByText(/Now we can tune the song/)).toBeVisible();
  await clickSpot(page, consoleBox);
  await expect(light(page)).toHaveCount(1);

  await page.screenshot({ path: '/tmp/glimmer-p1-en.png' });
  await leave(page);
  await enter(page, 'Cabinet of Curiosities');
  await expect(patch(page, 'quill')).toHaveClass(/\bon\b/);
  await expect(patch(page, 'tuning-fork')).toHaveClass(/\bon\b/);
  await clickItem(page, 'tuning-fork');
  await expect(page.locator('.case-count')).toHaveText('1');
  await leave(page);
  await enter(page, 'The Core');
  await expect(light(page)).toHaveCount(1);
  await leave(page);
  await start(page, 'Start fresh');
  await enter(page, 'The Core');
  await expect(page.locator('.glimmer-shutter')).toBeVisible();
  await expect(light(page)).toHaveCount(0);
  await leave(page);

  await page.getByRole('button', { name: 'Exit', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Glimmer playtest' })).toBeVisible();
  await expect(page.locator('input[type=radio]')).toHaveCount(0);
  expect(await page.evaluate((keys) => Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])), Object.keys(sentinels))).toEqual(sentinels);
  expect(await page.evaluate(async () => ({
    controlled: !!navigator.serviceWorker.controller,
    registrations: (await navigator.serviceWorker.getRegistrations()).length,
  }))).toEqual({ controlled: false, registrations: 0 });
});

test.describe('landscape touch in German', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 }, locale: 'de-DE' });
  test('Cabinet first: find the fork with Pip, finish while muted and lose progress on reload', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
    });
    await page.goto('/');
    await expect(page.getByText(/Finde die Liedkonsole/)).toBeVisible();
    await start(page, 'Neu starten');
    await enter(page, 'Kuriositätenkabinett');
    await expectRoomInsideViewport(page);
    await page.setViewportSize({ width: 960, height: 720 });
    await expectRoomInsideViewport(page);
    await page.setViewportSize({ width: 1024, height: 768 });
    await expectRoomInsideViewport(page);
    await page.getByRole('button', { name: /Einstellungen/ }).click();
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Schließen/ }).click();
    await page.locator('.glimmer-bar button[aria-label*="Pip"], .glimmer-bar button[aria-label*="Hilfe"]').first().click();
    await expect(page.getByText(/Pip sucht:.*Stimmgabel/)).toBeVisible();
    await clickItem(page, 'tuning-fork', true);
    await expect(page.locator('.case-count')).toHaveText('1');
    await toolCase(page).tap();
    await page.getByRole('button', { name: /Untersuchen · Silberne/ }).tap();
    await expect(page.locator('.case-detail')).toContainText('Gravur');
    await page.keyboard.press('Escape');
    await leave(page);
    await enter(page, 'Der Kern');
    await selectFork(page);
    await expect(page.locator('.glimmer-target')).toHaveCount(0);
    await expect(page.locator('.case-count')).toHaveText('1');
    await expect(toolCase(page)).not.toHaveClass(/has-selection/);
    await startSearch(page);
    await expect(light(page)).toHaveCount(0);
    for (const id of ['folded-map', 'prototype-wing', 'origami-star']) await clickItem(page, id, true);
    await expect(page.locator('.glimmer-uncovered')).toBeVisible();
    await selectFork(page);
    await clickSpot(page, consoleBox, true);
    await expect(light(page)).toHaveCount(1);
    await expect(page.getByText('Das Schiff hat seinen Ton wieder! Für heute ist unsere Arbeit getan.')).toBeVisible();
    await page.screenshot({ path: '/tmp/glimmer-p1-de.png' });
    await page.reload();
    await expect(page.getByText(/Beim Neuladen oder Verlassen endet diese Sitzung/)).toBeVisible();
    await expect(light(page)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Glimmer-Spieltest' })).toBeVisible();
  });
});

test('kept finds fly into the case and can be put back without losing them', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await start(page, 'Start fresh');
  await enter(page, 'Cabinet of Curiosities');
  await clickItem(page, 'monocle');
  const flyer = page.locator('.glimmer-flyer');
  await expect(flyer).toHaveCount(1);
  expect(await page.locator('.case-lid').evaluate((lid) => lid.getAnimations().length)).toBeGreaterThan(0);
  const distance = await flyer.evaluate((el) => {
    const animation = el.getAnimations()[0];
    animation.pause();
    animation.currentTime = 899;
    const a = el.getBoundingClientRect();
    const b = document.querySelector('.case-icon').getBoundingClientRect();
    return Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2);
  });
  expect(distance).toBeLessThan(8);
  await flyer.evaluate((el) => el.getAnimations()[0].finish());
  await expect(flyer).toHaveCount(0);
  await leave(page);
  await toolCase(page).click();
  await page.locator('.case-item').press('Enter');
  await expect(toolCase(page)).toHaveClass(/has-selection/);
  await toolCase(page).click();
  await page.getByRole('button', { name: /Put back · Monocle/ }).click();
  await expect(toolCase(page)).not.toHaveClass(/has-selection/);
  await expect(page.locator('.case-count')).toHaveText('1');
});
