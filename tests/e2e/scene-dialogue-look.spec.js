import { expect, test } from '@playwright/test';
import { dialogueUi } from '../../tools/playtest-p1/dialogues.js';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { dialogues, overlay, replies, speech, bubble, talk, barControls, heldControls, rects, untilReplies, advanceUntil, goto, reload, tick, expectReplies, labels, expectLayout, expectHeld } from './dialogueHelpers.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

// German has the longer texts; the other scene-dialogue specs play these cards in English.
test('Ship, Pip and the small voice share one presentation in two rooms', async ({ page }) => {
  const lang = 'de';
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

test('the tool case, navigation and hint wait greyed out during a conversation; settings and the bar layout stay', async ({ page }) => {
  await page.clock.install();
  for (const size of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }]) {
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
  for (const size of [{ width: 1600, height: 1000 }, { width: 1366, height: 768 }]) {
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
  await bubble(page).click(); // Skip to the replies instead of waiting out the line.
  await expect(replies(page)).toHaveCount(3, { timeout: 20000 });
  await expect(page.locator('.adventure-line')).toHaveCount(0);
  expect(await timedDone(page)).toEqual([]);
  await page.keyboard.press('2');
  await bubble(page).click(); // Skip the answer, too.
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
