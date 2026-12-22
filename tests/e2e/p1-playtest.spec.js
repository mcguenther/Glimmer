import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { MISSION } from './helpers.js';
import { reachLowerCorridor } from './arrivalRoute.js';
import { finishSearchRewards, searchReward } from './playthroughRoute.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const readRoom = (id) => JSON.parse(readFileSync(new URL(`../../public/missions/${MISSION}/rooms/${id}/room.json`, import.meta.url)));
const core = readRoom('core');
const garden = readRoom('arboretum');
const deck = readRoom('observation-deck');
const workshop = readRoom('workshop');
const cabinet = readRoom('cabinet');
const consoleBox = core.interactions.find((spot) => spot.id === 'song-console').bbox;
const light = (page) => page.locator('.glimmer-light');
const patch = (page, id) => page.locator(`.glimmer-patch[src$="/${id}/patch.webp"]`);
const forkButton = (page) => page.locator('.case-item').filter({ hasText: /tuning fork|Stimmgabel/i });
const toolCase = (page) => page.locator('.tool-case');
async function carryOutside(page) {
  const box = await page.locator('.case-dialog').boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x - 12, y);
  await expect(page.locator('.case-dialog')).toBeVisible();
  await page.mouse.move(box.x - 48, y);
  await expect(page.locator('.case-dialog')).not.toBeVisible();
  await expect(page.locator('.held-cursor')).toBeVisible();
  const icon = await page.locator('.held-cursor').boundingBox();
  expect(Math.abs(icon.x - (box.x - 48))).toBeLessThan(16);
}

async function selectFork(page) {
  await toolCase(page).click();
  await forkButton(page).click();
  await carryOutside(page);
}

async function assembleLens(page, reverse = false) {
  const monocle = page.locator('.case-item').filter({ hasText: /Monocle/i });
  const prism = page.locator('.case-item').filter({ hasText: /prism/i });
  await (reverse ? monocle : prism).click();
  await (reverse ? prism : monocle).click();
  await expect(page.locator('.case-success')).toContainText('brass ring');
  await expect(page.locator('.case-item')).toHaveCount(1);
  const lens = page.locator('.case-item').filter({ hasText: /Resonance lens/i });
  await expect(lens.locator('img')).toBeVisible();
  await lens.click();
  await carryOutside(page);
}

async function startSearch(page) {
  await expect(page.locator('.leave-area')).toHaveCount(0);
  await page.locator('.scene-search').click();
  await expect(page.locator('.finds')).toBeVisible();
  await expect(page.locator('.scene-door')).toHaveCount(0);
  await expectRoomInsideViewport(page);
}

async function clickScene(page, x, y, touch = false) {
  const box = await page.locator('.glimmer-scene').boundingBox();
  const point = [box.x + box.width * x, box.y + box.height * y];
  if (touch) await page.touchscreen.tap(...point);
  else await page.mouse.click(...point);
}

async function clickSpot(page, [x0, y0, x1, y1], touch = false) {
  await clickScene(page, (x0 + x1 + 1) / 2 / core.scene.width, (y0 + y1 + 1) / 2 / core.scene.height, touch);
}

/** Use the actual mask rather than assuming an item's painted pixels fill its box. */
async function clickItem(page, id, touch = false, finishReward = true) {
  const room = [cabinet, core, garden, deck, workshop].find(r => r.items.some(item => item.id === id));
  const { bbox } = room.items.find((item) => item.id === id);
  const [x, y] = await page.evaluate(async ({ path, bbox }) => {
    const image = new Image();
    image.src = path;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const [x0, y0, x1, y1] = bbox.map((value) => Math.floor(value / 2));
    const { data } = context.getImageData(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    const pixel = data.findIndex((value, index) => index % 4 === 0 && value === 255) / 4;
    if (pixel < 0) throw new Error(`No painted pixel in ${path}`);
    const px = x0 + pixel % (x1 - x0 + 1);
    const py = y0 + Math.floor(pixel / (x1 - x0 + 1));
    return [(px + 0.5) / canvas.width, (py + 0.5) / canvas.height];
  }, { path: `/missions/${MISSION}/rooms/${room.id}/items/${id}/mask.png`, bbox });
  await clickScene(page, x, y, touch);
  if (finishReward) await finishSearchRewards(page, touch);
}

async function start(page, label) {
  if (await page.locator('.switches').isVisible()) await page.locator('.switches button').first().click();
  await page.getByRole('button', { name: label, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: label, exact: true }).click();
  await reachLowerCorridor(page, label === 'Neu starten' ? 'de' : 'en');
  await expect(page.locator('.door')).toHaveCount(2);
  await expect(toolCase(page)).toHaveCSS('width', '96px');
  await expect(toolCase(page)).toHaveCSS('height', '104px');
  await expect(page.locator('.briefing')).toHaveCSS('height', '124px');
  await expect(page.locator('.passage')).toBeVisible();
  await expect(page.locator('.passage')).toHaveCSS('background-image', /corridor.*svg/);
  for (const sign of await page.locator('.door span').all()) {
    expect(await sign.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  }
}

async function enter(page, label) {
  await page.getByRole('button', { name: label, exact: true }).click();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect(page.locator('.door')).toHaveCount(0);
  await expectRoomInsideViewport(page);
}

async function leave(page) {
  await page.locator('.leave-area, .scene-door').click();
  if (await page.locator('.scene-door').count()) await page.locator('.scene-door').click();
  await expect(page.locator('.door')).toHaveCount(2);
}

async function expectCenteredGuide(page) {
  await expect(page.locator('.instrument-panel .mascot')).toBeVisible();
  await expect.poll(() => page.locator('.guide [role=status]').evaluate(el => {
    const rect = el.getBoundingClientRect();
    return Math.abs(rect.left + rect.width / 2 - innerWidth / 2);
  })).toBeLessThan(1);
}

async function expectRoomInsideViewport(page) {
  await expect.poll(() => page.evaluate(() => {
    const controlsAndScene = document.querySelectorAll('.glimmer-bar button, .glimmer-scene');
    const exit = document.querySelector('.leave-area')?.getBoundingClientRect();
    const bar = document.querySelector('.glimmer-bar').getBoundingClientRect();
    if (bar.height !== 124) return false;
    if (exit && (exit.height < bar.height * .8 || innerWidth - exit.right > 18)) return false;
    if (bar.top < document.querySelector('.glimmer-scene').getBoundingClientRect().bottom - 1) return false;
    return [...controlsAndScene].every((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return left >= -1 && right <= innerWidth + 1 && top >= -1 && bottom <= innerHeight + 1;
    });
  })).toBe(true);
}

test('Core first: inspect, leave early, keep both removal patches, use once and reset', async ({ page }) => {
  await page.goto('/');
  const sentinels = {
    [`glimmer:save:${MISSION}`]: 'save sentinel',
    'glimmer:settings': '{"muted":true}',
    'glimmer:lang': 'de',
  };
  await page.evaluate((data) => Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value)), sentinels);
  await page.reload();
  await page.getByRole('combobox', { name: 'Language' }).selectOption('en');
  await expect(page.getByText('Revision', { exact: false })).toBeVisible();
  await expect(page.locator('input[type=radio]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.glimmer-scene')).toHaveCount(0);
  await start(page, 'Start fresh');

  await expect(page.getByText(/sound console in the Core/)).toBeVisible();
  await expect(page.locator('.leave-area')).toHaveCount(0);
  await toolCase(page).click();
  await expect(page.locator('.case-empty')).toBeVisible();
  await page.keyboard.press('Escape');
  await enter(page, 'The Core');
  await expect(page.locator('.glimmer-shutter')).toBeVisible();
  await clickItem(page, 'prototype-wing');
  await expect(patch(page, 'prototype-wing')).not.toHaveClass(/\bon\b/);
  await startSearch(page);
  await clickItem(page, 'prototype-wing');
  await leave(page);
  await enter(page, 'The Core');
  await expect(patch(page, 'prototype-wing')).toHaveClass(/\bon\b/);
  await startSearch(page);
  await clickItem(page, 'origami-star');
  await expect(page.locator('.glimmer-shutter')).toBeVisible();
  await clickItem(page, 'folded-map');
  await expect(page.locator('.glimmer-uncovered')).toBeVisible();
  await expect(page.locator('.glimmer-subs')).toContainText('Inspect the uncovered console');
  await expect(page.locator('.leave-area')).toHaveCount(0);
  await expect(page.locator('.scene-door')).toBeVisible();
  await expect(page.locator('.glimmer-light, .glimmer-reveal')).toHaveCount(0);
  await clickSpot(page, consoleBox);
  await expect(page.locator('.objective')).toHaveText('Look for the tuning fork in the Cabinet.');
  await expectCenteredGuide(page);
  await expect(page.locator('.glimmer-subs')).toContainText('needs a clean reference tone');
  await expect(page.locator('.tuning-assist')).toHaveCount(0);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(light(page)).toHaveCount(0);
  await leave(page);
  await enter(page, 'Cabinet of Curiosities');

  await expect(page.locator('.glimmer-patch')).toHaveCount(3);
  await clickItem(page, 'music-box-key');
  await expect(page.locator('.echo-light, .memory-replay')).toHaveCount(0);
  await expect(page.locator('.finds')).not.toContainText('Winding key');
  await clickItem(page, 'quill');
  await expect(patch(page, 'quill')).toHaveClass(/\bon\b/);
  await clickItem(page, 'tuning-fork');
  await expect(patch(page, 'tuning-fork')).toHaveClass(/\bon\b/);
  await expect(page.locator('.case-count')).toHaveText('0');
  await clickItem(page, 'monocle');
  await expect(page.locator('.case-count')).toHaveText('2');
  await toolCase(page).click();
  const monocle = page.locator('.case-item').filter({ hasText: /Monocle/ });
  await expect(page.getByRole('button', { name: /Take · Silver/ })).toBeVisible();
  await forkButton(page).click({ button: 'right' });
  await expect(page.locator('.case-pip')).toContainText('tiny engraving');
  await expect(page.locator('.case-item')).toHaveCount(2);
  await monocle.click();
  await expect(page.locator('.case-dialog .held-cursor')).toBeVisible();
  await forkButton(page).click();
  await expect(page.locator('.case-success')).toContainText('Through the monocle');
  await expect(page.locator('.held-cursor')).toHaveCount(0);
  await expect(page.locator('.case-item')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await leave(page);
  await page.locator('.vestibule-return').click();
  await selectFork(page);
  await page.locator('.pip-companion').click();
  const pip = page.locator('.scene-dialogue[data-line="stillgrund.opening.pip-show-item"]');
  await expect(pip).toBeVisible();
  await pip.locator('.speech-bubble').click();
  await expect(page.locator('.case-count')).toHaveText('2');
  await page.locator('.inner-hatch').click();
  await expect(page.locator('.scene-dialogue')).toHaveCount(0);
  await enter(page, 'The Core');
  await selectFork(page);
  await clickScene(page, .25, .3);
  await expect(page.locator('.held-cursor, .glimmer-target')).toHaveCount(0);
  await expect(page.locator('.case-count')).toHaveText('2');
  await toolCase(page).click();
  await monocle.click();
  await carryOutside(page);
  await clickSpot(page, consoleBox);
  await expect(light(page)).toHaveCount(0);
  await expect(page.locator('.glimmer-subs')).toContainText('doesn’t respond');
  await expect(page.locator('.held-cursor')).toHaveCount(0);
  await selectFork(page);
  await expect(page.locator('.glimmer-target')).toHaveCount(1);
  await clickSpot(page, consoleBox);
  await expect(light(page)).toHaveCount(1);
  await expect(page.locator('.case-count')).toHaveText('1');
  await expect(page.locator('.guide')).toContainText('glowing console');
  await expect(page.getByText(/Now we can tune the song/)).toBeVisible();
  await clickSpot(page, consoleBox);
  await expect(light(page)).toHaveCount(1);

  await expect(page.locator('.tuning-console')).toBeVisible();
  await expect(page.locator('.tuning-console .glimmer-subs')).toBeVisible();
  await page.locator('.tuning-console .pip-help').click();
  const advice = page.locator('.pip-advice[open]');
  await expect(advice).toContainText('Compare the shapes');
  await advice.locator('.more').click();
  await advice.locator('.more').click();
  await expect(advice).toContainText('80%');
  await page.keyboard.press('Escape');
  await page.locator('.tuning-assist').click();
  await expect(page.locator('.console-status')).toHaveText('Tuned by Pip');
  await expect(page.locator('.glimmer-subs')).toHaveCount(0);
  await expect(page.locator('.tuning-console')).toHaveCount(0);
  await expect(page.locator('.glimmer-subs')).toContainText('It still wobbles');
  await expect(page.locator('.guide')).toContainText('Follow the echo to the Cabinet');
  await page.screenshot({ path: '/tmp/glimmer-p1-en.png' });
  await leave(page);
  await enter(page, 'Cabinet of Curiosities');
  await expect(patch(page, 'quill')).toHaveClass(/\bon\b/);
  await expect(patch(page, 'tuning-fork')).toHaveClass(/\bon\b/);
  await clickItem(page, 'tuning-fork');
  await expect(page.locator('.case-count')).toHaveText('1');
  await leave(page);
  await enter(page, 'The Core');
  await expect(light(page)).toHaveCount(1);
  await leave(page);
  await start(page, 'Start fresh');
  await enter(page, 'The Core');
  await expect(page.locator('.glimmer-shutter')).toBeVisible();
  await expect(light(page)).toHaveCount(0);
  await leave(page);

  await page.locator('.switches button').first().click();
  await page.getByRole('button', { name: 'Exit', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Glimmer playtest' })).toBeVisible();
  await expect(page.locator('input[type=radio]')).toHaveCount(0);
  expect(await page.evaluate((keys) => Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])), Object.keys(sentinels))).toEqual(sentinels);
  expect(await page.evaluate(async () => ({
    controlled: !!navigator.serviceWorker.controller,
    registrations: (await navigator.serviceWorker.getRegistrations()).length,
  }))).toEqual({ controlled: false, registrations: 0 });
});

test.describe('landscape touch in German', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 }, locale: 'de-DE' });
  test('Cabinet first: find the fork with Pip, finish while muted without storage', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('Storage disabled'); } });
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
    });
    await page.goto('/');
    await expect(page.getByText(/Ein Raumschiff hat um Hilfe gerufen/)).toBeVisible();
    await start(page, 'Neu starten');
    await expect(page.getByText('Finde die Klangkonsole im Kern.')).toBeVisible();
    await enter(page, 'Kuriositätenkabinett');
    await expectRoomInsideViewport(page);
    await page.setViewportSize({ width: 960, height: 720 });
    await expectRoomInsideViewport(page);
    await page.setViewportSize({ width: 1024, height: 768 });
    await expectRoomInsideViewport(page);
    await page.getByRole('button', { name: /Einstellungen/ }).click();
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Schließen/ }).click();
    await page.locator('.glimmer-bar .pip').tap();
    await expect(page.getByText(/Pip sucht:.*Stimmgabel/)).toBeVisible();
    await clickItem(page, 'tuning-fork', true);
    await expect(page.locator('.case-count')).toHaveText('0');
    await clickItem(page, 'monocle', true);
    await clickItem(page, 'quill', true);
    await expect(page.locator('.case-count')).toHaveText('2');
    await toolCase(page).tap();
    await page.getByRole('button', { name: /Untersuchen · Silberne/ }).tap();
    await expect(page.locator('.case-pip')).toContainText('Gravur');
    await page.keyboard.press('Escape');
    await leave(page);
    await enter(page, 'Der Kern');
    await expectCenteredGuide(page);
    await toolCase(page).tap();
    await page.getByRole('button', { name: /Nehmen · Silberne/ }).tap();
    await expect(page.locator('.held-cursor')).toHaveCount(0);
    await page.getByRole('button', { name: 'Zur Szene' }).tap();
    await expect(page.locator('.glimmer-target')).toHaveCount(0);
    await expect(page.locator('.case-count')).toHaveText('2');
    await expect(toolCase(page)).toHaveClass(/has-selection/);
    await startSearch(page);
    await expect(toolCase(page)).not.toHaveClass(/has-selection/);
    await expect(light(page)).toHaveCount(0);
    for (const id of ['folded-map', 'prototype-wing', 'origami-star']) await clickItem(page, id, true);
    await expect(page.locator('.glimmer-uncovered')).toBeVisible();
    await expect(page.locator('.glimmer-subs')).toContainText('Untersuche die freigelegte Konsole');
    await clickSpot(page, consoleBox, true);
    await expect(page.locator('.glimmer-subs')).toContainText('Schau im Koffer nach');
    await expect(page.locator('dialog[open], .installed-part')).toHaveCount(0);
    await toolCase(page).tap();
    await page.getByRole('button', { name: /Nehmen · Silberne/ }).tap();
    await expect(page.locator('.held-cursor')).toHaveCount(0);
    await page.getByRole('button', { name: 'Zur Szene' }).tap();
    await clickSpot(page, consoleBox, true);
    await expect(light(page)).toHaveCount(1);
    await expect(page.locator('.installed-part img')).toBeVisible();
    await page.locator('.scene-inspect').tap();
    await page.locator('.tuning-assist').tap();
    await expect(page.locator('.tuning-console')).toHaveCount(0);
    await expect(page.locator('.glimmer-subs')).toContainText('Es wackelt');
    await expect(page.locator('.guide')).toContainText('Folge dem Echo ins Kuriositätenkabinett.');
    await leave(page);
    await expect(page.locator('.door.resonating')).toHaveCount(1);
    await enter(page, 'Kuriositätenkabinett');
    await expect(page.locator('.finds button')).toHaveCount(1);
    await expect(page.locator('.guide')).toContainText('0/1');
    await page.locator('.pip').tap();
    await expect(page.locator('.guide')).toContainText('Aufziehschlüssel');
    await clickItem(page, 'music-box-key', true);
    await expect(page.locator('.glimmer-subs')).toContainText('Vor zweihundert Jahren');
    await expect(page.locator('.echo-light')).toHaveCount(0);
    await expectCenteredGuide(page);
    await page.screenshot({ path: '/tmp/glimmer-p1-de.png' });
    await page.reload();
    await expect(page.getByText(/Speichern nicht möglich/)).toBeVisible();
    await expect(light(page)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Glimmer-Spieltest' })).toBeVisible();
  });
});

test('kept finds wait in order and fly into the actual case only after separate confirmations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await start(page, 'Start fresh');
  await enter(page, 'Cabinet of Curiosities');
  const reward = searchReward(page);
  await clickItem(page, 'monocle', false, false);
  await expect(page.locator('.glimmer-flyer')).toBeVisible();
  await expect(reward).toHaveCount(0);
  await expect(page.locator('.case-count')).toHaveText('0');
  await clickItem(page, 'tuning-fork');
  await clickItem(page, 'quill', false, false);

  const continueButton = reward.locator('.handover-continue');
  await expect(reward).toHaveAttribute('data-phase', 'approaching');
  const overlay = await reward.boundingBox();
  await page.mouse.move(overlay.x + overlay.width * .2, overlay.y + overlay.height * .45);
  await page.mouse.down();
  await expect(reward).toHaveAttribute('data-phase', 'waiting');
  await page.mouse.up();
  await expect(reward).toHaveAttribute('data-phase', 'waiting');
  await expect(reward.locator('.handover-caption span')).toHaveText('For the tool case');
  await expect(page.locator('.case-count')).toHaveText('0');
  expect(await page.evaluate(() => {
    const key = Object.keys(localStorage).find(key => key.startsWith('glimmer:preview:'));
    return JSON.parse(localStorage.getItem(key)).save.inventory.map(({ id }) => id);
  })).toEqual(['tuning-fork', 'monocle']);

  await page.locator('.switches button').first().click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(reward).toHaveAttribute('data-phase', 'waiting');
  await expect(page.locator('.bar-slot[inert] .tool-case')).toBeVisible();
  for (const [index, id] of ['tuning-fork', 'monocle'].entries()) {
    await expect(reward).toHaveAttribute('data-item', id);
    await expect(reward).toHaveAttribute('data-phase', 'waiting');
    await expect(page.locator('.case-count')).toHaveText(String(index));
    await expect(reward.locator('.handover-caption strong')).toHaveText(index ? 'Monocle' : 'Silver tuning fork');
    if (index) await continueButton.click();
    else await continueButton.press('Space');
    await expect(reward).toHaveAttribute('data-phase', 'landing');
    const distance = await reward.locator('.handover-item').evaluate(element => {
      const flight = element.getAnimations().at(-1);
      flight.pause();
      flight.currentTime = flight.effect.getTiming().duration - .01;
      const item = element.getBoundingClientRect();
      const caseOpening = document.querySelector('.case-cavity').getBoundingClientRect();
      flight.play();
      return Math.hypot(
        item.x + item.width / 2 - caseOpening.x - caseOpening.width / 2,
        item.y + item.height / 2 - caseOpening.y - caseOpening.height / 2,
      );
    });
    expect(distance).toBeLessThan(1);
  }
  await expect(reward).toHaveCount(0);
  await expect(page.locator('.glimmer-subs')).toContainText('There’s the tuning fork');
  await leave(page);
  await toolCase(page).click();
  await page.locator('.case-item').filter({ hasText: 'Monocle' }).press('Enter');
  await expect(toolCase(page)).toHaveClass(/has-selection/);
  await page.getByRole('button', { name: /Put back · Monocle/ }).click();
  await expect(toolCase(page)).not.toHaveClass(/has-selection/);
  await expect(page.locator('.case-count')).toHaveText('2');
});

test('reloading a pending search reward preserves all grants with reduced motion', async ({ page }) => {
  await page.goto('/');
  await start(page, 'Start fresh');
  await enter(page, 'Cabinet of Curiosities');
  await clickItem(page, 'monocle');
  await clickItem(page, 'tuning-fork');
  await clickItem(page, 'quill', false, false);
  await expect(searchReward(page)).toHaveAttribute('data-phase', 'waiting');
  await expect(page.locator('.case-count')).toHaveText('0');
  await searchReward(page).locator('.handover-continue').focus();
  await page.keyboard.down('Enter');
  await expect(searchReward(page)).toHaveAttribute('data-item', 'monocle');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(searchReward(page)).toHaveAttribute('data-phase', 'waiting');
  await expect(page.locator('.case-count')).toHaveText('1');
  await page.reload();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(searchReward(page)).toHaveCount(0);
  await expect(page.locator('.case-count')).toHaveText('2');
});

test('case artwork and caption stay centered together on tall and wide screens', async ({ page }) => {
  await page.goto('/');
  await start(page, 'Start fresh');
  await enter(page, 'Cabinet of Curiosities');
  for (const [width, height] of [[1024, 768], [1326, 1018], [1280, 720], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await expectRoomInsideViewport(page);
    await expect(toolCase(page)).toHaveCSS('width', '96px');
    await expect(toolCase(page)).toHaveCSS('height', '104px');
    const gaps = await toolCase(page).evaluate((button) => {
      const bounds = button.getBoundingClientRect();
      const top = button.querySelector('.case-handle').getBoundingClientRect().top - bounds.top;
      const bottom = bounds.bottom - button.querySelector('.case-caption').getBoundingClientRect().bottom;
      return { top, bottom, height: bounds.height };
    });
    expect(Math.abs(gaps.top - gaps.bottom)).toBeLessThan(10);
    expect(gaps.top).toBeLessThan(gaps.height * .25);
  }
});

test('Cabinet bar stays compact on repeated visits and after resizing', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 850 });
  await page.goto('/');
  await start(page, 'Start fresh');
  for (const height of [850, 720, 850]) {
    await page.setViewportSize({ width: 960, height });
    await enter(page, 'Cabinet of Curiosities');
    const bar = page.locator('.glimmer-bar');
    expect((await bar.boundingBox()).height).toBeLessThanOrEqual(124);
    for (const control of await bar.locator('.guide, .finds, .leave-area, .tool-case').all()) {
      expect(await control.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    }
    await leave(page);
  }
});

test('tuning resumes after travel and reload, including success before Continue', async ({ page }) => {
  await page.goto('/');
  await page.locator('summary').click();
  await page.locator('[data-checkpoint=partial]').click();
  await page.locator('dialog[open] .btn-primary').click();
  const open = () => page.locator('.scene-inspect').click();
  const sliders = page.locator('.tuning-console input');
  await open();
  await expect(sliders.first()).toHaveValue('800');
  await page.locator('.tuning-reset').click();
  await expect(sliders.first()).toHaveValue('200');
  await sliders.first().press('ArrowRight');
  await page.keyboard.press('Escape');
  await leave(page);
  await enter(page, 'The Core');
  await open();
  await expect(sliders.first()).toHaveValue('201');
  await page.reload();
  await page.getByRole('button', { name: 'Resume' }).click();
  await open();
  await expect(sliders.first()).toHaveValue('201');
  await expect(page.locator('.case-count')).toHaveText('1');
  await expect(page.locator('.installed-part img')).toBeVisible();
  for (const [index, value] of ['800', '700', '550'].entries()) await sliders.nth(index).fill(value);
  await expect(page.locator('.console-status')).toHaveText('Tuned');
  await page.reload();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.locator('.glimmer-subs')).toContainText('It still wobbles');
  await page.reload();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect(page.locator('.glimmer-subs')).toHaveCount(0);
  await open();
  await expect(sliders.first()).toBeDisabled();
  await expect(page.locator('.console-status')).toHaveText('Tuned');
  await expect(page.locator('.tuning-assist')).toHaveCount(0);
});

test('incompatible preview data stays intact until a fresh start is confirmed', async ({ page }) => {
  await page.goto('/');
  await start(page, 'Start fresh');
  const key = await page.evaluate(() => {
    const key = Object.keys(localStorage).find(key => key.startsWith('glimmer:preview:'));
    localStorage.setItem(key, '{"version":0}');
    localStorage.setItem('another-run', 'untouched');
    return key;
  });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('incompatible');
  await expect(page.getByRole('button', { name: 'Resume' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe('{"version":0}');
  await start(page, 'Start fresh');
  expect(await page.evaluate(() => localStorage.getItem('another-run'))).toBe('untouched');
});

test('echo survives travel, then the memory can be replayed without granting another item', async ({ page }) => {
  await page.goto('/');
  await page.locator('summary').click();
  await page.locator('[data-checkpoint=echo]').click();
  await page.locator('dialog[open] .btn-primary').click();
  await expect(page.locator('.echo-light')).toBeVisible();
  await leave(page);
  await expect(page.locator('.door.resonating')).toContainText('Cabinet');
  await enter(page, 'Cabinet of Curiosities');
  await expect(page.locator('.glimmer-patch.on')).toHaveCount(3);
  await expect(page.locator('.finds button')).toHaveCount(1);
  await clickItem(page, 'music-box-key');
  await expect(page.locator('.glimmer-subs')).toContainText('Two hundred years ago');
  await page.reload();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.locator('.glimmer-patch.on')).toHaveCount(4);
  await expect(page.locator('.echo-light')).toHaveCount(0);
  await expect(page.locator('.glimmer-subs')).toContainText('lift in the corridor');
  await page.locator('.memory-replay').click();
  await expect(page.locator('.glimmer-subs')).toContainText('Two hundred years ago');
  await expect(page.locator('.case-count')).toHaveText('1');
  await leave(page);
  await expect(page.locator('.door.resonating')).toHaveCount(0);
});

test('entry dialogue leaves a short task and only repeats on a fresh run', async ({ page }) => {
  await page.goto('/');
  await start(page, 'Start fresh');
  const speech = page.locator('.glimmer-subs');
  const objective = page.locator('.objective');
  const request = page.waitForRequest(/cabinet-enter\.pip-order\.mp3/);
  await enter(page, 'Cabinet of Curiosities');
  await request;
  await expect(speech).toContainText('Everything has moved overnight');
  await expect(objective).toHaveText('Find the three objects.');
  await clickItem(page, 'quill');
  await expect(speech).toHaveCount(0);
  await leave(page);
  await enter(page, 'Cabinet of Curiosities');
  await expect(speech).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(objective).toHaveText('Find the three objects.');
  await expect(speech).toHaveCount(0);
  await leave(page);
  await enter(page, 'The Core');
  await expect(speech).toContainText('My heart');
  await expect(objective).toHaveText('Inspect the cover.');
  await startSearch(page);
  await expect(speech).toContainText('Three loose things');
  await expect(objective).toHaveText('Clear the three objects off the cover.');
  await leave(page);
  await start(page, 'Start fresh');
  await enter(page, 'Cabinet of Curiosities');
  await expect(speech).toContainText('Everything has moved overnight');
});

for (const [step, count] of [['short', 3], ['upper', 10]]) {
  test(`upper deck with ${count} finds, persistent light and a prism for the workshop`, async ({ page }) => {
    await page.goto('/');
    await page.locator('summary').click();
    await page.locator(`[data-checkpoint=${step}]`).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Start fresh' }).click();
    await page.locator('.lift').click();
    await expect(page.locator('.door')).toContainText(['Cabinet', 'Core']);
    await page.locator('.lift').click();
    await enter(page, 'Observation Deck');
    await expect(page.locator('.finds')).toHaveCount(0);
    await clickItem(page, 'focusing-prism');
    await expect(page.locator('.dark-area')).toBeVisible();
    await leave(page);
    await page.setViewportSize({ width: 960, height: 720 });
    await enter(page, 'Arboretum');
    await expect(page.locator('.glimmer-subs')).toContainText('lantern bloom');
    await expect(page.locator('.finds button')).toHaveCount(count);
    const targets = garden.items.filter(item => item.id !== 'seed-crystal').slice(0, count);
    for (const { id } of targets) await clickItem(page, id);
    await expect(page.locator('.case-count')).toHaveText('2');
    await expect(page.locator('.glimmer-subs')).toContainText('Look how it glows');
    await expect(page.locator('.glimmer-subs')).not.toContainText('Observation Deck');
    await expect(page.locator('.objective')).not.toContainText('Observation Deck');
    await leave(page);
    await enter(page, 'Observation Deck');
    await toolCase(page).click();
    await page.locator('.case-item').filter({ hasText: /Monocle/i }).click();
    await carryOutside(page);
    await page.locator('.dark-area').click();
    await expect(page.locator('.glimmer-subs')).toContainText('exquisite detail');
    await page.locator('.pip-help').click();
    const advice = page.locator('.pip-advice[open]');
    await expect(advice).toContainText('Where would a little light help');
    await advice.locator('.more').click();
    await expect(advice).not.toContainText('lantern bloom');
    await advice.getByRole('button', { name: 'Show solution' }).click();
    await expect(advice).toContainText('Take the lantern bloom');
    await page.keyboard.press('Escape');
    await toolCase(page).click();
    await page.locator('.case-item').filter({ hasText: /Lantern bloom/i }).click();
    await expect(page.locator('.glimmer-target')).toHaveCount(0);
    await carryOutside(page);
    await page.locator('.dark-area').click();
    await expect(page.locator('.glimmer-light')).toBeVisible();
    await expect(page.locator('.glimmer-subs')).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Resume' }).click();
    await expect(page.locator('.lamp img')).toBeVisible();
    await expect(page.locator('.case-count')).toHaveText('1');
    await clickItem(page, 'focusing-prism');
    await expect(page.locator('.glimmer-subs')).toContainText('colours');
    await expect(page.locator('.objective')).toContainText('workshop');
    await expect(page.locator('.prototype-end')).toHaveCount(0);
    await expect(page.locator('.case-count')).toHaveText('2');
    await toolCase(page).click();
    await expect(page.locator('.case-item').filter({ hasText: /prism/i })).toBeVisible();
  });
}

for (const assist of [false, true]) {
  test('workshop circuit and ending ' + (assist ? 'with Pip' : 'by hand'), async ({ page }) => {
    await page.goto('/');
    await page.locator('summary').click();
    await page.locator('[data-checkpoint=workshop]').click();
    await page.locator('dialog[open] .btn-primary').click();
    await enter(page, 'Workshop and Fabricator');
    await expect(page.locator('.lens-socket')).toHaveCount(0);
    for (const id of ['tiny-top-hat', 'oil-can', 'spanner']) await clickItem(page, id);
    await expect(page.locator('.glimmer-subs')).toContainText('empty mount');
    await page.locator('.lens-socket').click();
    await expect(page.locator('.glimmer-subs')).toContainText('Three sides');
    await toolCase(page).click();
    await page.locator('.case-item').filter({ hasText: /prism/i }).click();
    await carryOutside(page);
    await page.locator('.lens-socket').click();
    await expect(page.locator('.glimmer-subs')).toContainText('slips right through');
    await expect(page.locator('.case-count')).toHaveText('2');
    await toolCase(page).click();
    await assembleLens(page, assist);
    await page.locator('.lens-socket').click();
    await expect(page.locator('.case-count')).toHaveText('0');
    await expect(page.locator('.glimmer-subs')).toContainText('lens fits');
    await page.locator('.lens-socket').click();
    const tiles = page.locator('.circuit-board button');
    await expect(tiles).toHaveCount(15);
    await tiles.nth(2).click();
    await page.locator('.close-board').click();
    await leave(page);
    await page.reload();
    await page.getByRole('button', { name: 'Resume' }).click();
    await enter(page, 'Workshop and Fabricator');
    await page.locator('.lens-socket').click();
    await expect(tiles.nth(2).locator('.glimmer-pipe')).toHaveClass(/on/);
    if (assist) await page.locator('.wire-assist').click();
    else for (const index of [4, 8, 9]) await tiles.nth(index).click();
    await expect(page.locator('.circuit-panel')).toContainText('Signal sent');
    await expect(page.locator('.circuit-panel')).toHaveCount(0);
    await expect(page.locator('.prototype-end')).toContainText('Mission complete');
    await expect(page.locator('.glimmer-subs')).toContainText('on its way');
    await page.reload();
    await page.getByRole('button', { name: 'Resume' }).click();
    await expect(page.locator('.lens-socket.powered')).toBeVisible();
    await expect(page.locator('.objective')).toContainText('Mission complete');
    await page.locator('.memory-replay').click();
    await expect(page.locator('.glimmer-subs')).toContainText('on its way');
  });
}

test('the preview resumes a partial workshop in another tab without changing the linear save', async ({ page, context }) => {
  await page.goto('/');
  const key = 'glimmer:save:' + MISSION;
  await page.evaluate(key => localStorage.setItem(key, 'untouched'), key);
  await page.locator('summary').click();
  await page.locator('[data-checkpoint=workshop]').click();
  await page.locator('dialog[open] .btn-primary').click();
  await enter(page, 'Workshop and Fabricator');
  await clickItem(page, 'oil-can');
  const next = await context.newPage();
  await page.close();
  await next.goto('/');
  await next.getByRole('button', { name: 'Resume' }).click();
  await expect(next.locator('.guide')).toContainText('1/3');
  await expect(next.locator('.case-count')).toHaveText('2');
  expect(await next.evaluate(key => localStorage.getItem(key), key)).toBe('untouched');
});

test('fixed controls and preview skips follow the whole mission without bypassing combinations', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/');
  await start(page, 'Start fresh');
  const controls = page.locator('.switches button, .instrument-panel .pip-help, .tool-case, .location-control');
  const positions = () => controls.evaluateAll(nodes => nodes.map(el => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return [x, y, width, height];
  }));
  const baseline = await positions();
  expect(baseline).toHaveLength(5);
  const samePanel = async () => {
    await expect.poll(positions).toEqual(baseline);
    await expect(page.locator('.instrument-panel')).toHaveCSS('height', '124px');
  };
  const button = page.locator('.debug-skip');
  const skip = async () => {
    await expect(button).toBeVisible();
    const box = await button.boundingBox();
    expect(box.x + box.width).toBeGreaterThan(1000);
    expect(box.y).toBeLessThan(20);
    await button.click();
    await expect(button).toHaveCount(0);
  };
  const location = page.locator('.location-control');
  await expect(location).toBeDisabled();
  await expect(button).toHaveCount(0);
  await page.locator('.switches button').first().click();
  await page.getByRole('checkbox').check();
  await page.keyboard.press('Escape');
  await enter(page, 'Cabinet of Curiosities');
  await samePanel();
  await page.locator('.switches button').first().click();
  await expect(page.getByRole('checkbox')).toBeChecked();
  await page.keyboard.press('Escape');
  await clickItem(page, 'quill');
  await skip();
  await expect(page.locator('.case-count')).toHaveText('2');
  await leave(page);
  await enter(page, 'The Core');
  await expect(location).toBeDisabled();
  await samePanel();
  await startSearch(page);
  await samePanel();
  await skip();
  await expect(page.locator('.glimmer-subs')).toContainText('uncovered console');
  await expect(button).toHaveCount(0);
  await selectFork(page);
  await clickSpot(page, consoleBox);
  await clickSpot(page, consoleBox);
  await skip();
  await expect(page.locator('.tuning-console')).toHaveCount(0);
  await leave(page);
  await enter(page, 'Cabinet of Curiosities');
  await skip();
  await expect(page.locator('.glimmer-subs')).toContainText('Two hundred years');
  await leave(page);
  await page.locator('.lift').click();
  await samePanel();
  await expect(location).toBeDisabled();
  await expect(location).toContainText('You are here');
  await expect(location).toContainText('Upper deck');
  await expect(page.locator('.guide strong')).toHaveText('Current objective');
  await enter(page, 'Arboretum');
  await skip();
  await leave(page);
  await enter(page, 'Observation Deck');
  await expect(button).toHaveCount(0);
  await toolCase(page).click();
  await page.locator('.case-item').filter({ hasText: /Lantern bloom/i }).click();
  await carryOutside(page);
  await page.locator('.dark-area').click();
  await skip();
  await leave(page);
  await enter(page, 'Workshop and Fabricator');
  await samePanel();
  await skip();
  await expectCenteredGuide(page);
  await expect(page.locator('.adventure-line')).toBeVisible();
  for (const width of [960, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => page.locator('.adventure-line').evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.width < 800 && Math.abs(rect.left + rect.width / 2 - innerWidth / 2) < 1;
    })).toBe(true);
  }
  await toolCase(page).click();
  await assembleLens(page);
  await page.locator('.lens-socket').click();
  await page.locator('.lens-socket').click();
  await page.locator('.circuit-panel .debug-skip').click();
  await expect(page.locator('.prototype-end')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.locator('.objective')).toContainText('Mission complete');
  await expect(button).toHaveCount(0);
});

test('the real workshop image gates dialogue and input even when the blur is ready', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  let release;
  const waiting = new Promise(resolve => { release = resolve; });
  await page.route('**/rooms/workshop/scene.webp', async route => {
    await waiting;
    await route.continue();
  });
  await page.goto('/');
  await page.locator('summary').click();
  await page.locator('[data-checkpoint=workshop]').click();
  await page.locator('dialog[open] .btn-primary').click();
  await page.locator('.hatch').click();
  await expect(page.locator('.room-opening')).toContainText('opening the hatch');
  await expect(page.locator('.glimmer-scene')).not.toBeVisible();
  await expect(page.locator('.glimmer-subs, .debug-skip')).toHaveCount(0);
  release();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect(page.locator('.glimmer-subs')).toContainText('transmitter');
  await expect(page.locator('.room-opening')).toHaveCount(0);
});

test('failed backgrounds fall back in resolution and allow a fresh attempt without losing the arrival', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.route('**/rooms/core/scene.webp', route => route.abort());
  await page.route('**/rooms/cabinet/scene*.webp', route => route.abort());
  await page.goto('/');
  await start(page, 'Start fresh');
  await expect(page.locator('.location-control .lucide-rocket')).toBeVisible();
  await enter(page, 'The Core');
  await expect(page.locator('.glimmer-subs')).toContainText('My heart');
  await expect(page.locator('.location-control')).toContainText('You are here');
  await expect(page.locator('.guide strong')).toHaveText('Current objective');
  await leave(page);
  await page.locator('.door').first().click();
  await expect(page.locator('.room-opening[role=alert]')).toBeVisible();
  await expect(page.locator('.glimmer-subs')).toHaveCount(0);
  await page.unroute('**/rooms/cabinet/scene*.webp');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.glimmer-subs')).toContainText('Everything has moved');
  await expect(page.locator('.debug-skip')).toBeVisible();
});

test('leaving during a slow mask request keeps the first dialogue for the next visit', async ({ page }) => {
  let release;
  const waiting = new Promise(resolve => { release = resolve; });
  const mask = '**/cabinet/items/quill/mask.png';
  await page.route(mask, async route => {
    await waiting;
    await route.continue();
  }, { times: 1 });
  await page.goto('/');
  await start(page, 'Start fresh');
  await page.locator('.door').first().click();
  await expect(page.locator('.room-opening')).toBeVisible();
  await expect(page.locator('.glimmer-subs')).toHaveCount(0);
  await page.locator('.leave-area').click();
  await expect(page.locator('.briefing')).toBeVisible();
  release();
  await enter(page, 'Cabinet of Curiosities');
  await expect(page.locator('.glimmer-subs')).toContainText('Everything has moved');
  await expect(page.locator('.guide strong')).toHaveText('Current objective · 0/3');
});
