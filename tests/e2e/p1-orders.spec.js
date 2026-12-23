import { expect, test } from './previewTest.js';
import { clickItem, clickSpot, core, coreTargets, leave, enter, patch, start, startSearch } from './p1Helpers.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const reserved = ['thank-you-letter', 'mounting-ring'];
const sizes = [[1024, 768], [1180, 820], [1280, 720], [1440, 900], [2560, 1080]];
const entry = (page, index) => page.locator('.finds li').nth(index);

async function reachCoreSearch(page, lang = 'en') {
  await page.goto('/');
  await page.getByRole('combobox').selectOption(lang);
  await start(page, lang === 'de' ? 'Neu starten' : 'Start fresh');
  await enter(page, lang === 'de' ? 'Der Kern' : 'The Core', 'core.first-visit');
  await startSearch(page);
}

/** Every order is completely readable, comfortable to tap and inside the list. */
async function expectComfortableList(page) {
  await expect(page.locator('.finds button')).toHaveCount(6);
  const problems = await page.locator('.finds').evaluate((list) => {
    const bounds = list.getBoundingClientRect();
    return [...list.querySelectorAll('button')].flatMap((button) => {
      const box = button.getBoundingClientRect();
      const name = button.querySelector('span');
      const issues = [];
      if (box.height < 43.5) issues.push(`low: ${box.height}`);
      if (box.top < bounds.top - 1 || box.bottom > Math.min(bounds.bottom, innerHeight) + 1
        || box.left < bounds.left - 1 || box.right > bounds.right + 1) issues.push('outside');
      if (name.scrollHeight > name.clientHeight + 1 || name.scrollWidth > name.clientWidth + 1) issues.push('cut');
      // The words sit in the middle, clear of both edges. A find's picture stands left of its name.
      const words = document.createRange();
      words.selectNodeContents(name);
      const lines = words.getBoundingClientRect();
      const left = (button.querySelector('img')?.getBoundingClientRect().left ?? lines.left) - box.left;
      const right = box.right - lines.right;
      if (Math.min(left, right) < 6) issues.push(`at the edge: ${left} ${right}`);
      if (Math.abs(left - right) > 3) issues.push(`off centre: ${left} ${right}`);
      return issues.map((issue) => `${button.textContent.trim()}: ${issue}`);
    });
  });
  expect(problems).toEqual([]);
}

async function expectNoScrollbars(page) {
  expect(await page.evaluate(() => {
    const { scrollWidth, scrollHeight } = document.documentElement;
    return [scrollWidth <= innerWidth, scrollHeight <= innerHeight];
  })).toEqual([true, true]);
}

/** A found item is covered by a patch of the clean background, which must sit exactly on it at every size. */
async function expectPatchesOnFinds(page) {
  const gaps = await page.evaluate(({ items, scene }) => {
    const box = document.querySelector('.glimmer-scene').getBoundingClientRect();
    const kx = box.width / scene.width, ky = box.height / scene.height;
    return [...document.querySelectorAll('.glimmer-patch.on')].flatMap((img) => {
      const [x0, y0, x1, y1] = items[img.src.split('/items/')[1].split('/')[0]];
      const { left, top, width, height } = img.getBoundingClientRect();
      return [left - box.left - x0 * kx, top - box.top - y0 * ky, width - (x1 - x0 + 1) * kx, height - (y1 - y0 + 1) * ky].map(Math.abs);
    });
  }, { items: Object.fromEntries(core.items.map(({ id, patch }) => [id, patch])), scene: core.scene });
  expect(Math.max(0, ...gaps)).toBeLessThan(1.5);
}

test('each find brings the next search order, and leaving or reloading keeps it', async ({ page }) => {
  await reachCoreSearch(page);
  await expect(page.locator('.finds button')).toHaveCount(6);
  await expect(page.locator('.guide')).toContainText('0/8');
  const names = await page.locator('.finds button').allTextContents();

  // The letter and the ring stay reserved for the story.
  // The preview does not ship their masks, so the test taps the middle of each box.
  for (const id of reserved) await clickSpot(page, core.items.find((item) => item.id === id).bbox);
  await expect(page.locator('.guide')).toContainText('0/8');

  // The found object's slot gets the next order; the others stay where they are.
  await clickItem(page, coreTargets[1]);
  await expect(page.locator('.guide')).toContainText('1/8');
  await expect(entry(page, 1)).not.toHaveText(names[1]);
  for (const index of [0, 2, 3, 4, 5]) await expect(entry(page, index)).toHaveText(names[index]);
  const afterFirst = await page.locator('.finds button').allTextContents();

  // A target which is not on the list yet counts too, and no order changes.
  await clickItem(page, coreTargets[7]);
  await expect(patch(page, coreTargets[7])).toHaveClass(/\bon\b/);
  await expect(page.locator('.guide')).toContainText('2/8');
  await expect(page.locator('.finds button')).toHaveText(afterFirst);

  await leave(page);
  await enter(page, 'The Core');
  await startSearch(page);
  await expect(page.locator('.finds button')).toHaveText(afterFirst);
  await page.reload();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.locator('.finds button')).toHaveText(afterFirst);
  await expect(page.locator('.guide')).toContainText('2/8');

  // The helper points at an object which is on the list.
  await page.locator('.pip-help, .pip').first().click();
  const hinted = await page.locator('.finds button.glimmer-hinted').textContent();
  await expect(page.locator('.guide')).toContainText(hinted.trim());

  // Once nothing waits, finds stay in their slots. All eight open the cover.
  for (const id of [0, 2, 3, 4, 5, 6].map((index) => coreTargets[index])) await clickItem(page, id);
  await expect(page.locator('.glimmer-uncovered')).toBeVisible();
  for (const id of coreTargets) await expect(patch(page, id)).toHaveClass(/\bon\b/);
  for (const id of reserved) await expect(patch(page, id)).toHaveCount(0);
});

for (const lang of ['en', 'de']) {
  test(`${lang}: six orders are readable and easy to tap at every size, and finds stay covered`, async ({ page }) => {
    await reachCoreSearch(page, lang);
    const everySize = async () => {
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        // The layout settles over a few frames after a resize.
        await expect(async () => {
          await expectComfortableList(page);
          await expectNoScrollbars(page);
          await expectPatchesOnFinds(page);
        }).toPass({ timeout: 5000 });
      }
    };
    await everySize();
    // Later orders and, at the end, found entries are just as readable.
    for (const id of coreTargets.slice(0, 2)) await clickItem(page, id);
    await everySize();
    for (const id of coreTargets.slice(2, 4)) await clickItem(page, id);
    await everySize();
    await expect(page.locator('.glimmer-patch.on')).toHaveCount(4);
  });
}
