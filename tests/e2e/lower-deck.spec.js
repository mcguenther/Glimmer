import { expect, test } from './previewTest.js';
import { finishStory } from './arrivalRoute.js';
import { fixture } from './playthroughRoute.js';
import { answer, askForFork, askPip, borrowLodestone, learnAboutFork, enter, leave, offered, spoken, start, story, takeItem } from './p1Helpers.js';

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

test('the lift before the sound: wrong items change nothing, and every step survives a reload', async ({ page }, testInfo) => {
  test.slow();
  await page.goto('/');
  await start(page, 'Start fresh');
  await borrowLodestone(page);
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
  await takeItem(page, 'lodestone');
  await spot(page, 'lift-panel').click();
  await say(page, story.wrongPanel);
  await expect(count(page)).toHaveText('1');
  await takeItem(page, 'lodestone');
  await spot(page, 'lift-grille').click();
  await finishStory(page, 'lift.retrieve-key');
  await expect(count(page)).toHaveText('2');
  await expect(page.locator('.objective')).toHaveText(fixture.ui.en.liftKey);
  await page.screenshot({ path: testInfo.outputPath('lift-key.png') });
  await resume(page);
  await page.locator('.lift').click();
  await expect(count(page)).toHaveText('2');
  await takeItem(page, 'lift-service-key');
  await spot(page, 'lift-panel').click();
  await finishStory(page, 'lift.unlock-lift');
  await expect(count(page)).toHaveText('1');
  await expect(page.locator('.lift-status')).toHaveText('Ready');
  await page.screenshot({ path: testInfo.outputPath('lift-ready.png') });
});

test('Cabinet first: nobody mentions the fork until the console needs it, then Register lends it on request', async ({ page }, testInfo) => {
  test.slow();
  await page.goto('/');
  await start(page, 'Start fresh');
  await borrowLodestone(page);
  await expect(page.locator('.objective')).toHaveText(fixture.ui.en.intro);
  // Register has nothing to offer yet, so a click brings a single remark instead of a conversation.
  await page.locator('.talk-place').click();
  await expect(page.locator('.glimmer-subs')).toContainText(spoken(story.registerReturn));
  await expect(page.locator('.choices')).toHaveCount(0);
  await leave(page);
  await learnAboutFork(page);
  await expect(page.locator('.objective')).toHaveText(fixture.ui.en.askFork);
  await leave(page);
  await expect(page.locator('.objective')).toHaveText(fixture.ui.en.askFork);
  await enter(page, 'Cabinet of Curiosities', 'cabinet.return');

  // Leaving the conversation without asking changes nothing.
  await page.locator('.talk-place').click();
  await expect(page.locator('.choices button:not(.farewell)')).toHaveCount(2);
  await page.screenshot({ path: testInfo.outputPath('ask-fork.png') });
  await page.locator('.farewell').click();
  await expect(count(page)).toHaveText('1');
  // A reload between the reply and the handover keeps the request open.
  await page.locator('.talk-place').click();
  await page.locator('.choices button').first().click();
  await line(page, 'stillgrund.cabinet.register-fork-found').click();
  await expect(line(page, 'stillgrund.cabinet.register-fork-lent')).toBeVisible();
  await resume(page);
  await finishStory(page, 'cabinet.lend-fork');
  await expect(count(page)).toHaveText('2');
  await expect(page.locator('.objective')).toHaveText(fixture.ui.en.returnWith);
  await page.locator('.talk-place').click();
  await expect(page.locator('.choices')).toHaveCount(0);
  await resume(page);
  await expect(count(page)).toHaveText('2');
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
  // Nobody has a talk button while the room is being searched.
  await expect(page.locator('.talk-place')).toHaveCount(0);
  await leave(page);
  await enter(page, 'The Core', 'core.first-visit');
  await page.locator('.talk-place').click();
  await page.locator('.choices button').last().click();
  await say(page, 'stillgrund.core.ship-continue');
  await expect(page.locator('.talk-place')).toBeVisible();
  await page.locator('.scene-search').click();
  await expect(page.locator('.talk-place')).toHaveCount(0);
});

const { shared, recaps, stages } = fixture.dialogue.pipTalk;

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
    // Pip sums up, names what is open and offers exactly that. The lodestone is not in the case yet.
    const [sound, lift] = ['sound.cover', 'lift.search-magnet'].map(id => stages.find(stage => stage.id === id));
    expect(await askPip(page, 'tap')).toEqual([recaps.registered, sound.problem, lift.problem, shared.which]);
    expect(await offered(page)).toEqual([sound.ask, lift.ask, shared.leave].map(id => spoken(id, 'de')));
    await page.screenshot({ path: testInfo.outputPath('pip-asks-de.png') });
    for (const [index, reply] of [lift.ask, shared.more, shared.solution].entries()) await answer(page, reply, lift.tips[index], 'de', 'tap');
    expect(await offered(page)).toEqual([sound.ask, shared.thanks].map(id => spoken(id, 'de')));
    await page.screenshot({ path: testInfo.outputPath('pip-solution-de.png') });
    await page.locator('.farewell').tap();
    await expect(page.locator('.scene-dialogue')).toHaveCount(0);
    await page.locator('.step-back').tap();
    await borrowLodestone(page, 'Kuriositätenkabinett');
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
    await page.locator('.lift').tap();
    await learnAboutFork(page, 'Der Kern', 'de');
    await leave(page);
    await page.screenshot({ path: testInfo.outputPath('objective-ask-fork-de.png') });
    const [askFork, bench] = ['sound.ask-fork', 'sender.bench'].map(id => stages.find(stage => stage.id === id));
    expect(await askPip(page, 'tap')).toEqual([recaps['core.console-cleared'], askFork.problem, bench.problem, shared.which]);
    await answer(page, askFork.ask, askFork.tips[0], 'de', 'tap');
    await page.locator('.farewell').tap();
    await enter(page, 'Kuriositätenkabinett');
    await finishStory(page, 'cabinet.return', 'tap');
    await page.locator('.talk-place').tap();
    await expect(page.locator('.choices button').first()).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('ask-fork-de.png') });
    await page.locator('.farewell').tap();
    await askForFork(page, 'tap');
  });
});
