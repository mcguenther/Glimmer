import { expect, test } from '@playwright/test';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { places } from '../../tools/playtest-p1/figures/stage.js';
import { finishArrivalLines, findArrivalTools, selectScannerCell } from './arrivalRoute.js';
import {
  advanceUntil, bubble, card, checkFigure, expectLayout, expectSpeaker, goto, overlay, replies, speakingFigure, talk, tick, untilReplies,
} from './dialogueHelpers.js';
import { enter, leave, start } from './p1Helpers.js';

/** Figures, guests and camera of the preview's conversations. */
test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

// 16:9, 16:10 and 4:3.
const sizes = [[1280, 720], [1280, 800], [1024, 768]];
const { fixture } = loadFixture();

/** Register has no example of its own: its scenes belong to the story. */
async function openCabinet(page, label, name) {
  await page.goto('/');
  await page.getByRole('combobox').selectOption(label === 'Neu starten' ? 'de' : 'en');
  await start(page, label);
  await enter(page, name, 'cabinet.first-visit');
}

/** How much larger than its frame a picture is shown. */
const zoomOf = locator => locator.evaluate((el) => {
  const { transform } = getComputedStyle(el);
  return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
});
const until = (page, speaker) => advanceUntil(page, () => expect(card(page)).toHaveAttribute('data-speaker', speaker, { timeout: 100 }));
async function expectFigure(page) {
  await expect(async () => checkFigure(page, await overlay(page).boundingBox(), await bubble(page).boundingBox())).toPass({ timeout: 5000 });
}

for (const [[width, height], lang] of sizes.flatMap(size => ['de', 'en'].map(lang => [size, lang]))) {
  test(`the Core comes close for the ship, turns violet for the small voice and widens for Pip (${width}x${height}, ${lang})`, async ({ page }, testInfo) => {
    await page.clock.install();
    const scene = page.locator('.glimmer-scene');
    const tint = page.locator('.voice-tint');
    await page.setViewportSize({ width, height });
    await goto(page, `/?encounter=core&lang=${lang}`);
    await tick(page);
    const before = await scene.boundingBox();
    await expect(page.locator('[data-figure=crystal]')).toHaveCount(0);
    await talk(page).click();

    await expectSpeaker(page, 'ship');
    await expect(speakingFigure(page)).toHaveAttribute('data-figure', 'crystal');
    expect(await zoomOf(scene)).toBeCloseTo(places.crystal.zoom, 2);
    await expect(tint).toHaveCSS('opacity', '0');
    await expectFigure(page);
    await page.screenshot({ path: testInfo.outputPath(`ship-${width}x${height}.png`) });

    await until(page, 'small-voice');
    await expectSpeaker(page, 'small-voice');
    expect(await zoomOf(scene)).toBeCloseTo(places.crystal.zoom, 2);
    await expect(tint).toHaveCSS('opacity', '0.82');
    await page.screenshot({ path: testInfo.outputPath(`small-voice-${width}x${height}.png`) });

    await until(page, 'pip');
    await untilReplies(page);
    await expectSpeaker(page, 'pip');
    await expect(speakingFigure(page)).toHaveAttribute('data-figure', 'pip');
    const wide = await zoomOf(scene);
    expect(wide).toBeGreaterThan(1);
    expect(wide).toBeLessThan(places.crystal.zoom - .1);
    await expect(tint).toHaveCSS('opacity', '0');
    await expectLayout(page);
    await page.screenshot({ path: testInfo.outputPath(`pip-${width}x${height}.png`) });

    await replies(page).last().click();
    await expect(overlay(page)).toHaveCount(0);
    expect(await zoomOf(scene)).toBe(1);
    expect(await scene.boundingBox()).toEqual(before);
    await expect(page.locator('[data-figure]')).toHaveCount(0);
  });
}

test('Schwelle looks out of her door, and her eyes stay on it when it opens', async ({ page }, testInfo) => {
  await page.clock.install();
  const passage = page.locator('.passage');
  const eyes = page.locator('[data-figure=schwelle] .door-eyes');
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await goto(page, '/?encounter=door&lang=de');
    await expect(page.locator('[data-figure=ship]')).toBeVisible();
    await tick(page);
    await talk(page).click();
    await untilReplies(page);
    await expectSpeaker(page, 'schwelle');
    expect(await zoomOf(passage)).toBeCloseTo(places.schwelle.zoom, 2);
    // Four replies and the farewell: the highest the card gets.
    await expect(replies(page)).toHaveCount(5);
    await expectLayout(page);
    await page.screenshot({ path: testInfo.outputPath(`door-${width}x${height}.png`) });
  }
  const closed = await eyes.boundingBox();
  await page.keyboard.press('1');
  for (let step = 0; step < 8 && !await page.locator('.speaking-door.is-open').count(); step++) {
    await untilReplies(page);
    await page.keyboard.press('1');
  }
  await expect(page.locator('.speaking-door')).toHaveClass(/is-open/);
  const open = await eyes.boundingBox();
  expect(open.width).toBeLessThan(closed.width * .6);
  expect(open.x).toBeLessThan(closed.x + closed.width / 2);
  await page.screenshot({ path: testInfo.outputPath('door-open.png') });
});

test('guests take turns at the left of the card on the observation deck, without moving the camera', async ({ page }) => {
  await page.clock.install();
  await goto(page, '/?encounter=deck-ship&lang=de');
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.location-control')).toBeEnabled();
    await tick(page);
    await talk(page).click();
    await untilReplies(page);
    await expectSpeaker(page, 'ship');
    await expect(speakingFigure(page)).toHaveAttribute('data-figure', 'horn');
    expect(await zoomOf(page.locator('.glimmer-scene'))).toBe(1);
    await expectLayout(page);
    // The horn grows out of the lower edge of the picture.
    const [horn, view] = [await speakingFigure(page).boundingBox(), await overlay(page).boundingBox()];
    expect(Math.abs(horn.y + horn.height - view.y - view.height)).toBeLessThan(1);
    await replies(page).last().click();
    await expect(overlay(page)).toHaveCount(0);
  }
});

/** Lets the room say a line, as it does when the player enters or tries something. */
const remark = (page, id) => page.evaluate((lineId) => {
  document.querySelector('.instrument-panel').__vueParentComponent.parent.proxy.view.say(lineId);
}, id);
const lineOf = speaker => Object.values(fixture.dialogue.lines).find(line => line.speaker === speaker).id;

for (const [encounter, expected] of Object.entries({
  'deck-pip': { pip: 'pip', ship: 'horn', 'small-voice': 'horn' },
  core: { ship: 'crystal', 'small-voice': 'crystal', pip: 'pip' },
  cabinet: { register: 'register', pip: 'pip', ship: 'horn' },
  'ranke-handover': { ranke: 'ranke', pip: 'pip' },
})) {
  test(`remarks in a room show who speaks, too, while the camera stays still (${encounter})`, async ({ page }, testInfo) => {
    const line = page.locator('.room-line .speech-card');
    const pointer = () => line.locator('.speech-bubble').evaluate((el) => {
      const { display, left } = getComputedStyle(el, '::before');
      return display === 'none' ? null : parseFloat(left);
    });
    const speaking = page.locator('.speaking[data-figure], .remark .guest:not(.guest-leave-active)');
    if (encounter === 'cabinet') await openCabinet(page, 'Neu starten', 'Kuriositätenkabinett');
    else await page.goto(`/?encounter=${encounter}&lang=de`);
    await expect(page.locator('.glimmer-scene')).toBeVisible();
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      for (const [speaker, figure] of Object.entries(expected)) {
        await remark(page, lineOf(speaker));
        await expect(line).toHaveAttribute('data-speaker', speaker);
        await expect(speaking).toHaveAttribute('data-figure', figure);
        // The ship's heart rests while someone else has the word.
        if (encounter === 'core') await expect(page.locator('[data-figure=crystal]')).toHaveCSS('opacity', figure === 'crystal' ? '1' : '0');
        await expect(async () => {
          const view = await page.locator('.remark').boundingBox();
          await checkFigure(page, view, await line.boundingBox(), speaking);
        }).toPass({ timeout: 5000 });
        // The card points left to a guest and up to a figure of the room.
        const guest = ['pip', 'horn'].includes(figure);
        expect(await pointer() < 0, `${encounter}: ${speaker}`).toBe(guest);
        await expect(page.locator('.voice-tint')).toHaveCSS('opacity', speaker === 'small-voice' ? '0.82' : '0');
        expect(await zoomOf(page.locator('.glimmer-scene'))).toBe(1);
        if (width === 1280 && height === 720) await page.screenshot({ path: testInfo.outputPath(`${encounter}-${speaker}.png`) });
      }
    }
    // The figure leaves with its words, and never catches a click.
    expect(await page.locator('.remark').evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none');
    await page.evaluate(() => document.querySelector('.instrument-panel').__vueParentComponent.parent.proxy.view.closeBubble());
    await expect(line).toHaveCount(0);
    await expect(speaking).toHaveCount(0);
  });
}

test('the ship greets from its horn in the corridor while Pip joins beside the card', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Start fresh' }).click();
  await expectSpeaker(page, 'pip');
  await finishArrivalLines(page, 'intro');
  await findArrivalTools(page);
  await finishArrivalLines(page, 'found');
  await selectScannerCell(page);
  await page.locator('.pip-companion').click();
  await finishArrivalLines(page, 'registered');
  await page.locator('.inner-hatch').click();

  const passage = page.locator('.passage');
  await expectSpeaker(page, 'ship');
  await expect(speakingFigure(page)).toHaveAttribute('data-figure', 'ship');
  expect(await zoomOf(passage)).toBeCloseTo(places.ship.zoom, 2);
  await expectFigure(page);
  // Labels of controls would grow with the picture.
  await expect(page.locator('.lift.out-of-service span')).toHaveCSS('opacity', '0');
  await page.screenshot({ path: testInfo.outputPath('ship.png') });
  await bubble(page).click();
  await expect(page.locator(`[data-line="${fixture.arrival.sequences.welcome[1]}"]`)).toBeVisible();
  expect(await zoomOf(passage)).toBeCloseTo(places.ship.zoom, 2);
  await bubble(page).click();
  await expectSpeaker(page, 'pip');
  expect(await zoomOf(passage)).toBeGreaterThan(1);
  expect(await zoomOf(passage)).toBeLessThan(places.ship.zoom - .5);
  await bubble(page).click();
  await expect(overlay(page)).toHaveCount(0);
  expect(await zoomOf(passage)).toBe(1);
  await expect(page.locator('.lift.out-of-service span')).toHaveCSS('opacity', '1');

  await page.locator('.pip-companion').click();
  await expectSpeaker(page, 'pip');
  expect(await zoomOf(passage)).toBe(1);
});

test('Register and Ranke live in their rooms and let every click through', async ({ page }, testInfo) => {
  for (const id of ['register', 'ranke']) {
    if (id === 'register') await openCabinet(page, 'Start fresh', 'Cabinet of Curiosities');
    else await page.goto('/?encounter=ranke-handover&lang=en');
    const figure = page.locator(`[data-figure=${id}]`);
    await expect(figure).toBeVisible();
    await expect(page.locator('.glimmer-scene')).toBeVisible();
    const { x, y, width, height } = await figure.boundingBox();
    const hit = await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x, y)?.closest('[data-figure]')), [x + width / 2, y + height / 2]);
    expect(hit).toBe(false);
    await page.screenshot({ path: testInfo.outputPath(`${id}.png`) });
  }
});

test('story scenes keep the camera with the figure of the room, and the lift has none', async ({ page }) => {
  const scene = page.locator('.glimmer-scene');
  await page.goto('/');
  await start(page, 'Start fresh');
  await page.getByRole('button', { name: 'Cabinet of Curiosities', exact: true }).click();
  // The ship speaks first and joins beside the card, so the camera widens; then Register alone is close.
  await expectSpeaker(page, 'ship');
  await expect(speakingFigure(page)).toHaveAttribute('data-figure', 'horn');
  const wide = await zoomOf(scene);
  expect(wide).toBeLessThan(places.register.zoom - .1);
  await bubble(page).click();
  await expectSpeaker(page, 'register');
  expect(await zoomOf(scene)).toBeCloseTo(places.register.zoom, 2);
  while (await bubble(page).count()) await bubble(page).click();
  expect(await zoomOf(scene)).toBe(1);
  await leave(page);
  await page.locator('.lift').click();
  await expectSpeaker(page, 'ship');
  await expect(speakingFigure(page)).toHaveAttribute('data-figure', 'horn');
});

const moving = page => page.evaluate(() => document.getAnimations()
  .filter(({ effect }) => effect.target?.closest?.('[data-figure], .guest, .voice-tint')).length);

test('figures stand still when the system asks for less motion', async ({ page }) => {
  await page.goto('/?encounter=core&lang=en');
  await talk(page).click();
  await expectSpeaker(page, 'ship');
  expect(await moving(page)).toBe(0);
  await expect(page.locator('.glimmer-scene')).toHaveCSS('transition-duration', '0s');
});

test.describe('touch with motion', () => {
  test.use({ hasTouch: true, viewport: { width: 1180, height: 820 }, reducedMotion: 'no-preference' });
  test('the figure moves and the camera glides there and back', async ({ page }) => {
    await page.goto('/?encounter=ranke-handover&lang=de');
    await talk(page).tap();
    await expectSpeaker(page, 'ranke');
    expect(await moving(page)).toBeGreaterThan(0);
    const scene = page.locator('.glimmer-scene');
    await expect.poll(() => zoomOf(scene)).toBeCloseTo(places.ranke.zoom, 2);
    await expectFigure(page);
    await expect(replies(page)).toHaveCount(2, { timeout: 15000 });
    await replies(page).last().tap();
    await expect(overlay(page)).toHaveCount(0);
    await expect.poll(() => zoomOf(scene)).toBe(1);
  });
});
