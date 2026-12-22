import { expect, test } from '@playwright/test';
import { doors } from '../../tools/playtest-p1/corridor/places.js';
import { leave, start } from './p1Helpers.js';
import { colour } from './pixels.js';

/** The two painted corridors: click areas, states and labels match the picture at every window size. */
test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const sizes = [[1024, 768], [1280, 800], [1366, 768], [1920, 1080], [2560, 1080]];
const passage = page => page.locator('.passage');
const lift = page => page.locator('.lift-state');
const room = (page, name) => page.locator('.glimmer-scene').getByRole('img', { name, exact: true });

/** Ways out of the upper corridor and painted things that lead nowhere, in percent of the picture. */
const garden = [57.4, 57.4], observatory = [72.7, 51], hatch = [87, 40], down = [40.4, 61.6];
const scenery = [[15, 25], [32, 58], [66, 62], [80, 60], [93, 83], [65, 90]];

/** Starts at a checkpoint and stands in the corridor; those on the upper deck begin there. */
async function openCheckpoint(page, step) {
  await page.goto('/');
  await page.locator('summary').click();
  await page.locator(`[data-checkpoint=${step}]`).click();
  await page.locator('dialog[open] .btn-primary').click();
  if (!['upper', 'workshop'].includes(step)) await leave(page);
  await expect(page.locator('.door')).toHaveCount(2);
}

/** The picture follows a new window size a moment later. Until then a point may lie outside the window. */
async function resize(page, width, height) {
  await page.setViewportSize({ width, height });
  let last;
  await expect.poll(async () => {
    const box = await passage(page).boundingBox();
    const settled = JSON.stringify(box) === last && box.width <= width && box.height <= height;
    last = JSON.stringify(box);
    return settled;
  }, { intervals: [100] }).toBe(true);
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
    const labels = [...root.querySelectorAll('.door-sign, .lift span, .lift-locked, .ship-talk > span, .ship-objectives, .vestibule-return')]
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

test('doors, ship and locked lift match the painting at all window sizes', async ({ page }, testInfo) => {
  await page.goto('/');
  await start(page, 'Start fresh');
  await expect(lift(page)).toHaveClass(/is-off/);
  await expect(page.locator('.lift-locked')).toHaveText('Lift out of service');
  await expect(page.locator('.lift')).toHaveCount(0);
  for (const [width, height] of sizes) {
    await resize(page, width, height);
    await expectTidy(page, 'button');
    expect(await controlAt(page, 24, 60)).toBe('Cabinet of Curiosities');
    expect(await controlAt(page, 79, 45)).toBe('The Core');
    expect(await controlAt(page, 57, 34)).toBe('Talk to the ship');
    // Coats, rug and the tool trolley in front of the Core are not doors.
    for (const [x, y] of [[36, 40], [66, 80], [91, 70]]) expect(await controlAt(page, x, y)).toBeNull();
    await page.screenshot({ path: testInfo.outputPath(`corridor-${width}x${height}.png`) });
  }
  await resize(page, 1440, 900);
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
  await expect(lift(page)).toHaveClass(/is-open/);
  for (const [width, height] of sizes) {
    await resize(page, width, height);
    await expectTidy(page, 'button');
    expect(await controlAt(page, 46.2, 38)).toBe('Upper deck');
  }
  await resize(page, 1440, 900);
  await page.screenshot({ path: testInfo.outputPath('lift-open.png') });
  await page.locator('.lift').click();
  await expect(passage(page)).toHaveClass(/\bupper\b/);
  await expect(passage(page)).toHaveCSS('background-image', /upper.*webp/);
  await expect(lift(page)).toHaveCount(0);
  await page.locator('.lift').click();
  await expect(passage(page)).toHaveCSS('background-image', /lower.*webp/);
});

test('garden, observatory and lift match the upper painting while the workshop is dark', async ({ page }, testInfo) => {
  await openCheckpoint(page, 'upper');
  for (const [width, height] of sizes) {
    await resize(page, width, height);
    await expectTidy(page, 'button');
    expect(await controlAt(page, ...garden)).toBe('Arboretum');
    expect(await controlAt(page, ...observatory)).toBe('Observation Deck');
    expect(await controlAt(page, ...down)).toBe('Main deck');
    // Glass, ladder, walls, the lantern and the garland in front are not doors, nor is the closed hatch.
    for (const [x, y] of [...scenery, hatch]) expect(await controlAt(page, x, y)).toBeNull();
    await page.screenshot({ path: testInfo.outputPath(`upper-${width}x${height}.png`) });
  }
  await expect(page.locator('.hatch')).toHaveClass(/is-off/);
  await expect(passage(page)).not.toContainText('Workshop');
  await page.locator('.door-sign').first().click();
  await expect(room(page, 'Arboretum')).toBeVisible();
});

test('the prism lights the workshop hatch, and every way out leads where its sign says', async ({ page }, testInfo) => {
  await openCheckpoint(page, 'workshop');
  await expect(page.locator('.hatch')).not.toHaveClass(/is-off/);
  for (const [width, height] of sizes) {
    await resize(page, width, height);
    await expectTidy(page, 'button');
    expect(await controlAt(page, ...hatch)).toBe('Workshop and Fabricator');
    for (const [x, y] of scenery) expect(await controlAt(page, x, y)).toBeNull();
    await page.screenshot({ path: testInfo.outputPath(`workshop-${width}x${height}.png`) });
  }
  await resize(page, 1440, 900);
  const at = async ([x, y]) => {
    const box = await passage(page).boundingBox();
    return [box.x + box.width * x / 100, box.y + box.height * y / 100];
  };
  // Aim again if the picture still moved.
  await expect(async () => {
    await page.mouse.move(...await at(hatch));
    await expect(page.locator('.hatch .shape')).toHaveCSS('stroke', 'rgb(255, 220, 151)', { timeout: 300 });
  }).toPass({ timeout: 5000 });
  await page.screenshot({ path: testInfo.outputPath('workshop-hover.png') });
  for (const [point, name] of [[observatory, 'Observation Deck'], [garden, 'Arboretum'], [hatch, 'Workshop and Fabricator']]) {
    await page.mouse.click(...await at(point));
    await expect(room(page, name)).toBeVisible();
    await leave(page);
  }
});

test('free space beside the pictures glows in their colours instead of a plain band', async ({ page }) => {
  await openCheckpoint(page, 'memory');
  await resize(page, 2560, 1080);
  await expect(page.locator('.hall .ambient-glow')).toBeVisible();
  // Just left of the picture the light of its edge shows; at the window's edge it has faded.
  const glows = async () => {
    await expect(async () => {
      const picture = await passage(page).boundingBox();
      const strip = (x) => colour(page, { x: Math.round(x), y: 300, width: 4, height: 300 });
      const light = ([r, g, b]) => 0.3 * r + 0.6 * g + 0.1 * b;
      expect(light(await strip(picture.x - 8))).toBeGreaterThan(light(await strip(0)) + 8);
    }).toPass({ timeout: 5000 });
  };
  await glows();
  await page.locator('.lift').click();
  await expect(passage(page)).toHaveClass(/\bupper\b/);
  await glows();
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

test.describe('touch in German', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 }, locale: 'de-DE' });
  test('long German names fit and doors open with a tap on the painting', async ({ page }, testInfo) => {
    await page.goto('/');
    await start(page, 'Neu starten');
    await expect(page.locator('.lift-locked')).toHaveText('Aufzug außer Betrieb');
    await expectTidy(page, 'button');
    await page.screenshot({ path: testInfo.outputPath('german-touch.png') });
    const box = await passage(page).boundingBox();
    await page.touchscreen.tap(box.x + box.width * .79, box.y + box.height * .45);
    await expect(page.locator('.glimmer-scene')).toBeVisible();
  });

  test('all names fit in the upper corridor; hatch and lift answer a tap at every size', async ({ page }, testInfo) => {
    await openCheckpoint(page, 'workshop');
    for (const [width, height] of [[1024, 768], [1180, 820], [1366, 768]]) {
      await resize(page, width, height);
      await expectTidy(page, 'button');
      await expect(page.locator('.door-sign')).toHaveText(['Arboretum', 'Aussichtsdeck', 'Werkstatt und Fabrikator']);
      await page.screenshot({ path: testInfo.outputPath(`upper-german-${width}.png`) });
      const tap = async ([x, y]) => {
        const box = await passage(page).boundingBox();
        await page.touchscreen.tap(box.x + box.width * x / 100, box.y + box.height * y / 100);
      };
      await tap(hatch);
      await expect(room(page, 'Werkstatt und Fabrikator')).toBeVisible();
      await leave(page);
      await tap(down);
      await expect(passage(page)).toHaveCSS('background-image', /lower.*webp/);
      await page.locator('.lift').tap();
    }
  });
});
