import { test, expect } from '@playwright/test';
import { openRoom, saveAt, inside } from './helpers.js';

test('a collected object flies from its place and leaves its icon in the list', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openRoom(page, saveAt(0));
  const scene = await page.locator('.glimmer-scene').boundingBox();
  await page.mouse.click(scene.x + (1735 / 2752) * scene.width, scene.y + (890 / 1536) * scene.height);

  const flyer = page.locator('.glimmer-flyer');
  await expect(flyer).toHaveAttribute('src', /chess-knight\/sprite\.webp$/);
  // Hold the flight early on, where the object is largest.
  await flyer.evaluate((el) => el.getAnimations().forEach((a) => { a.pause(); a.currentTime = 250; }));
  await testInfo.attach('flight', { body: await page.screenshot(), contentType: 'image/png' });
  await flyer.evaluate((el) => el.getAnimations().forEach((a) => a.finish()));
  await expect(flyer).toHaveCount(0);

  const icon = page.locator('img[src$="chess-knight/icon.webp"]');
  await expect(icon).toBeVisible();
  expect(await icon.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
  expect(inside(await icon.locator('..').boundingBox(), await icon.boundingBox())).toBe(true);
});
