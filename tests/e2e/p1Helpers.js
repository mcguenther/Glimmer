import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { MISSION } from './helpers.js';
import { reachLowerCorridor } from './arrivalRoute.js';
import { finishSearchRewards } from './playthroughRoute.js';

/** Shared by the p1-*.spec.js files (the local playtest). */
export const readRoom = (id) => JSON.parse(readFileSync(new URL(`../../public/missions/${MISSION}/rooms/${id}/room.json`, import.meta.url)));
export const core = readRoom('core');
export const garden = readRoom('arboretum');
export const deck = readRoom('observation-deck');
export const workshop = readRoom('workshop');
export const cabinet = readRoom('cabinet');
/** The preview's Core search, in the order the list offers it. */
export const coreTargets = ['prototype-wing', 'folded-map', 'origami-star', 'toy-rocket',
  'polishing-cloth', 'beach-pebble', 'childs-drawing', 'old-name-plate'];
export const consoleBox = core.interactions.find((spot) => spot.id === 'song-console').bbox;
export const light = (page) => page.locator('.glimmer-light');
export const patch = (page, id) => page.locator(`.glimmer-patch[src$="/${id}/patch.webp"]`);
export const forkButton = (page) => page.locator('.case-item').filter({ hasText: /tuning fork|Stimmgabel/i });
export const toolCase = (page) => page.locator('.tool-case');
export async function carryOutside(page) {
  const box = await page.locator('.case-dialog').boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x - 12, y);
  await expect(page.locator('.case-dialog')).toBeVisible();
  await page.mouse.move(box.x - 48, y);
  await expect(page.locator('.case-dialog')).not.toBeVisible();
  await expect(page.locator('.held-cursor')).toBeVisible();
  const icon = await page.locator('.held-cursor').boundingBox();
  expect(Math.abs(icon.x - (box.x - 48))).toBeLessThan(16);
}

export async function selectFork(page) {
  await toolCase(page).click();
  await forkButton(page).click();
  await carryOutside(page);
}

export async function assembleLens(page, reverse = false) {
  const monocle = page.locator('.case-item').filter({ hasText: /Monocle/i });
  const prism = page.locator('.case-item').filter({ hasText: /prism/i });
  await (reverse ? monocle : prism).click();
  await (reverse ? prism : monocle).click();
  await expect(page.locator('.case-success')).toContainText('brass ring');
  await expect(page.locator('.case-item')).toHaveCount(1);
  const lens = page.locator('.case-item').filter({ hasText: /Resonance lens/i });
  await expect(lens.locator('img')).toBeVisible();
  await lens.click();
  await carryOutside(page);
}

export async function startSearch(page) {
  await expect(page.locator('.leave-area')).toHaveCount(0);
  await page.locator('.scene-search').click();
  await expect(page.locator('.finds')).toBeVisible();
  await expect(page.locator('.scene-door')).toHaveCount(0);
  await expectRoomInsideViewport(page);
}

export async function clickScene(page, x, y, touch = false) {
  const box = await page.locator('.glimmer-scene').boundingBox();
  const point = [box.x + box.width * x, box.y + box.height * y];
  if (touch) await page.touchscreen.tap(...point);
  else await page.mouse.click(...point);
}

export async function clickSpot(page, [x0, y0, x1, y1], touch = false) {
  await clickScene(page, (x0 + x1 + 1) / 2 / core.scene.width, (y0 + y1 + 1) / 2 / core.scene.height, touch);
}

/** Use the actual mask rather than assuming an item's painted pixels fill its box. */
export async function clickItem(page, id, touch = false, finishReward = true) {
  const room = [cabinet, core, garden, deck, workshop].find(r => r.items.some(item => item.id === id));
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
  if (finishReward) await finishSearchRewards(page, touch);
}

export async function start(page, label) {
  if (await page.locator('.switches').isVisible()) await page.locator('.switches button').first().click();
  await page.getByRole('button', { name: label, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: label, exact: true }).click();
  await reachLowerCorridor(page, label === 'Neu starten' ? 'de' : 'en');
  await expect(page.locator('.door')).toHaveCount(2);
  await expect(toolCase(page)).toHaveCSS('width', '96px');
  await expect(toolCase(page)).toHaveCSS('height', '104px');
  await expect(page.locator('.briefing')).toHaveCSS('height', '124px');
  await expect(page.locator('.passage')).toBeVisible();
  await expect(page.locator('.passage')).toHaveCSS('background-image', /corridor\/lower.*webp/);
  for (const sign of await page.locator('.door span').all()) {
    expect(await sign.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  }
}

export async function enter(page, label) {
  await page.getByRole('button', { name: label, exact: true }).click();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect(page.locator('.door')).toHaveCount(0);
  await expectRoomInsideViewport(page);
}

export async function leave(page) {
  await page.locator('.leave-area, .scene-door').click();
  if (await page.locator('.scene-door').count()) await page.locator('.scene-door').click();
  await expect(page.locator('.door')).toHaveCount(2);
}

export async function expectCenteredGuide(page) {
  await expect(page.locator('.instrument-panel .mascot')).toBeVisible();
  await expect.poll(() => page.locator('.guide [role=status]').evaluate(el => {
    const rect = el.getBoundingClientRect();
    return Math.abs(rect.left + rect.width / 2 - innerWidth / 2);
  })).toBeLessThan(1);
}

export async function expectRoomInsideViewport(page) {
  await expect.poll(() => page.evaluate(() => {
    const controlsAndScene = document.querySelectorAll('.glimmer-bar button, .glimmer-scene');
    const exit = document.querySelector('.leave-area')?.getBoundingClientRect();
    const bar = document.querySelector('.glimmer-bar').getBoundingClientRect();
    if (bar.height !== 124) return false;
    if (exit && (exit.height < bar.height * .8 || innerWidth - exit.right > 18)) return false;
    if (bar.top < document.querySelector('.glimmer-scene').getBoundingClientRect().bottom - 1) return false;
    return [...controlsAndScene].every((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return left >= -1 && right <= innerWidth + 1 && top >= -1 && bottom <= innerHeight + 1;
    });
  })).toBe(true);
}
