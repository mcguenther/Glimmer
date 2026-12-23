import { expect, test } from '@playwright/test';

// Owner requirement: the preview changes places calmly, out of a painted door and with a fade everywhere else.
test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1180, height: 820 } });

/** Note what each change of place animates: which layer of the picture, and for how long. */
async function open(page) {
  await page.addInitScript(() => {
    window.changes = [];
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      const transition = start(update);
      transition.ready.then(() => requestAnimationFrame(() => {
        window.changes.push(document.getAnimations()
          .filter((animation) => animation.effect.pseudoElement?.includes('(glimmer-place)'))
          .map((animation) => `${animation.effect.pseudoElement.match(/-(old|new)/)[1]} ${animation.effect.getTiming().duration}`));
      }));
      return transition;
    };
  });
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('en');
  await page.locator('summary').click();
  await page.locator('[data-checkpoint=memory]').click();
  await page.locator('dialog[open] .btn-primary').click();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
}

/** Click, wait for the change to be over and return what it animated. */
async function change(page, control) {
  const before = await page.evaluate(() => window.changes.length);
  await control.click();
  await expect.poll(() => page.evaluate(() => window.changes.length)).toBe(before + 1);
  await expect(page.locator('html')).not.toHaveClass(/glimmer-travel/);
  // Nothing is held over: a left-over frame would darken or hide the next change.
  expect(await page.evaluate(() => document.getAnimations().filter((animation) => animation.effect.pseudoElement).length)).toBe(0);
  return page.evaluate(() => window.changes.at(-1).sort());
}

const toCorridor = (page) => page.getByRole('button', { name: 'To corridor' });
const coreDoor = (page) => page.getByRole('button', { name: 'The Core', exact: true });

test('a room grows out of its door, the way back and the lift fade', async ({ page }) => {
  await open(page);
  expect(await change(page, toCorridor(page))).toEqual(['new 500']);
  expect(await change(page, coreDoor(page))).toEqual(['new 700', 'old 700']);
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  expect(await change(page, toCorridor(page))).toEqual(['new 500']);
  expect(await change(page, page.locator('button.lift'))).toEqual(['new 500']);
  await expect(page.locator('.closeup')).toBeVisible();
});

test('with reduced motion a door fades too', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await change(page, toCorridor(page));
  expect(await change(page, coreDoor(page))).toEqual(['new 500']);
});

test('a browser without view transitions changes the place at once', async ({ page }) => {
  await page.addInitScript(() => { document.startViewTransition = undefined; });
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('en');
  await page.locator('summary').click();
  await page.locator('[data-checkpoint=memory]').click();
  await page.locator('dialog[open] .btn-primary').click();
  await toCorridor(page).click();
  await coreDoor(page).click();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
});
