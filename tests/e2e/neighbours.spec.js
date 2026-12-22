import { test, expect } from '@playwright/test';
import { openRoom, saveAt } from './helpers.js';

// Items that sit close together. Each point (scene pixels) lies on the object the player sees, so it must
// collect that object and not the neighbour. tests/content/patches.test.js checks the patches themselves.
const PAIRS = [
  { room: 'cabinet', index: 0, points: { 'ship-in-bottle': [1868, 888], 'chess-knight': [1735, 890] } },
  { room: 'core', index: 4, points: { 'beach-pebble': [1030, 1240], 'old-name-plate': [905, 1310] } },
  { room: 'core', index: 4, points: { 'polishing-cloth': [580, 1220], 'thank-you-letter': [640, 900] } },
];

for (const input of ['mouse', 'touch']) {
  test.describe(input, () => {
    test.use({ viewport: { width: 1280, height: 800 }, hasTouch: input === 'touch' });
    for (const { room, index, points } of PAIRS) {
      test(`${Object.keys(points).join(' and ')} are collected separately`, async ({ page }) => {
        await openRoom(page, saveAt(index));
        const scene = page.locator('.glimmer-scene');
        for (const [id, [x, y]] of Object.entries(points)) {
          const box = await scene.boundingBox();
          const at = [box.x + (x / 2752) * box.width, box.y + (y / 1536) * box.height];
          await (input === 'touch' ? page.touchscreen.tap(...at) : page.mouse.click(...at));
          await expect(page.locator(`.glimmer-patch[src$="/${room}/items/${id}/patch.webp"]`)).toHaveClass(/\bon\b/);
        }
        await expect(page.locator('.glimmer-patch.on')).toHaveCount(2);
      });
    }
  });
}
