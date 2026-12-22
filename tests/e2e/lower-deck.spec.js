import { expect, test } from '@playwright/test';
import { finishStory } from './arrivalRoute.js';
import { fixture } from './playthroughRoute.js';
import { borrowTools, clickItem, coreFinds, enter, leave, repairLift, selectFork, spoken, start, story, takeItem, clickSpot, consoleBox, startSearch } from './p1Helpers.js';

/** Issue 28: Register's loans, the lift repair and the sound, in either order. */
test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const line = (page, id) => page.locator(`.scene-dialogue[data-line="${id}"] .speech-bubble`);
const count = page => page.locator('.case-count');
const spot = (page, id) => page.locator(`[data-spot="${id}"]`);
const resume = async (page, label = 'Resume') => {
  await page.reload();
  await page.getByRole('button', { name: label, exact: true }).click();
};
async function say(page, id, input = 'click') {
  await line(page, id)[input]();
  await expect(page.locator('.scene-dialogue')).toHaveCount(0);
}

test('the lift before the sound: wrong items change nothing, every step survives a reload, and the lift runs both ways', async ({ page }, testInfo) => {
  test.slow();
  await page.goto('/');
  await start(page, 'Start fresh');
  await borrowTools(page);
  await leave(page);
  await page.locator('.lift').click();
  // Reload in the middle of the first inspection.
  await line(page, 'stillgrund.lift.ship-locked').click();
  await expect(line(page, 'stillgrund.lift.pip-missing-key')).toBeVisible();
  await resume(page);
  await say(page, 'stillgrund.lift.pip-missing-key');
  await expect(page.locator('.closeup')).toBeVisible();
  await expect(page.locator('.objective')).toHaveText(fixture.ui.en.lift);
  await page.screenshot({ path: testInfo.outputPath('lift.png') });

  // The panel without a key, then the wrong tool at both places.
  await spot(page, 'lift-panel').click();
  await say(page, story.liftLocked);
  for (const [item, place, reply] of [['tuning-fork', 'lift-grille', story.wrongGrille], ['lodestone', 'lift-panel', story.wrongPanel]]) {
    await takeItem(page, item);
    await spot(page, place).click();
    await say(page, reply);
    await expect(count(page)).toHaveText('2');
  }
  await takeItem(page, 'lodestone');
  await spot(page, 'lift-grille').click();
  await finishStory(page, 'lift.retrieve-key');
  await expect(count(page)).toHaveText('3');
  await expect(page.locator('.objective')).toHaveText(fixture.ui.en.liftKey);
  await page.screenshot({ path: testInfo.outputPath('lift-key.png') });
  await resume(page);
  await page.locator('.lift').click();
  await expect(count(page)).toHaveText('3');
  await takeItem(page, 'lift-service-key');
  await spot(page, 'lift-panel').click();
  await finishStory(page, 'lift.unlock-lift');
  await expect(count(page)).toHaveText('2');
  await expect(page.locator('.lift-status')).toHaveText('Ready');
  await page.screenshot({ path: testInfo.outputPath('lift-ready.png') });
  await page.locator('.step-back').click();

  // Up and down again, before any sound. The cleared bench alone does not finish the deck.
  await page.locator('.lift').click();
  await finishStory(page, 'upper.arrival');
  await enter(page, 'Workshop and Fabricator');
  for (const id of ['tiny-top-hat', 'oil-can', 'spanner']) await clickItem(page, id);
  await expect(page.locator('.objective')).toHaveText(fixture.ui.en.seekLight);
  await leave(page);
  await page.locator('.lift').click();
  await expect(page.locator('.passage')).not.toHaveClass(/\bupper\b/);
  await expect(page.locator('.scene-dialogue')).toHaveCount(0);

  // The sound is still there to be tuned, by hand.
  await enter(page, 'The Core', 'core.first-visit');
  await startSearch(page);
  for (const id of coreFinds) await clickItem(page, id);
  await finishStory(page, 'core.console-cleared');
  await selectFork(page);
  await clickSpot(page, consoleBox);
  await finishStory(page, 'core.insert-fork');
  for (const [index, value] of ['800', '700', '550'].entries()) await page.locator('.tuning-console input').nth(index).fill(value);
  await page.locator('.tuning-close.is-continue').click();
  await finishStory(page, 'core.sound-ready');
  await expect(count(page)).toHaveText('1');
  await expect(page.locator('.glimmer-light')).toHaveCount(1);
  await leave(page);
  await expect(page.locator('.ship-objectives .complete')).toHaveCount(1);
  await expect(page.locator('.ship-objectives')).toContainText('transmitter');
});

test('Register and the ship answer questions, and neither talk is needed', async ({ page }) => {
  await page.goto('/');
  await start(page, 'Start fresh');
  await enter(page, 'Cabinet of Curiosities', 'cabinet.first-visit');
  await page.locator('.talk-place').click();
  // Nothing is offered that the player cannot know yet: neither the fork nor the lift.
  const { choices } = fixture.dialogue.conversations['cabinet.register-talk'].nodes.questions;
  const asked = choices.filter(choice => !['fork', 'lift'].includes(choice.id));
  await expect(page.locator('.choices button:not(.farewell)')).toHaveCount(asked.length);
  await page.locator('.choices button').first().click();
  await line(page, 'stillgrund.cabinet.register-curiosity').click();
  await page.locator('.farewell').click();
  await expect(page.locator('.scene-dialogue')).toHaveCount(0);
  await expect(page.locator('.finds')).toHaveCount(0);
  await page.locator('.talk-place').click();
  await page.locator('.choices button').first().click();
  await line(page, 'stillgrund.cabinet.register-search').click();
  await expect(page.locator('.finds button')).toHaveCount(6);
  await leave(page);
  await enter(page, 'The Core', 'core.first-visit');
  await page.locator('.talk-place').click();
  await page.locator('.choices button').last().click();
  await say(page, 'stillgrund.core.ship-continue');
  await expect(page.locator('.scene-search')).toBeVisible();
});

test.describe('landscape touch in German', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 }, locale: 'de-DE' });

  test('the lift with help from Pip, after inspecting it too early', async ({ page }, testInfo) => {
    test.slow();
    await page.goto('/');
    await start(page, 'Neu starten');
    await page.locator('.lift').tap();
    await finishStory(page, 'lift.first-inspection', 'tap');
    await expect(page.locator('.objective')).toHaveText(fixture.ui.de.lift);
    await page.screenshot({ path: testInfo.outputPath('lift-early-de.png') });
    await page.locator('.pip-help').tap();
    const advice = page.locator('.pip-advice[open]');
    for (const id of fixture.dialogue.refs.guidance.liftNoMagnet) {
      await expect(advice).toContainText(spoken(id, 'de'));
      if (await advice.locator('.more').count()) await advice.locator('.more').tap();
      else if (id !== fixture.dialogue.refs.guidance.liftNoMagnet.at(-1)) await advice.getByRole('button', { name: fixture.ui.de.solution }).tap();
    }
    await page.keyboard.press('Escape');
    await page.locator('.step-back').tap();
    await borrowTools(page, 'Kuriositätenkabinett');
    await page.screenshot({ path: testInfo.outputPath('cabinet-de.png') });
    await leave(page);
    await page.locator('.lift').tap();
    await expect(page.locator('.scene-dialogue')).toHaveCount(0);
    await takeItem(page, 'lodestone', 'de', 'tap');
    await spot(page, 'lift-grille').tap();
    await finishStory(page, 'lift.retrieve-key', 'tap');
    await takeItem(page, 'lift-service-key', 'de', 'tap');
    await spot(page, 'lift-panel').tap();
    await finishStory(page, 'lift.unlock-lift', 'tap');
    await page.screenshot({ path: testInfo.outputPath('lift-ready-de.png') });
    await resume(page, fixture.ui.de.resume);
    await page.locator('.lift').tap();
    await finishStory(page, 'upper.arrival', 'tap');
    await expect(page.locator('.passage')).toHaveClass(/\bupper\b/);
  });
});
