import { expect, test } from '@playwright/test';
import { clickItem, clickSpot, core, coreTargets, leave, enter, patch, start, startSearch } from './p1Helpers.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const reserved = ['thank-you-letter', 'mounting-ring'];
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

for (const lang of ['en', 'de']) {
  test(`${lang}: each find brings the next search order, and leaving or reloading keeps it`, async ({ page }) => {
    await reachCoreSearch(page, lang);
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
    await enter(page, lang === 'de' ? 'Der Kern' : 'The Core');
    await startSearch(page);
    await expect(page.locator('.finds button')).toHaveText(afterFirst);
    await page.reload();
    await page.getByRole('button', { name: lang === 'de' ? 'Fortsetzen' : 'Resume' }).click();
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

  for (const [width, height] of [[1024, 768], [1180, 820], [1280, 720], [1440, 900], [1920, 1080], [2560, 1080]]) {
    test(`${lang} ${width}x${height}: six orders are readable and easy to tap`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await reachCoreSearch(page, lang);
      await expectComfortableList(page);
      // Later orders and, at the end, found entries are just as readable.
      for (const id of coreTargets.slice(0, 2)) await clickItem(page, id);
      await expectComfortableList(page);
      for (const id of coreTargets.slice(2, 4)) await clickItem(page, id);
      await expectComfortableList(page);
    });
  }
}

test('a search for three shows them side by side', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/');
  await page.locator('summary').click();
  await page.locator('[data-checkpoint=short]').click();
  await page.locator('dialog[open] .btn-primary').click();
  await enter(page, 'Arboretum');
  await expect(page.locator('.finds button')).toHaveCount(3);
  const tops = await page.locator('.finds button').evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
});

test('a new order appears after the find has landed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await reachCoreSearch(page);
  await clickItem(page, coreTargets[0]);
  const next = entry(page, 0);
  await expect(next).toHaveClass(/\bnext-order\b/);
  await expect(next).toHaveCSS('animation-delay', '0.85s');
});
