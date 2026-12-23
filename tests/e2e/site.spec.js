import { test, expect } from '@playwright/test';
import { MISSION, inside } from './helpers.js';

const RUN = `glimmer:adventure:${MISSION}`;

test('a German browser on / lands on /de/', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'de-DE' });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(/\/de\/$/);
  await ctx.close();
});

test('an English choice is remembered', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'de-DE' });
  const page = await ctx.newPage();
  await page.goto('/de/');
  await page.locator('[data-lang-choice="en"]').first().click();
  await page.goto('/');
  await expect(page).toHaveURL(/\/$/);
  await expect(page).not.toHaveURL(/\/de\//);
  await ctx.close();
});

test('pages load without errors in both languages', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  for (const path of ['/', '/de/', '/how-to-play/', '/so-wird-gespielt/', '/missions/merely-a-small-misunderstanding/', '/missionen/eigentlich-nur-ein-kleines-missverstaendnis/']) {
    await page.goto(path);
  }
  expect(errors).toEqual([]);
});

test('German pages use German words in the address, English pages English ones', async ({ page }) => {
  await page.goto('/de/');
  const de = await page.locator(`a[href^="/spielen/"], a[href^="/missionen/"]`).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(de.length).toBeGreaterThan(0);
  for (const h of de) expect(h).toMatch(/^\/(spielen|missionen)\/eigentlich-nur-ein-kleines-missverstaendnis\/$/);
  await page.goto('/');
  const en = await page.locator(`a[href^="/play/"], a[href^="/missions/"]`).evaluateAll((as) => as.map((a) => a.getAttribute('href')).filter((h) => !h.endsWith('.webp')));
  for (const h of en) expect(h).toMatch(/^\/(play|missions)\/merely-a-small-misunderstanding\/$/);
  await page.goto('/missionen/eigentlich-nur-ein-kleines-missverstaendnis/');
  await page.locator('[data-lang-choice="en"]').first().click();
  await expect(page).toHaveURL(/\/missions\/merely-a-small-misunderstanding\/$/);
});

test('home page: explains the collection, then puts Continue first and shows only the latest finds', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/de/');
  // Newcomers: an explanation and the featured mission, no Continue card.
  const card = page.locator(`[data-mission-card="${MISSION}"]`);
  const resume = page.locator(`section:not([data-mission-section]) a[href*="/spielen/"]`);
  await expect(page.locator('h1 + p')).toBeVisible();
  await expect(card).toBeVisible();
  await expect(resume).toHaveCount(0);
  const found = { cabinet: ['quill', 'monocle', 'lodestone', 'chess-knight'], arboretum: ['garden-gnome', 'goat-bell', 'watering-can'] };
  await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [RUN, { finished: false, save: { found } }]);
  await page.reload();
  // Returning players: the mission moves into the Continue card above the collection, so it shows once.
  await expect(resume).toBeVisible();
  await expect(card).toBeHidden();
  // Seven finds fit; with more, only the latest eight get a tile.
  const tiles = page.locator('li:has(img)');
  await expect(tiles).toHaveCount(7);
  for (const t of await tiles.all()) {
    const box = await t.boundingBox();
    const img = await t.locator('img').boundingBox();
    expect(inside(box, img)).toBe(true);
  }
  const doc = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(doc).toBeLessThanOrEqual(0);

  found.arboretum.push('gardening-glove', 'seed-crystal');
  await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [RUN, { finished: false, save: { found } }]);
  await page.reload();
  await expect(tiles).toHaveCount(8);
  await expect(tiles.first().locator('img')).toHaveAttribute('src', /seed-crystal/);
  await expect(page.getByText('+1', { exact: true })).toBeVisible();
});
