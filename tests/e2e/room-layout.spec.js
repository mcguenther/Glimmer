import { test, expect } from '@playwright/test';
import { openRoom, saveAt, inside } from './helpers.js';

// Owner rules (docs/REQUIREMENTS.md): no black bands, no page or bar scrollbars, and the bar position with
// the larger picture wins: left side bar on 16:9 and wider, bar below on 16:10 and 4:3.
const SIZES = [[1366, 768, 'left'], [2560, 1080, 'left'], [1440, 900, 'below'], [1024, 768, 'below']];

async function expectStageFills(page, w, h) {
  const box = await page.locator('.glimmer-stage').boundingBox();
  expect(Math.round(box.width)).toBeGreaterThanOrEqual(w - 1);
  expect(Math.round(box.height)).toBeGreaterThanOrEqual(h - 1);
}

for (const [w, h, side] of SIZES) {
  test(`room at ${w}x${h}: fills the window, bar ${side}, only the list scrolls`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await openRoom(page, saveAt(0));
    await expectStageFills(page, w, h);
    const doc = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, cw: innerWidth, ch: innerHeight }));
    expect(doc.sw).toBeLessThanOrEqual(doc.cw);
    expect(doc.sh).toBeLessThanOrEqual(doc.ch);

    const bar = page.locator('.glimmer-bar');
    const barBox = await bar.boundingBox();
    expect(inside({ x: 0, y: 0, width: w, height: h }, barBox)).toBe(true);
    // The bar itself never scrolls (in neither direction); at most the item list does.
    const barScroll = await bar.evaluate((el) => ({ x: el.scrollWidth - el.clientWidth, y: el.scrollHeight - el.clientHeight }));
    expect(barScroll.x).toBeLessThanOrEqual(1);
    expect(barScroll.y).toBeLessThanOrEqual(1);
    // Every control in the bar is fully visible.
    for (const b of await bar.locator('button:visible').all()) {
      const box = await b.boundingBox();
      if (!box) continue;
      const list = await page.locator('.glimmer-bar ul').first().boundingBox();
      const inList = list && inside(list, { ...box, height: 1, width: 1 });
      if (!inList) expect(inside(barBox, box), await b.getAttribute('aria-label')).toBe(true);
    }

    if (side === 'left') {
      expect(Math.round(barBox.x)).toBe(0);
      expect(Math.round(barBox.height)).toBe(h);
      const scene = await page.locator('.glimmer-scene').evaluate((el) => el.parentElement.getBoundingClientRect().toJSON());
      expect(barBox.x).toBeLessThan(scene.x);
      if (w / h > 2) expect(Math.round(scene.height)).toBe(h); // Wide window: the picture takes the full height.
      // The side list starts at its first item, fully visible.
      const list = page.locator('.glimmer-bar ul').first();
      expect((await list.locator('li').first().boundingBox()).y).toBeGreaterThanOrEqual((await list.boundingBox()).y - 1);
      expect(await list.evaluate((el) => el.scrollTop)).toBe(0);
    } else {
      expect(Math.round(barBox.y + barBox.height)).toBe(h);
      expect(Math.round(barBox.width)).toBe(w);
    }

    // The mission map fills the window as well.
    await page.getByRole('button', { name: 'Menü' }).click();
    await page.getByRole('button', { name: 'Weiterspielen' }).first().waitFor();
    await expectStageFills(page, w, h);
  });
}
