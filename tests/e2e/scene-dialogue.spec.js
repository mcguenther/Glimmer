import { reachLowerCorridor } from './arrivalRoute.js';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { readingTimeMs } from '../../src/engine/subtitles.js';
import { dialogueUi } from '../../tools/playtest-p1/dialogues.js';
import dialogues from '../../tools/playtest-p1/dialogues.json' with { type: 'json' };
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const { unnoticed, host, open } = dialogues.door.nodes;
const overlay = (page) => page.locator('.scene-dialogue');
const replies = (page) => page.locator('.scene-dialogue .choices button');
const speech = (page) => page.locator('.scene-dialogue .glimmer-subs');
const bubble = (page) => page.locator('.scene-dialogue .speech-bubble');
const doorway = (page) => page.locator('.speaking-door');
const talk = (page) => page.locator('.talk, .talk-target');
const barControls = (page) => page.locator('.switches button, .instrument-panel .pip-help, .tool-case, .location-control');
/** Everything in the bar that must wait while a conversation is open. */
const heldControls = (page) => page.locator('.instrument-panel .pip-help, .tool-case, .location-control');
const rects = (locator) => locator.evaluateAll(nodes => nodes.map(el => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return [x, y, width, height].map(Math.round);
}));
const previewStorage = (page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith('glimmer:preview:'))));

/**
 * Lines advance on their own reading or speaking time. Tests that walk long paths run the page
 * clock forward instead of waiting; nothing but time and the player's reply moves a conversation.
 */
async function untilReplies(page) {
  await advanceUntil(page, () => expect(replies(page).first()).toBeVisible({ timeout: 100 }));
  // Past the short guard that keeps a skipping click from landing on a reply that just appeared.
  await page.clock.runFor(400);
}
async function advanceUntil(page, check, stepMs = 200) {
  await expect(async () => {
    await page.clock.runFor(stepMs);
    await check();
  }).toPass({ timeout: 30000, intervals: [0] });
}

/** Open an example and stop its clock once the scene is ready; from then on only the test moves time. */
async function goto(page, url) {
  await page.goto(url);
  await freeze(page);
}
async function reload(page) {
  await page.reload();
  await freeze(page);
}
/**
 * Vue ignores a DOM event that is not newer than its listener, so with a stopped clock time moves on a
 * little before clicking something that has just appeared.
 */
const tick = (page) => page.clock.runFor(20);
async function freeze(page) {
  await expect(talk(page).or(overlay(page)).first()).toBeVisible();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 50));
}

/** The open replies of a node, in order, then the farewell as the last entry. */
async function expectReplies(page, labels, lang, farewell) {
  await expect(replies(page)).toHaveText([...labels, farewell].map((label, index) => new RegExp(`^${index + 1}\\s*${escape(label)}$`)));
  await expect(replies(page).last()).toHaveClass(/farewell/);
}
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const labels = (node, lang, used = []) => node.choices.filter((_, index) => !used.includes(index)).map(choice => choice.label[lang]);

/** Bubble on top, replies low over the scene with space above the bar; nothing overlaps. */
async function expectLayout(page) {
  // A resize settles over a frame or two; check the layout once it has.
  await expect(async () => checkLayout(page)).toPass({ timeout: 5000 });
}

async function checkLayout(page) {
  const scene = await page.locator('.scene-dialogue').boundingBox();
  const top = await bubble(page).boundingBox();
  const panel = await page.locator('.reply-panel').boundingBox();
  const bar = await page.locator('.instrument-panel').boundingBox();
  expect(top.y + top.height).toBeLessThan(panel.y);
  expect(top.y).toBeGreaterThanOrEqual(scene.y);
  expect(top.y).toBeLessThan(scene.y + scene.height * .2);
  expect(panel.y + panel.height).toBeLessThanOrEqual(bar.y - 8);
  expect(panel.y + panel.height).toBeGreaterThan(scene.y + scene.height * .85);
  expect(Math.abs(panel.x + panel.width / 2 - (scene.x + scene.width / 2))).toBeLessThan(2);
  for (const reply of await replies(page).all()) {
    await expect(reply).toBeInViewport({ ratio: 1, timeout: 500 });
    expect((await reply.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
}

/** While a conversation is open the tool case, navigation and Pip's hint are greyed and inert. */
async function expectHeld(page, held) {
  for (const control of await heldControls(page).all()) {
    await expect(control).toHaveJSProperty('isConnected', true);
    expect(await control.evaluate(el => Boolean(el.closest('[inert]')))).toBe(held);
    // Effective opacity: the greying may sit on a wrapper of the control.
    const opacity = await control.evaluate((el) => {
      let value = 1;
      for (let node = el; node instanceof Element; node = node.parentElement) value *= Number(getComputedStyle(node).opacity);
      return value;
    });
    if (held) expect(opacity).toBeLessThan(.5);
    else expect(opacity).toBeGreaterThan(.6);
  }
  for (const control of await page.locator('.switches button').all()) {
    expect(await control.evaluate(el => Boolean(el.closest('[inert]')))).toBe(false);
  }
}

test('replies appear by themselves after each line, are used up, and the farewell always comes last', async ({ page }) => {
  await page.clock.install();
  await goto(page, '/?encounter=door&lang=en');
  await page.evaluate(() => localStorage.clear());
  await reload(page);
  // The example starts in the corridor; Schwelle is addressed at her door.
  await expect(overlay(page)).toHaveCount(0);
  await talk(page).click();
  await expect(speech(page)).toHaveText(unnoticed.line.en);
  await expect(bubble(page)).toHaveClass(/local/);
  await expect(bubble(page)).toContainText('Threshold');
  await expect(page.locator('.speech-pointer polygon')).toHaveCount(1);
  await expect(replies(page)).toHaveCount(0);
  await untilReplies(page);
  await expectReplies(page, labels(unnoticed, 'en'), 'en', dialogues.door.farewell.en);
  await expect(page.getByRole('button', { name: /continue|close/i })).toHaveCount(0);

  // A joke is answered, then the remaining replies follow without another click or a repeated question.
  await page.keyboard.press('2');
  await expect(replies(page)).toHaveCount(0);
  await expect(speech(page)).toHaveText(unnoticed.choices[1].response.en);
  await expect(page.locator('.spoken-choice')).toContainText(unnoticed.choices[1].label.en);
  await untilReplies(page);
  await expect(speech(page)).toHaveText(unnoticed.choices[1].response.en);
  await expectReplies(page, labels(unnoticed, 'en', [1]), 'en', dialogues.door.farewell.en);

  // A helpful reply leads to the next question, which is spoken before its replies appear.
  await replies(page).first().click();
  await expect(speech(page)).toHaveText(unnoticed.choices[0].response.en);
  await expect(doorway(page)).not.toHaveClass(/is-open/);
  await advanceUntil(page, () => expect(speech(page)).toHaveText(host.line.en, { timeout: 100 }));
  await untilReplies(page);
  await expectReplies(page, labels(host, 'en'), 'en', dialogues.door.farewell.en);
  await page.keyboard.press('3');
  await untilReplies(page);
  await expectReplies(page, labels(host, 'en', [2]), 'en', dialogues.door.farewell.en);

  // Her voluntary opening ends the branch; only the farewell remains.
  await page.keyboard.press('1');
  await expect(doorway(page)).toHaveClass(/is-open/);
  await untilReplies(page);
  await expect(speech(page)).toHaveText(open.line.en);
  await expectReplies(page, [], 'en', dialogues.door.farewell.en);
  await page.keyboard.press('1');
  await expect(overlay(page)).toHaveCount(0);
  await expect(page.locator('.open-passage')).toHaveCSS('clip-path', 'inset(0px)');

  // Addressed again, she greets briefly and stays where the conversation ended; the doorway leads on.
  await tick(page);
  await talk(page).click();
  await expect(speech(page)).toHaveText(dialogues.door.again.en);
  await untilReplies(page);
  await expect(speech(page)).toHaveText(dialogues.door.again.en);
  await expectReplies(page, [], 'en', dialogues.door.farewell.en);
  await replies(page).last().click();
  await page.clock.resume();
  await page.getByRole('button', { name: 'The Core', exact: true }).click();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect(overlay(page)).toHaveCount(0);
});

test('held digits, key repeats and double clicks on replies take one action each', async ({ page }) => {
  await page.clock.install();
  await goto(page, '/?encounter=door&lang=en');
  await page.keyboard.press('2');
  await expect(overlay(page)).toHaveCount(0);
  await talk(page).click();
  // Digits do nothing until the replies are on offer.
  await page.keyboard.press('1');
  await expect(speech(page)).toHaveText(unnoticed.line.en);
  await untilReplies(page);
  await page.keyboard.press('9');
  await page.keyboard.press('Shift+2');
  await expect(replies(page)).toHaveCount(5);

  // A held key repeats while the answer plays and after the next replies appear: it chose once.
  await page.keyboard.down('2');
  await page.keyboard.down('2');
  await expect(speech(page)).toHaveText(unnoticed.choices[1].response.en);
  await untilReplies(page);
  await page.keyboard.down('2');
  await page.keyboard.up('2');
  await expectReplies(page, labels(unnoticed, 'en', [1]), 'en', dialogues.door.farewell.en);

  // A double click chooses one reply; its second click neither skips the answer nor clicks through.
  await replies(page).first().dblclick();
  await expect(speech(page)).toHaveText(unnoticed.choices[0].response.en);
  await expect(page.locator('.spoken-choice')).toContainText(unnoticed.choices[0].label.en);
  await untilReplies(page);
  await expect(speech(page)).toHaveText(host.line.en);
  await expectReplies(page, labels(host, 'en'), 'en', dialogues.door.farewell.en);
  // Enter on a focused reply also takes one action, even when held.
  await replies(page).nth(2).focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(speech(page)).toHaveText(host.choices[2].response.en);
  await untilReplies(page);
  await expectReplies(page, labels(host, 'en', [2]), 'en', dialogues.door.farewell.en);
});

test.describe('landscape touch', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('the German menu launches touch encounters that keep their own progress apart from every save', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.locator('#playtest-language').selectOption('de');
    const storage = {
      'glimmer:save:small-misunderstanding': 'save sentinel',
      'glimmer:settings': 'settings sentinel',
      'glimmer:lang': 'en',
      'glimmer:preview:door-test-sentinel': 'preview sentinel',
    };
    await page.evaluate((entries) => {
      for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, storage);
    const voices = [];
    page.on('request', (request) => { if (request.url().includes('/audio/voice/')) voices.push(request.url()); });

    await page.getByRole('link', { name: dialogues.door.title.de }).tap();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await freeze(page);
    await page.getByRole('button', { name: dialogueUi.de.talkTo('Schwelle') }).tap();
    await expect(speech(page)).toHaveText(unnoticed.line.de);
    // A tap on the line ends it: the replies come at once, and the tap chooses none of them.
    await expect(replies(page)).toHaveCount(0);
    await tick(page);
    await bubble(page).tap();
    await expect(replies(page)).toHaveCount(5);
    await expect(page.locator('.spoken-choice')).toHaveCount(0);
    await page.clock.runFor(400);
    await expectReplies(page, labels(unnoticed, 'de'), 'de', 'Ich komme später wieder vorbei.');
    for (const size of [{ width: 1280, height: 720 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
      await page.setViewportSize(size);
      await expect(page.locator('.passage')).toBeInViewport({ ratio: 1 });
      await expectLayout(page);
    }
    // Taps on the tool case and the corridor's other door do nothing while she talks.
    await expectHeld(page, true);
    await page.locator('.tool-case').tap({ force: true });
    await page.locator('.door').first().tap({ force: true });
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.locator('.passage')).toBeVisible();

    await replies(page).nth(3).tap();
    await untilReplies(page);
    await expect(speech(page)).toHaveText(host.line.de);
    await replies(page).nth(1).tap();
    await expect(doorway(page)).toHaveClass(/is-open/);
    await untilReplies(page);
    await expect(speech(page)).toHaveText(open.line.de);
    await replies(page).last().tap();
    await expect(overlay(page)).toHaveCount(0);
    await expectHeld(page, false);

    // A reload continues the example from its own preview key, and she greets briefly.
    await reload(page);
    await expect(doorway(page)).toHaveClass(/is-open/);
    await expect(overlay(page)).toHaveCount(0);
    await talk(page).tap();
    await expect(speech(page)).toHaveText(dialogues.door.again.de);
    await untilReplies(page);
    await expectReplies(page, [], 'de', 'Ich komme später wieder vorbei.');
    await replies(page).last().tap();
    await expect(overlay(page)).toHaveCount(0);
    const saved = await previewStorage(page);
    const own = Object.keys(saved).filter(key => key.endsWith(':encounter:door'));
    expect(own).toHaveLength(1);
    expect(JSON.parse(saved[own[0]]).conversations.door).toEqual({ node: 'open', used: ['unnoticed:3', 'host:1'] });
    expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => !key.includes(':encounter:')))))
      .toEqual(storage);
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
    // Every line in this example is new and unvoiced.
    expect(voices).toEqual([]);

    await page.getByRole('link', { name: dialogueUi.de.back }).tap();
    await expect(page.getByRole('button', { name: 'Neu starten' }).or(page.getByRole('button', { name: 'Start fresh' }))).toBeVisible();
  });
});

for (const lang of ['en', 'de']) {
  test(`Ship, Pip and the small voice share one presentation in two rooms (${lang})`, async ({ page }) => {
    await page.clock.install();
    const deck = dialogues['deck-ship'];
    await goto(page, `/?encounter=deck-ship&lang=${lang}`);
    await page.getByRole('button', { name: dialogueUi[lang].talkTo(lang === 'de' ? 'Das Schiff' : 'The Ship') }).click();
    await untilReplies(page);
    await expect(speech(page)).toHaveText(deck.nodes.chairs.line[lang]);
    await expectReplies(page, labels(deck.nodes.chairs, lang), lang, deck.farewell[lang]);
    // Ship: named warm intercom card with its signal mark and no pointer.
    await expect(bubble(page)).toHaveClass(/intercom/);
    await expect(bubble(page).locator('.glimmer-speaker')).toHaveText(lang === 'de' ? 'Das Schiff' : 'The Ship');
    expect(await bubble(page).locator('.glimmer-speaker').evaluate(el => getComputedStyle(el, '::before').maskImage)).toContain('svg');
    await expect(page.locator('.speech-pointer polygon')).toHaveCount(0);
    await expectLayout(page);
    await page.keyboard.press('1');
    // The small voice follows by itself: muted card, own name, italic words, no pointer.
    await advanceUntil(page, () => expect(bubble(page)).toHaveClass(/muted/, { timeout: 100 }));
    await expect(bubble(page)).toContainText(lang === 'de' ? 'Eine leise Stimme' : 'A Small Voice');
    await expect(speech(page)).toHaveCSS('font-style', 'italic');
    await expect(page.locator('.speech-pointer polygon')).toHaveCount(0);
    await untilReplies(page);
    await expect(speech(page)).toHaveText(deck.nodes.done.line[lang]);
    await expectReplies(page, [], lang, deck.farewell[lang]);
    await page.keyboard.press('1');
    await expect(overlay(page)).toHaveCount(0);

    const pip = dialogues['deck-pip'];
    await goto(page, `/?encounter=deck-pip&lang=${lang}`);
    await page.getByRole('button', { name: dialogueUi[lang].talkTo('Pip') }).click();
    await untilReplies(page);
    await expectReplies(page, labels(pip.nodes.telescope, lang), lang, pip.farewell[lang]);
    await expect(bubble(page)).toHaveClass(/companion/);
    await expect(page.locator('.companion-symbol img')).toHaveAttribute('src', /helper\.svg$/);
    await expect(page.locator('.speech-pointer polygon.companion')).toHaveCount(1);
    await expectLayout(page);

    const core = dialogues.core;
    await goto(page, `/?encounter=core&lang=${lang}`);
    await tick(page);
    await page.locator('.talk-place').click();
    const crystal = page.locator('.speech-pointer polygon');
    await expect(bubble(page)).toHaveClass(/intercom/);
    await expect(speech(page)).toHaveText(lang === 'de' ? 'Es wärmt sich noch auf. Wie alles hier drin.' : 'It is warming up. Like everything in here.');
    await expect(crystal).toHaveClass(/intercom/);
    // The Ship, the small voice and Pip follow one another without input.
    await advanceUntil(page, () => expect(crystal).toHaveClass(/muted/, { timeout: 100 }));
    await expect(bubble(page)).toHaveClass(/muted/);
    await untilReplies(page);
    await expect(bubble(page)).toHaveClass(/companion/);
    await expectReplies(page, labels(core.nodes.hum, lang), lang, core.farewell[lang]);
    await page.keyboard.press('1');
    await expect(bubble(page)).toHaveClass(/intercom/);
    await expect(speech(page)).toHaveText(core.nodes.hum.choices[0].response[lang]);
    // The pointer reaches the crystal: its tip lies inside the anchor box.
    const [tipX, tipY] = (await crystal.getAttribute('points')).split(' ')[2].split(',').map(Number);
    const scene = await overlay(page).boundingBox();
    const sceneBox = await page.locator('.glimmer-scene').boundingBox();
    const x = (tipX + scene.x - sceneBox.x) / sceneBox.width * 2752, y = (tipY + scene.y - sceneBox.y) / sceneBox.height * 1536;
    expect(x > 1230 && x < 1530 && y > 140 && y < 1100).toBe(true);
  });
}

test('the tool case, navigation and hint wait greyed out during a conversation; settings and the bar layout stay', async ({ page }) => {
  await page.clock.install();
  for (const size of [{ width: 1280, height: 720 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(size);
    await goto(page, '/?encounter=deck-ship&lang=de');
    await page.evaluate(() => localStorage.clear());
    await reload(page);
    await expect(page.locator('.location-control')).toBeEnabled();
    const controls = await rects(barControls(page));
    const scene = await rects(page.locator('.glimmer-scene'));
    expect(controls).toHaveLength(5);
    await expectHeld(page, false);
    await tick(page);
    await page.locator('.talk-intercom').click();
    await expectHeld(page, true);
    // The scene's own exit and search marks grey out too.
    await expect(page.locator('.glimmer-scene')).toHaveJSProperty('inert', true);
    await expect(page.locator('.glimmer-scene')).toHaveClass(/in-conversation/);
    await untilReplies(page);
    await expectLayout(page);
    await expect(rects(barControls(page))).resolves.toEqual(controls);

    // Mouse clicks and keyboard focus cannot reach the held controls.
    for (const control of await heldControls(page).all()) await control.click({ force: true });
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.locator('.glimmer-scene')).toBeVisible();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[inert]')))).toBe(false);
    }
    await expect(overlay(page)).toBeVisible();

    await page.keyboard.press('1');
    await untilReplies(page);
    await expect(rects(barControls(page))).resolves.toEqual(controls);
    await replies(page).last().click();
    await expect(overlay(page)).toHaveCount(0);
    await expectHeld(page, false);
    await expect(page.locator('.glimmer-scene')).not.toHaveClass(/in-conversation/);
    expect(await rects(barControls(page))).toEqual(controls);
    expect(await rects(page.locator('.glimmer-scene'))).toEqual(scene);
  }

  // Settings and fullscreen stay usable; the conversation steps aside and returns unchanged.
  await tick(page);
  await page.locator('.talk-intercom').click();
  await untilReplies(page);
  const before = await replies(page).allTextContents();
  await expect(page.getByRole('button', { name: 'Vollbild' }).or(page.getByRole('button', { name: 'Fullscreen' }))).toBeVisible();
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await expect(page.locator('.glimmer-dialog[open]')).toBeVisible();
  await expect(overlay(page)).toBeHidden();
  await page.keyboard.press('1');
  await page.keyboard.press('Escape');
  await expect(overlay(page)).toBeVisible();
  await untilReplies(page);
  await expect(replies(page)).toHaveText(before);

  // The corridor: doors, tool case and hint wait while Schwelle talks; the bar keeps its place.
  await goto(page, '/?encounter=door&lang=en');
  const hall = await rects(barControls(page));
  expect(hall).toHaveLength(5);
  await talk(page).click();
  await expectHeld(page, true);
  await expect(page.locator('.door').first()).toHaveJSProperty('inert', true);
  await page.locator('.door').first().click({ force: true });
  await expect(page.locator('.passage')).toBeVisible();
  await untilReplies(page);
  await expect(rects(barControls(page))).resolves.toEqual(hall);
  await replies(page).last().click();
  await expectHeld(page, false);
  expect(await rects(barControls(page))).toEqual(hall);

  // Resizing while replies are on offer keeps the bubble, pointer and replies inside the scene.
  await goto(page, '/?encounter=core&lang=en');
  await tick(page);
  await page.locator('.talk-place').click();
  await untilReplies(page);
  for (const size of [{ width: 1600, height: 1000 }, { width: 1180, height: 820 }, { width: 1366, height: 768 }]) {
    await page.setViewportSize(size);
    await expectLayout(page);
    const points = await page.locator('.speech-pointer polygon').getAttribute('points');
    const box = await overlay(page).boundingBox();
    for (const pair of points.split(' ')) {
      const [x, y] = pair.split(',').map(Number);
      expect(x >= 0 && x <= box.width && y >= 0 && y <= box.height).toBe(true);
    }
  }
});

test('re-addressing greets briefly with the remaining replies, across room changes and reloads; a restart replays the opening', async ({ page }) => {
  await page.clock.install();
  const pip = dialogues['deck-pip'];
  const telescope = pip.nodes.telescope;
  await goto(page, '/?encounter=deck-pip&lang=en');
  await page.evaluate(() => localStorage.clear());
  await reload(page);
  // The first time, Pip opens the conversation in full.
  await page.getByRole('button', { name: dialogueUi.en.talkTo('Pip') }).click();
  await expect(speech(page)).toHaveText(telescope.line.en);
  await untilReplies(page);
  await page.keyboard.press('1');
  await untilReplies(page);
  await expectReplies(page, labels(telescope, 'en', [0]), 'en', pip.farewell.en);
  await page.keyboard.press('2');
  await expect(overlay(page)).toHaveCount(0);

  // Addressed again: a short greeting instead of the opening, then only what is left.
  await tick(page);
  await page.locator('.talk-companion').click();
  await expect(speech(page)).toHaveText(pip.again.en);
  await expect(bubble(page)).toHaveClass(/companion/);
  await untilReplies(page);
  await expect(speech(page)).toHaveText(pip.again.en);
  await expectReplies(page, labels(telescope, 'en', [0]), 'en', pip.farewell.en);
  await replies(page).last().click();

  // Out to the corridor and back: the same.
  await page.clock.resume();
  await page.locator('.location-control').click();
  await expect(page.locator('.passage')).toBeVisible();
  await page.locator('.door').filter({ hasText: 'Observation Deck' }).click();
  await freeze(page);
  await tick(page);
  await page.locator('.talk-companion').click();
  await expect(speech(page)).toHaveText(pip.again.en);
  await untilReplies(page);
  await expectReplies(page, labels(telescope, 'en', [0]), 'en', pip.farewell.en);
  await replies(page).last().click();

  // A reload resumes the same run and the same remaining replies, from the example's own key.
  await reload(page);
  await expect(overlay(page)).toHaveCount(0);
  await tick(page);
  await page.locator('.talk-companion').click();
  await expect(speech(page)).toHaveText(pip.again.en);
  await untilReplies(page);
  await expectReplies(page, labels(telescope, 'en', [0]), 'en', pip.farewell.en);
  await page.keyboard.press('1');
  await untilReplies(page);
  await expect(speech(page)).toHaveText(pip.nodes.done.line.en);
  await expectReplies(page, [], 'en', pip.farewell.en);
  const keys = Object.keys(await previewStorage(page));
  expect(keys).toHaveLength(1);
  expect(keys[0]).toMatch(/:encounter:deck-pip$/);

  // Restarting gives a clean conversation with the full opening, open at once.
  await page.getByRole('button', { name: dialogueUi.en.replay }).click();
  await expect(speech(page)).toHaveText(telescope.line.en);
  await untilReplies(page);
  await expectReplies(page, labels(telescope, 'en'), 'en', pip.farewell.en);
  expect(JSON.parse(Object.values(await previewStorage(page))[0]).conversations).toEqual({ 'deck-pip': { node: 'telescope', used: [] } });
  // Having heard the opening once more, a reload greets briefly again with every reply still open.
  await reload(page);
  await tick(page);
  await page.locator('.talk-companion').click();
  await expect(speech(page)).toHaveText(pip.again.en);
  await untilReplies(page);
  await expectReplies(page, labels(telescope, 'en'), 'en', pip.farewell.en);

  // The Ship's example keeps its own progress, addressed through the intercom.
  const ship = dialogues['deck-ship'];
  await goto(page, '/?encounter=deck-ship&lang=en');
  await tick(page);
  await page.locator('.talk-intercom').click();
  await expect(speech(page)).toHaveText(ship.nodes.chairs.line.en);
  await untilReplies(page);
  await page.keyboard.press('2');
  await untilReplies(page);
  await replies(page).last().click();
  await reload(page);
  await tick(page);
  await page.locator('.talk-intercom').click();
  await expect(speech(page)).toHaveText(ship.again.en);
  await untilReplies(page);
  await expectReplies(page, labels(ship.nodes.chairs, 'en', [1]), 'en', ship.farewell.en);
  expect(Object.keys(await previewStorage(page)).sort()).toEqual([keys[0], keys[0].replace('deck-pip', 'deck-ship')].sort());
});

test('a click, tap or Enter skips one line at a time and never chooses a reply', async ({ page }) => {
  await page.clock.install();
  const core = dialogues.core.nodes;
  await goto(page, '/?encounter=core&lang=en');
  await page.evaluate(() => localStorage.clear());
  await reload(page);
  await tick(page);
  await page.locator('.talk-place').click();
  await expect(speech(page)).toHaveText('It is warming up. Like everything in here.');
  // One click: the next line, not the one after it.
  await tick(page);
  await bubble(page).click();
  await expect(bubble(page)).toHaveClass(/muted/);
  await expect(replies(page)).toHaveCount(0);
  // Enter skips like a click; Space does nothing.
  await page.keyboard.press(' ');
  await expect(bubble(page)).toHaveClass(/muted/);
  await page.keyboard.press('Enter');
  await expect(bubble(page)).toHaveClass(/companion/);
  await expect(replies(page)).toHaveCount(0);
  // Skipping the last line before the replies shows them at once.
  await tick(page);
  await overlay(page).click({ position: { x: 20, y: 20 } });
  await expect(replies(page)).toHaveCount(3);
  await expect(page.locator('.spoken-choice')).toHaveCount(0);
  const target = await replies(page).first().boundingBox();
  // Clicks beside the replies do nothing more.
  await page.clock.runFor(400);
  await tick(page);
  await overlay(page).click({ position: { x: 20, y: 20 } });
  await expect(replies(page)).toHaveCount(3);

  // A double click right where the first reply will appear: at most two skips, no reply chosen.
  // Real time from here, so the second click is newer than the replies the first one revealed.
  await page.clock.resume();
  await page.getByRole('button', { name: dialogueUi.en.replay }).click();
  await expect(speech(page)).toHaveText('It is warming up. Like everything in here.');
  await page.mouse.dblclick(target.x + target.width / 2, target.y + target.height / 2);
  await expect(bubble(page)).toHaveClass(/companion/);
  await expect(replies(page)).toHaveCount(0);
  await page.mouse.dblclick(target.x + target.width / 2, target.y + target.height / 2);
  await expect(replies(page)).toHaveCount(3);
  await expect(page.locator('.spoken-choice')).toHaveCount(0);
  await expect(bubble(page)).toHaveClass(/companion/);
  // A held Enter skips the line and does not go on to choose the reply that then has focus.
  await page.getByRole('button', { name: dialogueUi.en.replay }).click();
  await expect(speech(page)).toHaveText('It is warming up. Like everything in here.');
  await page.mouse.dblclick(target.x + target.width / 2, target.y + target.height / 2);
  await expect(bubble(page)).toHaveClass(/companion/);
  await page.keyboard.down('Enter');
  await expect(replies(page)).toHaveCount(3);
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(replies(page)).toHaveCount(3);
  await expect(page.locator('.spoken-choice')).toHaveCount(0);

  // Lines after a reply skip the same way.
  await page.keyboard.press('1');
  await expect(speech(page)).toHaveText(core.hum.choices[0].response.en);
  await page.clock.runFor(400);
  await tick(page);
  await bubble(page).click();
  // One click ends the answer; the closing line is shown, with its replies once it is complete.
  await expect(speech(page)).toHaveText(core.end.line.en);
  await expectReplies(page, [], 'en', dialogues.core.farewell.en);
});

test('the preview save and resume ignore speaker examples, and production carries none of them', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Start fresh' }).click();
  await reachLowerCorridor(page);
  await expect(page.locator('.passage')).toBeVisible();
  await expect(overlay(page)).toHaveCount(0);
  await expect(talk(page)).toHaveCount(0);
  const saved = await previewStorage(page);
  expect(Object.keys(saved)).toHaveLength(1);

  await page.goto('/?encounter=deck-ship&lang=en');
  await page.locator('.talk-intercom').click();
  await expect(overlay(page)).toBeVisible();
  const after = await previewStorage(page);
  // The example adds its own key and leaves the playtest run as it was.
  expect(Object.fromEntries(Object.entries(after).filter(([key]) => !key.includes(':encounter:')))).toEqual(saved);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();

  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(html|js|css|json|webmanifest)$/.test(name)) files.push(path);
    }
  };
  walk('dist');
  expect(files.length).toBeGreaterThan(0);
  const markers = ['scene-dialogue', 'speech-bubble', 'talk-target', ':encounter:', 'stillgrund.opening.', 'arrival-vestibule', dialogues.door.nodes.open.line.en,
    dialogues['deck-pip'].nodes.telescope.line.de, dialogues.door.farewell.de, 'encounter='];
  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    for (const marker of markers) expect(content.includes(marker), `${file}: ${marker}`).toBe(false);
  }
});

/** Track which audio elements are playing, at which volume. */
async function watchAudio(page) {
  await page.addInitScript(() => {
    window.__voices = [];
    const { play, pause } = HTMLMediaElement.prototype;
    const playing = new Set();
    window.__playing = () => [...playing].filter(el => !el.paused && !el.ended && el.src.includes('/voice/')).map(el => el.src.split('/').pop());
    // Only playback the browser actually started counts.
    window.__ended = {};
    window.__choicesAt = [];
    new MutationObserver(() => {
      const shown = Boolean(document.querySelector('.scene-dialogue .choices'));
      if (shown && !window.__shown) window.__choicesAt.push(performance.now());
      window.__shown = shown;
    }).observe(document, { subtree: true, childList: true });
    HTMLMediaElement.prototype.play = function (...args) {
      this.addEventListener('ended', () => { window.__ended[this.src.split('/').pop()] = performance.now(); }, { once: true });
      return play.apply(this, args).then((result) => {
        playing.add(this);
        if (this.src.includes('/voice/')) window.__voices.push([this.src.split('/').pop(), this.volume]);
        return result;
      });
    };
    HTMLMediaElement.prototype.pause = function (...args) { playing.delete(this); return pause.apply(this, args); };
  });
}
const playing = (page) => page.evaluate(() => window.__playing());

test('reused lines keep their recorded voice, follow on after it, and new lines stay silent', async ({ page }) => {
  await watchAudio(page);
  await page.goto('/?encounter=core&lang=en');
  const core = dialogues.core.nodes;
  // Addressing the crystal is the gesture that lets the recordings play.
  await page.locator('.talk-place').click();
  await expect(bubble(page)).toHaveAttribute('data-voice', 'core-enter.ship-warming');
  await expect.poll(() => playing(page)).toEqual(['core-enter.ship-warming.mp3']);
  // The next line replaces the previous recording once it has been spoken; nothing plays underneath.
  await expect(bubble(page)).toHaveAttribute('data-voice', 'core-enter.voice-look', { timeout: 15000 });
  await expect.poll(() => playing(page)).toEqual(['core-enter.voice-look.mp3']);
  await expect(bubble(page)).toHaveAttribute('data-voice', 'core-enter.pip-hum', { timeout: 15000 });
  await expect(replies(page)).toHaveCount(3, { timeout: 15000 });
  // The replies follow the end of the recording without an extra pause.
  await expect.poll(() => page.evaluate(() => window.__ended['core-enter.pip-hum.mp3'] ?? null), { timeout: 5000 }).not.toBeNull();
  const [ended, shown] = await page.evaluate(() => [window.__ended['core-enter.pip-hum.mp3'], window.__choicesAt[0]]);
  expect(shown - ended).toBeLessThan(400);
  await page.keyboard.press('2');
  await expect(speech(page)).toHaveText(core.hum.choices[1].response.en);
  await expect(bubble(page)).not.toHaveAttribute('data-voice');
  await expect.poll(() => playing(page)).toEqual([]);
  await expect(speech(page)).toHaveText(core.end.line.en, { timeout: 15000 });
  await expect(replies(page)).toHaveCount(1, { timeout: 15000 });
  await replies(page).click();
  await expect(overlay(page)).toHaveCount(0);
  expect(await playing(page)).toEqual([]);
  expect((await page.evaluate(() => window.__voices)).map(([name]) => name)).toEqual([
    'core-enter.ship-warming.mp3', 'core-enter.voice-look.mp3', 'core-enter.pip-hum.mp3',
  ]);
});

test.describe('with the word reveal', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('replies appear the moment a line has fully revealed, never earlier and without extra wait', async ({ page }) => {
    await page.clock.install();
    const pip = dialogues['deck-pip'];
    await goto(page, '/?encounter=deck-pip&lang=en');
    await page.evaluate(() => localStorage.clear());
    await reload(page);
    const unlit = () => page.locator('.scene-dialogue .glimmer-subs span:not(.on)').count();
    /** The reveal of an unrecorded line ends after (words - 1) steps of at most 190 ms. */
    const revealMs = (text) => {
      const words = text.split(/\s+/).filter(Boolean).length;
      return Math.ceil(Math.min(190, readingTimeMs(text) * .65 / words) * (words - 1));
    };
    const expectHandover = async (text) => {
      await expect(speech(page)).toHaveText(text);
      await page.clock.runFor(revealMs(text) - 40);
      await expect(replies(page)).toHaveCount(0);
      expect(await unlit()).toBeGreaterThan(0);
      await page.clock.runFor(60);
      await expect(replies(page).first()).toBeVisible();
      expect(await unlit()).toBe(0);
      await page.clock.runFor(400);
    };
    await tick(page);
    await page.locator('.talk-companion').click();
    await expectHandover(pip.nodes.telescope.line.en);
    // An answer that loops back to the question hands over the same way.
    await page.keyboard.press('1');
    await expectHandover(pip.nodes.telescope.choices[0].response.en);
    await replies(page).last().click();
    // So does the short greeting.
    await tick(page);
    await page.locator('.talk-companion').click();
    await expectHandover(pip.again.en);
  });

  test('muted play and missing recordings still bring the replies on time, never early', async ({ page }) => {
    await watchAudio(page);
    await page.goto('/?encounter=core&lang=de');
    await page.getByRole('button', { name: 'Einstellungen' }).click();
    await page.locator('.glimmer-dialog[open] input[type=checkbox]').check();
    await page.keyboard.press('Escape');
    await page.locator('.talk-place').click();
    await expect.poll(() => page.evaluate(() => window.__voices)).toEqual([['core-enter.ship-warming.mp3', 0]]);
    await expect(speech(page)).toHaveText('Es wärmt sich noch auf. Wie alles hier drin.');
    await expect(replies(page)).toHaveCount(0);
    await expect(bubble(page)).toHaveClass(/muted/, { timeout: 15000 });
    await expect(replies(page)).toHaveCount(3, { timeout: 20000 });
    await expect(speech(page)).toHaveText('Dein Summen ist schief, Schiff. Das ist es sonst nie.');

    // Recordings that fail to load fall back to reading time.
    await page.route('**/audio/voice/**', route => route.abort());
    await page.getByRole('button', { name: dialogueUi.de.replay }).click();
    await expect(speech(page)).toHaveText('Es wärmt sich noch auf. Wie alles hier drin.');
    await expect(replies(page)).toHaveCount(0);
    await page.waitForTimeout(1000);
    await expect(replies(page)).toHaveCount(0);
    await expect(bubble(page)).not.toHaveAttribute('data-voice');
    await expect(bubble(page)).toHaveClass(/muted/, { timeout: 15000 });
    await expect(replies(page)).toHaveCount(3, { timeout: 20000 });
    await expect(speech(page)).toHaveText('Dein Summen ist schief, Schiff. Das ist es sonst nie.');
  });
});

/** The real bar component that plays the preview's ordinary timed lines (dev build only). */
const sayTimed = (page, { id }) => page.evaluate((lineId) => {
  const bar = document.querySelector('.instrument-panel').__vueParentComponent.parent.proxy;
  window.__timed = window.__timed ?? [];
  bar.say(lineId, { onEnd: () => window.__timed.push(lineId) });
}, id);
const timedDone = (page) => page.evaluate(() => window.__timed ?? []);
const look = (locator) => locator.evaluate((el) => {
  const card = getComputedStyle(el);
  const name = getComputedStyle(el.querySelector('.glimmer-speaker'));
  return { border: card.borderTopColor, background: card.backgroundImage, name: [name.fontFamily, name.color, name.fontWeight] };
});

test('ordinary lines look like conversation lines, wait for a conversation and keep their follow-up', async ({ page }) => {
  await page.goto('/?encounter=deck-pip&lang=en');
  const pip = dialogues['deck-pip'];
  const { lines, refs } = loadFixture().fixture.dialogue;
  const [first, second, third, fourth] = [refs.room.wrong, refs.room.wrongMount, refs.room.wrongSpot, refs.room.mountReady]
    .map(id => lines[id]);
  await page.locator('.talk-companion').click();
  await expect(bubble(page)).toHaveClass(/companion/);
  const conversationLook = await look(bubble(page));
  await sayTimed(page, first);
  await sayTimed(page, second);
  // Nothing appears over the conversation, and no callback runs early.
  await expect(replies(page)).toHaveCount(3, { timeout: 20000 });
  await expect(page.locator('.adventure-line')).toHaveCount(0);
  expect(await timedDone(page)).toEqual([]);
  await page.keyboard.press('2');
  await expect(replies(page)).toHaveCount(1, { timeout: 20000 });
  await replies(page).click();
  await expect(overlay(page)).toHaveCount(0);
  // Both lines then play in order with their callbacks, in the same card as Pip's conversation lines.
  const line = page.locator('.adventure-line');
  await expect(line).toContainText(first.text.en);
  await expect(line).toHaveAttribute('data-speaker', 'pip');
  expect(await look(line)).toEqual(conversationLook);
  await expect.poll(() => timedDone(page), { timeout: 10000 }).toEqual([first.id]);
  await expect(line).toContainText(second.text.en);
  await expect.poll(() => timedDone(page), { timeout: 10000 }).toEqual([first.id, second.id]);
  await expect(line).toHaveCount(0);

  // Without a conversation a timed line shows at once and a newer one replaces it, as before.
  await sayTimed(page, third);
  await expect(line).toContainText(third.text.en);
  await sayTimed(page, fourth);
  await expect(line).toContainText(fourth.text.en);
  await expect(line).not.toContainText(third.text.en);

  // A conversation started during a timed line appears once the line and its follow-up are done.
  await page.locator('.talk-companion').click();
  await expect(line).toContainText(fourth.text.en);
  await expect(overlay(page)).toHaveCount(0);
  await expect.poll(() => timedDone(page), { timeout: 10000 }).toContain(fourth.id);
  await expect(speech(page)).toHaveText(pip.again.en);
  await expect(line).toHaveCount(0);
});
