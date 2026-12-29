import { expect, test } from '@playwright/test';

/** Where a point of the scene is on screen now, wherever the camera is. */
const at = (page, x, y) => page.evaluate((point) => {
  const { a, e, f } = new DOMMatrix(getComputedStyle(document.querySelector('.world')).transform);
  return [point[0] * a + e, point[1] * a + f];
}, [x, y]);

test('the figure walks where the player clicks, and the picture follows it', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?story=test-story');
  const stage = page.locator('[data-walking]');
  const read = async (name) => Number(await stage.getAttribute(`data-${name}`));
  const [x, camera] = [await read('x'), await read('camera')];
  await page.mouse.click(1300, 700);
  await expect(stage).toHaveAttribute('data-walking', 'true');
  await expect(stage).toHaveAttribute('data-walking', 'false', { timeout: 15000 });
  expect(await read('x')).toBeGreaterThan(x + 200);
  await expect.poll(() => read('camera')).toBeGreaterThan(camera);
  await page.mouse.dblclick(200, 700);
  await expect(stage).toHaveAttribute('data-running', 'true');
  expect(errors).toEqual([]);
});

test.describe('on a tablet', () => {
  test.use({ hasTouch: true, viewport: { width: 1180, height: 820 } });

  test('a tap offers what can be done, and progress survives a reload', async ({ page }) => {
    await page.goto('/?story=test-story&instant');
    await page.touchscreen.tap(...await at(page, 460, 430));
    await page.locator('.menu .main').tap();
    await expect(page.locator('.speech')).toBeVisible();
    await expect(page.locator('[data-item=screwdriver]')).toBeVisible();
    await page.reload();
    await expect(page.locator('[data-item=screwdriver]')).toBeVisible();
  });

  test('a reply can be chosen, and the finale skipped to the end screen', async ({ page }) => {
    await page.goto('/?story=test-story&instant');
    const yard = async (clock) => {
      await page.evaluate((state) => localStorage.setItem('pointnclick:test-story', JSON.stringify(state)),
        { place: 'yard', things: { cushion: 'lifted', crate: 'open', clock, door: 'open' }, items: [], done: ['ask-time'] });
      await page.reload();
      await page.touchscreen.tap(...await at(page, 1050, 450));
      await page.locator('.menu .main').tap();
    };
    await yard('stopped');
    await page.locator('[data-reply=ask-soup]').tap();
    await expect(page.locator('.speech')).toBeVisible();
    // Far enough apart that two taps never count as a double tap.
    for (const x of [600, 700, 800]) await page.touchscreen.tap(x, 120);
    await expect(page.locator('[data-reply=ask-recipe]')).toBeVisible();

    await yard('running');
    await page.locator('.skip').tap();
    await expect(page.locator('.end')).toBeVisible();
  });
});
