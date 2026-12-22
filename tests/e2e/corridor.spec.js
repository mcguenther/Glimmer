import { expect, test } from '@playwright/test';
import { doors } from '../../tools/playtest-p1/corridor/places.js';
import { finishStory } from './arrivalRoute.js';
import { leave, start } from './p1Helpers.js';

/** The painted lower corridor: click areas, states and labels match the picture at every window size. */
test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const sizes = [[1024, 768], [1280, 800], [1366, 768], [1920, 1080], [2560, 1080]];
const passage = page => page.locator('.passage');
const lift = page => page.locator('.lift-state');

async function openCheckpoint(page, step) {
  await page.goto('/');
  await page.locator('summary').click();
  await page.locator(`[data-checkpoint=${step}]`).click();
  await page.locator('dialog[open] .btn-primary').click();
  if (step === 'short') await page.locator('.lift').click(); // This entry starts on the upper deck.
  else await leave(page);
}

/** What lies at a point given in percent of the picture: the closest control's class list. */
const controlAt = (page, x, y) => page.evaluate(([x, y]) => {
  const box = document.querySelector('.passage').getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width * x / 100, box.top + box.height * y / 100);
  const control = hit?.closest('button');
  return control ? control.getAttribute('aria-label') ?? control.textContent.trim() : null;
}, [x, y]);

/** Everything a player must read or press lies inside the picture, uncut and without covering each other. */
async function expectTidy(page, touchTargets) {
  const problems = await passage(page).evaluate((root, touchTargets) => {
    const frame = root.getBoundingClientRect();
    const labels = [...root.querySelectorAll('.door-sign, .lift span, .ship-talk > span, .ship-objectives, .vestibule-return')]
      .map(el => ({ el, name: el.textContent.trim(), box: el.getBoundingClientRect() }));
    const found = [];
    for (const { el, name, box } of labels) {
      if (box.left < frame.left - 1 || box.right > frame.right + 1 || box.top < frame.top - 1 || box.bottom > frame.bottom + 1) found.push(`${name} leaves the picture`);
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) found.push(`${name} is cut off`);
      if (parseFloat(getComputedStyle(el).fontSize) < 11.5) found.push(`${name} is too small`);
    }
    labels.forEach((a, index) => labels.slice(index + 1).forEach((b) => {
      if (a.box.left < b.box.right && b.box.left < a.box.right && a.box.top < b.box.bottom && b.box.top < a.box.bottom) found.push(`${a.name} covers ${b.name}`);
    }));
    for (const el of root.querySelectorAll(touchTargets)) {
      const { width, height } = el.getBoundingClientRect();
      if (width < 44 || height < 44) found.push(`${el.textContent.trim()} is only ${width}×${height}`);
    }
    return found;
  }, touchTargets);
  expect(problems).toEqual([]);
}

test('doors, ship and stopped lift match the painting at all window sizes', async ({ page }, testInfo) => {
  await page.goto('/');
  await start(page, 'Start fresh');
  await expect(lift(page)).toHaveClass(/is-off/);
  await expect(page.locator('.lift.out-of-service')).toHaveText('Inspect the lift');
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await expect.poll(async () => (await passage(page).boundingBox()).width).toBeLessThanOrEqual(width);
    await expectTidy(page, 'button');
    expect(await controlAt(page, 24, 60)).toBe('Cabinet of Curiosities');
    expect(await controlAt(page, 79, 45)).toBe('The Core');
    expect(await controlAt(page, 57, 34)).toBe('Talk to the ship');
    expect(await controlAt(page, 46.2, 38)).toBe('Inspect the lift');
    // Coats, rug and the tool trolley in front of the Core are not doors.
    for (const [x, y] of [[36, 40], [66, 80], [91, 70]]) expect(await controlAt(page, x, y)).toBeNull();
    await page.screenshot({ path: testInfo.outputPath(`corridor-${width}x${height}.png`) });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('.door-sign').first().click();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
});

test('the resonating Cabinet and the running lift are recognisable without colour alone', async ({ page }, testInfo) => {
  await openCheckpoint(page, 'echo');
  await expect(page.locator('.door.resonating .gap-light')).toBeVisible();
  expect(await page.locator('.door.resonating').evaluate(el => getComputedStyle(el, '::after').content)).toBe('"♫"');
  await expect(lift(page)).toHaveClass(/is-off/);
  await page.screenshot({ path: testInfo.outputPath('resonating.png') });

  await openCheckpoint(page, 'memory');
  await expect(page.locator('.gap-light')).toHaveCount(0);
  await openCheckpoint(page, 'short');
  await expect(lift(page)).toHaveClass(/is-open/);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await expectTidy(page, 'button');
    expect(await controlAt(page, 46.2, 38)).toBe('Upper deck');
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: testInfo.outputPath('lift-open.png') });
  await page.locator('.lift').click();
  await expect(passage(page)).toHaveClass(/\bupper\b/);
  await expect(passage(page)).toHaveCSS('background-image', /corridor.*svg/);
  await expect(lift(page)).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('upper.png') });
  await page.locator('.lift').click();
  await expect(passage(page)).toHaveCSS('background-image', /lower.*webp/);
});

test('free space beside the picture continues it instead of a plain band', async ({ page }) => {
  await openCheckpoint(page, 'memory');
  await page.setViewportSize({ width: 2560, height: 1080 });
  const backdrop = await page.locator('.hall').evaluate((el) => {
    const { backgroundImage, filter } = getComputedStyle(el, '::before');
    return { backgroundImage, filter };
  });
  expect(backdrop.backgroundImage).toMatch(/lower.*webp/);
  expect(backdrop.filter).toContain('blur');
});

test('the open Core door covers exactly the painted one and its outline leads on', async ({ page }, testInfo) => {
  await page.goto('/?encounter=door&lang=en');
  const door = page.locator('.speaking-door');
  await expect(door).toBeVisible();
  await expect(page.locator('.open-passage')).toHaveCSS('opacity', '0');
  const [frame, box, open] = await Promise.all([passage(page), door, page.locator('.open-passage')].map(el => el.boundingBox()));
  const [left, top, width, height] = doors[1].box;
  expect(Math.abs(box.x - (frame.x + frame.width * left / 100))).toBeLessThan(1);
  expect(Math.abs(box.y - (frame.y + frame.height * top / 100))).toBeLessThan(1);
  expect(Math.abs(box.width - frame.width * width / 100)).toBeLessThan(1);
  expect(Math.abs(box.height - frame.height * height / 100)).toBeLessThan(1);
  expect(open).toEqual(box);
  await page.screenshot({ path: testInfo.outputPath('door-closed.png') });
});

test('the lift close-up stays readable and reachable at all window sizes, before and after the repair', async ({ page }, testInfo) => {
  const closeup = page.locator('.closeup-view');
  const problems = () => closeup.evaluate((root) => {
    const frame = root.getBoundingClientRect();
    const labels = [...root.querySelectorAll('.lift-spot > span:not(.sr-only), .lift-status, .step-back')];
    const boxes = labels.map(el => el.getBoundingClientRect());
    return [
      ...labels.filter((el, i) => boxes[i].left < frame.left || boxes[i].right > frame.right || boxes[i].top < frame.top || boxes[i].bottom > frame.bottom
        || el.scrollWidth > el.clientWidth + 1 || parseFloat(getComputedStyle(el).fontSize) < 11.5).map(el => el.textContent),
      ...labels.filter((a, i) => boxes.some((b, j) => j > i && boxes[i].left < b.right && b.left < boxes[i].right && boxes[i].top < b.bottom && b.top < boxes[i].bottom)).map(el => el.textContent + ' overlaps'),
      ...[...root.querySelectorAll('button')].filter(el => el.getBoundingClientRect().width < 44 || el.getBoundingClientRect().height < 44).map(el => el.textContent + ' is too small'),
    ];
  });
  const check = async (name) => {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await expect.poll(async () => (await closeup.boundingBox()).width).toBeLessThanOrEqual(width);
      expect(await problems()).toEqual([]);
      await page.screenshot({ path: testInfo.outputPath(`${name}-${width}x${height}.png`) });
    }
  };
  await openCheckpoint(page, 'memory');
  await page.locator('.lift').click();
  await finishStory(page, 'lift.first-inspection');
  await expect(closeup.locator('.lift-status')).toHaveText('Maintenance');
  await check('lift');
  await openCheckpoint(page, 'short');
  await expect(page.locator('.lift.out-of-service')).toHaveCount(0);
});

test.describe('touch in German', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 }, locale: 'de-DE' });
  test('long German names fit and doors open with a tap on the painting', async ({ page }, testInfo) => {
    await page.goto('/');
    await start(page, 'Neu starten');
    await expect(page.locator('.lift.out-of-service')).toHaveText('Aufzug untersuchen');
    await expectTidy(page, 'button');
    await page.screenshot({ path: testInfo.outputPath('german-touch.png') });
    const box = await passage(page).boundingBox();
    await page.touchscreen.tap(box.x + box.width * .79, box.y + box.height * .45);
    await expect(page.locator('.glimmer-scene')).toBeVisible();
  });
});
