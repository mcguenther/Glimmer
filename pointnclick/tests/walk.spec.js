import { expect, test } from '@playwright/test';

test('the figure walks where the player clicks, and the picture follows it', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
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
