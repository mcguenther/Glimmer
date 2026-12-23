import { expect, test } from '@playwright/test';
import { doors } from '../../tools/playtest-p1/corridor/places.js';
import { finishStory } from './arrivalRoute.js';
import { leave, start, takeItem } from './p1Helpers.js';
import { colour } from './pixels.js';

/** The two painted corridors: click areas, states and labels match the picture at every window size. */
test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const sizes = [[1024, 768], [1280, 800], [1366, 768], [2560, 1080]];
const passage = page => page.locator('.passage');
const lift = page => page.locator('.lift-state');
const room = (page, name) => page.locator('.glimmer-scene').getByRole('img', { name, exact: true });

/** Ways out of the upper corridor and painted things that lead nowhere, in percent of the picture. */
const garden = [57.4, 57.4], observatory = [72.7, 51], hatch = [87, 40], down = [40.4, 61.6];
const scenery = [[15, 25], [32, 58], [66, 62], [80, 60], [93, 83], [65, 90]];

/** Starts at a checkpoint and stands in the corridor; `upper` and `workshop` begin on the upper deck, `down` takes the lift. */
async function openCheckpoint(page, step, down = false) {
  await page.goto('/');
  await page.locator('summary').click();
  await page.locator(`[data-checkpoint=${step}]`).click();
  await page.locator('dialog[open] .btn-primary').click();
  if (step === 'echo') await finishStory(page, 'cabinet.echo-visit');
  if (!['upper', 'workshop'].includes(step)) await leave(page);
  if (down) await page.locator('.lift').click();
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
    await resize(page, width, height);
    await expectTidy(page, 'button');
    expect(await controlAt(page, 24, 60)).toBe('Cabinet of Curiosities');
    expect(await controlAt(page, 79, 45)).toBe('The Core');
    expect(await controlAt(page, 57, 34)).toBe('Talk to the ship');
    expect(await controlAt(page, 46.2, 38)).toBe('Inspect the lift');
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
  await openCheckpoint(page, 'upper', true);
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

test('garden, observatory, workshop and lift match the upper painting', async ({ page }, testInfo) => {
  await openCheckpoint(page, 'upper');
  for (const [width, height] of sizes) {
    await resize(page, width, height);
    await expectTidy(page, 'button');
    expect(await controlAt(page, ...garden)).toBe('Arboretum');
    expect(await controlAt(page, ...observatory)).toBe('Observation Deck');
    expect(await controlAt(page, ...down)).toBe('Main deck');
    expect(await controlAt(page, ...hatch)).toBe('Workshop and Fabricator');
    // Glass, ladder, walls, the lantern and the garland in front are not doors.
    for (const [x, y] of scenery) expect(await controlAt(page, x, y)).toBeNull();
    await page.screenshot({ path: testInfo.outputPath(`upper-${width}x${height}.png`) });
  }
  await page.locator('.door-sign').first().click();
  await expect(room(page, 'Arboretum')).toBeVisible();
});

test('every way out of the upper corridor leads where its sign says', async ({ page }, testInfo) => {
  await openCheckpoint(page, 'workshop');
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
  // The test entry has been to the garden and the deck already.
  for (const [point, name, beat] of [[observatory, 'Observation Deck'], [garden, 'Arboretum', 'arboretum.return-after-loan'], [hatch, 'Workshop and Fabricator', 'workshop.first-visit']]) {
    await page.mouse.click(...await at(point));
    await expect(room(page, name)).toBeVisible();
    if (beat) await finishStory(page, beat);
    await leave(page);
  }
});

test('free space beside the pictures glows in their colours instead of a plain band', async ({ page }) => {
  await openCheckpoint(page, 'upper', true);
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
  const parts = () => closeup.locator('[data-part]').evaluateAll(els => els.map(el => el.dataset.part));
  /** Every painted state is loaded and shown without distortion. */
  const undistorted = () => closeup.locator('img').evaluateAll(els => els.every((el) => {
    const { width, height } = el.getBoundingClientRect();
    return el.complete && el.naturalWidth > 0 && Math.abs(width / height / (el.naturalWidth / el.naturalHeight) - 1) < .01;
  }));
  const spot = (x, y) => closeup.evaluate((root, [x, y]) => {
    const { left, top, width, height } = root.getBoundingClientRect();
    return document.elementFromPoint(left + width * x / 1672, top + height * y / 941)?.closest('button')?.dataset.spot ?? null;
  }, [x, y]);
  await openCheckpoint(page, 'memory');
  await page.locator('.lift').click();
  await finishStory(page, 'lift.first-inspection');
  await expect(closeup.locator('.lift-status')).toHaveText('Maintenance');
  await expect(closeup.locator('.key-glint')).toHaveCount(1);
  expect(await parts()).toEqual([]);
  await check('lift');
  // Lamp, keyhole and lever belong to the panel, the key to the grille; the closed gate, pipe and mug do nothing.
  for (const [x, y] of [[1104, 254], [1103, 362], [1240, 170]]) expect(await spot(x, y)).toBe('lift-panel');
  expect(await spot(1225, 665)).toBe('lift-grille');
  for (const [x, y] of [[550, 500], [900, 300], [1600, 500]]) expect(await spot(x, y)).toBeNull();

  await takeItem(page, 'lodestone');
  await closeup.locator('[data-spot=lift-grille]').click();
  await finishStory(page, 'lift.retrieve-key');
  expect(await parts()).toEqual(['key-gone']);
  await expect(closeup.locator('.key-glint')).toHaveCount(0);
  await takeItem(page, 'lift-service-key');
  await closeup.locator('[data-spot=lift-panel]').click();
  await finishStory(page, 'lift.unlock-lift-sound-ready');
  expect(await parts()).toEqual(['key-gone', 'key-in-panel', 'gate-open']);
  await expect(closeup.locator('.lamp')).toHaveClass(/\bready\b/);
  await check('lift-open');
  expect(await undistorted()).toBe(true);
  expect(await spot(550, 300)).toBe('lift-gate');
  expect(await spot(1225, 665)).toBeNull();
  await openCheckpoint(page, 'upper', true);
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
