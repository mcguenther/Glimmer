import { expect, test } from './previewTest.js';
import { dialogueUi } from '../../tools/playtest-p1/dialogues.js';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { dialogues, overlay, replies, speech, bubble, card, expectSpeaker, talk, barControls, heldControls, rects, untilReplies, advanceUntil, goto, reload, tick, expectReplies, labels, expectLayout, expectHeld } from './dialogueHelpers.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

// German has the longer texts; the other scene-dialogue specs play these cards in English.
test('the ship and the small voice each keep one look, with the card above the replies', async ({ page }) => {
  await page.clock.install();
  const deck = dialogues['deck-ship'];
  await goto(page, '/?encounter=deck-ship&lang=de');
  await page.getByRole('button', { name: dialogueUi.de.talkTo('Das Schiff') }).click();
  await untilReplies(page);
  await expect(speech(page)).toHaveText(deck.nodes.chairs.line.de);
  await expectReplies(page, labels(deck.nodes.chairs, 'de'), 'de', deck.farewell.de);
  // Everyone has the same card; name, colour and the visible figure tell who speaks.
  await expectSpeaker(page, 'ship');
  await expect(bubble(page).locator('.glimmer-speaker')).toHaveText('Das Schiff');
  await expectLayout(page);
  await page.keyboard.press('1');
  // The small voice follows by itself: own name, italic words.
  await advanceUntil(page, () => expect(card(page)).toHaveAttribute('data-speaker', 'small-voice', { timeout: 100 }));
  await expectSpeaker(page, 'small-voice');
  await expect(bubble(page)).toContainText('Eine leise Stimme');
  await expect(speech(page)).toHaveCSS('font-style', 'italic');
  await untilReplies(page);
  await expect(speech(page)).toHaveText(deck.nodes.done.line.de);
  await expectReplies(page, [], 'de', deck.farewell.de);
  await page.keyboard.press('1');
  await expect(overlay(page)).toHaveCount(0);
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

  // Resizing while replies are on offer keeps the card and replies inside the scene.
  await goto(page, '/?encounter=core&lang=en');
  await tick(page);
  await page.locator('.talk-place').click();
  await untilReplies(page);
  for (const size of [{ width: 1600, height: 1000 }, { width: 1366, height: 768 }]) {
    await page.setViewportSize(size);
    await expectLayout(page);
  }
});

/** The real bar component that plays the preview's ordinary timed lines (dev build only). */
const sayTimed = (page, { id }) => page.evaluate((lineId) => {
  const bar = document.querySelector('.instrument-panel').__vueParentComponent.parent.proxy;
  window.__timed = window.__timed ?? [];
  bar.view.say(lineId, { onEnd: () => window.__timed.push(lineId) });
}, id);
const timedDone = (page) => page.evaluate(() => window.__timed ?? []);
const look = (locator) => locator.evaluate((el) => {
  const card = getComputedStyle(el.querySelector('.speech-bubble'));
  const name = getComputedStyle(el.querySelector('.glimmer-speaker'));
  return { border: card.borderTopColor, background: card.backgroundImage, name: [name.fontFamily, name.color, name.fontWeight] };
});

test('ordinary lines look like conversation lines, and a conversation waits for them', async ({ page }) => {
  await page.goto('/?encounter=deck-pip&lang=en');
  const pip = dialogues['deck-pip'];
  const { lines, refs } = loadFixture().fixture.dialogue;
  const [first, second] = [refs.story.wrongCorner, refs.room.mountReady].map(id => lines[id]);
  await page.locator('.talk-companion').click();
  await expectSpeaker(page, 'pip');
  const conversationLook = await look(card(page));
  await bubble(page).click(); // Skip to the replies instead of waiting out the line.
  await expect(replies(page)).toHaveCount(3);
  await replies(page).last().click();
  await expect(overlay(page)).toHaveCount(0);

  // The same card as Pip's conversation lines. A newer line replaces the one on screen.
  const line = page.locator('.room-line .speech-card');
  await sayTimed(page, first);
  await expect(line).toContainText(first.text.en);
  await expect(line).toHaveAttribute('data-speaker', 'pip');
  expect(await look(line)).toEqual(conversationLook);
  await sayTimed(page, second);
  await expect(line).toContainText(second.text.en);
  await expect(line).not.toContainText(first.text.en);

  // A conversation started during a timed line appears once the line and its follow-up are done.
  await page.locator('.talk-companion').click();
  await expect(line).toContainText(second.text.en);
  await expect(overlay(page)).toHaveCount(0);
  await expect.poll(() => timedDone(page), { timeout: 10000 }).toContain(second.id);
  await expect(speech(page)).toHaveText(pip.again.en);
  await expect(line).toHaveCount(0);
});
