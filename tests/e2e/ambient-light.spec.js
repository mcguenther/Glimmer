import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { MISSION, openRoom, saveAt } from './helpers.js';
import { start, enter } from './p1Helpers.js';
import { colour } from './pixels.js';

// Owner rule (docs/REQUIREMENTS.md): space the picture cannot cover glows in the picture's edge colours and
// fades into the mission background, never black. The adventure preview has such space: its bar is fixed.
const glow = (page) => page.locator('.ambient-glow');

const light = ([r, g, b]) => 0.3 * r + 0.6 * g + 0.1 * b;
const sceneBox = (page) => page.locator('.glimmer-scene').evaluate((el) => el.parentElement.getBoundingClientRect().toJSON());

test.describe('adventure preview', () => {
  test.use({ baseURL: 'http://localhost:4401', reducedMotion: 'reduce' });

  test('glows above, below and beside the picture and follows the window', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 1000 });
    await page.goto('/');
    await start(page, 'Start fresh');
    await enter(page, 'Cabinet of Curiosities');
    await expect(glow(page)).toBeVisible();
    await expect(glow(page)).toHaveCSS('animation-name', 'none');

    // Above and below: warm cabinet colours next to the picture, darker towards the window, never black.
    await expect(async () => {
      const scene = await sceneBox(page);
      for (const [near, far] of [[scene.y - 12, 2], [scene.y + scene.height + 8, 1000 - 124 - 8]]) {
        const strip = (y) => colour(page, { x: 400, y: Math.round(y), width: 200, height: 4 });
        const seam = await strip(near), edge = await strip(far);
        expect(seam[0]).toBeGreaterThan(seam[2] + 15);
        expect(light(seam)).toBeGreaterThan(light(edge) + 10);
        expect(light(edge)).toBeGreaterThan(12);
      }
    }).toPass({ timeout: 5000 });

    // A wide window leaves the space at the sides instead.
    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect(async () => {
      const scene = await sceneBox(page);
      expect(scene.x).toBeGreaterThan(40);
      for (const [near, far] of [[scene.x - 8, 0], [scene.x + scene.width + 4, 1916]]) {
        const strip = (x) => colour(page, { x: Math.round(x), y: 300, width: 4, height: 300 });
        const seam = await strip(near), edge = await strip(far);
        expect(light(seam)).toBeGreaterThan(light(edge) + 8);
        expect(light(edge)).toBeGreaterThan(12);
      }
    }).toPass({ timeout: 5000 });
  });

  test('stays dark beside the unlit half of the Observation Deck', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await page.locator('summary').click();
    await page.locator('[data-checkpoint=upper]').click();
    await page.locator('dialog[open] .btn-primary').click();
    await enter(page, 'Observation Deck');
    await expect(glow(page)).toBeVisible();
    await expect(async () => {
      const scene = await sceneBox(page);
      const strip = (x) => colour(page, { x: Math.round(x), y: 100, width: 6, height: 500 });
      const light = ([r, g, b]) => 0.3 * r + 0.6 * g + 0.1 * b;
      const inside = await strip(scene.x + scene.width - 8), beside = await strip(scene.x + scene.width + 4);
      expect(light(beside)).toBeLessThan(light(inside) + 10);
    }).toPass({ timeout: 5000 });
  });
});

test('breathes slightly, and stays away when the picture fills its space', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openRoom(page, saveAt(0));
  await expect(glow(page)).toBeHidden();
  // Breathing changes only the opacity of a finished bitmap: a CSS filter would be recomputed every frame.
  await expect(glow(page)).toHaveCSS('filter', 'none');
  await expect(glow(page)).toHaveCSS('animation-name', 'ambient-breathe');
});

test('lights the mission map in the colours of the cover', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/de/');
  await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [`glimmer:save:${MISSION}`, saveAt(1)]);
  await page.goto('/spielen/eigentlich-nur-ein-kleines-missverstaendnis/');
  await expect(glow(page)).toBeVisible();
  await expect(async () => {
    // The empty band between the introduction and the room cards: warm light on the dark blue background.
    const [r, , b] = await colour(page, { x: 620, y: 360, width: 200, height: 40 });
    expect(r).toBeGreaterThan(b);
  }).toPass({ timeout: 5000 });
});

const workshop = JSON.parse(readFileSync(new URL(`../../public/missions/${MISSION}/rooms/workshop/room.json`, import.meta.url)));
const SCREENS = {
  'a mini-game': saveAt(2, { found: { workshop: workshop.items.map((i) => i.id) }, used: { workshop: (workshop.interactions ?? []).map((i) => i.id) } }),
  'the epilogue': saveAt(5),
};
for (const [name, save] of Object.entries(SCREENS)) {
  test(`lights ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/de/');
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [`glimmer:save:${MISSION}`, save]);
    await page.goto('/spielen/eigentlich-nur-ein-kleines-missverstaendnis/');
    await page.getByRole('button', { name: /Weiterspielen|Los geht/ }).first().click();
    await expect(page.getByRole('heading', { name: 'Räume' })).toHaveCount(0);
    await expect(glow(page)).toBeVisible();
  });
}
