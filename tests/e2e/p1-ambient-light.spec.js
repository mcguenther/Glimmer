import { test, expect } from './previewTest.js';
import { start, enter } from './p1Helpers.js';
import { colour } from './pixels.js';

// The same owner rule as in ambient-light.spec.js. The adventure preview has such space: its bar is fixed.
test.use({ baseURL: 'http://localhost:4401', reducedMotion: 'reduce' });

const glow = (page) => page.locator('.ambient-glow');
const light = ([r, g, b]) => 0.3 * r + 0.6 * g + 0.1 * b;
const sceneBox = (page) => page.locator('.glimmer-scene').evaluate((el) => el.parentElement.getBoundingClientRect().toJSON());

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

  // A very wide window leaves the space at the sides instead, between the bar and the picture on the left.
  await page.setViewportSize({ width: 2560, height: 1080 });
  await expect(async () => {
    const scene = await sceneBox(page);
    const bar = await page.locator('.instrument-panel').boundingBox();
    expect(scene.x - bar.width).toBeGreaterThan(40);
    for (const [near, far] of [[scene.x - 8, bar.width + 2], [scene.x + scene.width + 4, 2556]]) {
      const strip = (x) => colour(page, { x: Math.round(x), y: 300, width: 4, height: 300 });
      const seam = await strip(near), edge = await strip(far);
      expect(light(seam)).toBeGreaterThan(light(edge) + 8);
      expect(light(edge)).toBeGreaterThan(12);
    }
  }).toPass({ timeout: 5000 });
});

test('stays dark beside the unlit half of the Observation Deck', async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1080 });
  await page.goto('/');
  await page.locator('summary').click();
  await page.locator('[data-checkpoint=upper]').click();
  await page.locator('dialog[open] .btn-primary').click();
  await enter(page, 'Observation Deck', 'observation-deck.first-visit');
  await expect(glow(page)).toBeVisible();
  await expect(async () => {
    const scene = await sceneBox(page);
    const strip = (x) => colour(page, { x: Math.round(x), y: 100, width: 6, height: 500 });
    const inside = await strip(scene.x + scene.width - 8), beside = await strip(scene.x + scene.width + 4);
    expect(light(beside)).toBeLessThan(light(inside) + 10);
  }).toPass({ timeout: 5000 });
});
