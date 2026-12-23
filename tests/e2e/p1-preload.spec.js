import { expect, test } from '@playwright/test';

// Owner requirement: the preview loads neighbouring places ahead, but only once the current one is there.
test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce' });

/** Image paths the page asks for, in order. */
function watchImages(page) {
  const asked = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'image') asked.push(new URL(request.url()).pathname);
  });
  return asked;
}
const has = (asked, part) => asked.some((path) => path.includes(part));

async function open(page, checkpoint) {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('en');
  await page.locator('summary').click();
  await page.locator(`[data-checkpoint=${checkpoint}]`).click();
  await page.locator('dialog[open] .btn-primary').click();
}

/** Enter through `control` and expect every picture of the new place (`own` paths) to be loaded already. */
async function enterLoaded(page, asked, control, arrived, own) {
  await page.waitForLoadState('networkidle');
  const before = asked.length;
  await control.click();
  await expect(arrived).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  // What it asks for now belongs to the places one step further on.
  expect(asked.slice(before).filter((path) => own.some((part) => path.includes(part)))).toEqual([]);
}

test('nothing of a neighbour is asked for while the room is still opening', async ({ page }) => {
  const asked = watchImages(page);
  let release;
  const waiting = new Promise((resolve) => { release = resolve; });
  await page.route('**/rooms/cabinet/scene*.webp', async (route) => {
    await waiting;
    await route.continue();
  });
  await open(page, 'memory');
  await expect(page.locator('.room-opening')).toBeVisible();
  await page.waitForTimeout(500);
  expect(has(asked, 'corridor/lower')).toBe(false);
  release();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect.poll(() => has(asked, 'corridor/lower')).toBe(true);
  // The Core is two steps away from the Cabinet.
  expect(has(asked, 'rooms/core/')).toBe(false);
});

test('each neighbour of a place is there when the player enters it', async ({ page }) => {
  const asked = watchImages(page);
  await open(page, 'memory');
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect.poll(() => has(asked, 'corridor/lower')).toBe(true);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'To corridor' }).click();

  // The lower corridor: both rooms behind its doors and the close-up of the broken lift.
  await expect.poll(() => has(asked, 'corridor/lift-closeup') && has(asked, 'rooms/core/items/')).toBe(true);
  expect(has(asked, 'corridor/upper')).toBe(false);
  await enterLoaded(page, asked, page.getByRole('button', { name: 'The Core', exact: true }), page.locator('.glimmer-scene'),
    ['rooms/core/', 'figures/']);
  await page.getByRole('button', { name: 'To corridor' }).click();
  await enterLoaded(page, asked, page.locator('button.lift'), page.locator('.closeup'), ['corridor/lift-']);
});

test('the places of the upper deck are there when the player enters them', async ({ page }) => {
  const asked = watchImages(page);
  await open(page, 'upper');
  await expect(page.locator('.hall.upstairs')).toBeVisible();
  // Every room up there, the one behind the hatch included, and the way back down.
  const near = ['rooms/arboretum/', 'rooms/observation-deck/', 'rooms/workshop/', 'corridor/lower'];
  await expect.poll(() => near.filter((part) => !has(asked, part))).toEqual([]);
  await enterLoaded(page, asked, page.getByRole('button', { name: 'Arboretum', exact: true }), page.locator('.glimmer-scene'),
    ['rooms/arboretum/', 'figures/']);
});
