import { expect, test } from '@playwright/test';
import { dialogueUi } from '../../tools/playtest-p1/dialogues.js';
import { clickItem, fixture } from './playthroughRoute.js';

test.use({ baseURL: 'http://localhost:4401' });

const { goal, rooms, texts, transfer } = fixture;
const conversation = page => page.locator('.scene-dialogue');
const bubble = page => conversation(page).locator('.speech-bubble');
const talk = page => page.locator('.talk-local');
const handover = page => page.locator('.handover-flight');
const continueHandover = page => handover(page).locator('.handover-continue');
const caseCount = page => page.locator('.case-count');
const itemCard = (page, item, lang) => page.locator('.case-dialog[open] .case-item').filter({ hasText: texts[lang].items[item] });
const saved = page => page.evaluate(() => {
  const key = Object.keys(localStorage).find(key => key.includes(':encounter:'));
  const { run, conversations } = JSON.parse(localStorage.getItem(key));
  return { ...JSON.parse(run).save, conversations };
});

async function revisit(page, room, lang, press) {
  await press(page.getByRole('button', { name: texts[lang].rooms[room], exact: true }));
  await expect(page.locator('.glimmer-scene')).toBeVisible();
}

test('Register lends the fork only after the completed search and dialogue, and replay cannot replace the installed fork', async ({ page }) => {
  const lang = 'en';
  const press = locator => locator.click();
  const room = fixture.echo.room;
  await page.goto('/?encounter=register-handover&lang=en');
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect(talk(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: dialogueUi.en.replay, exact: true })).toBeDisabled();
  for (const [index, item] of rooms[room].items.entries()) {
    await clickItem(page, room, item.id);
    if (index < rooms[room].items.length - 1) await expect(talk(page)).toHaveCount(0);
  }
  expect((await saved(page)).inventory).toEqual([{ room, id: 'monocle' }]);

  await talk(page).click();
  await expect(conversation(page).locator('.speech-card')).toHaveAttribute('data-speaker', 'register');
  await page.locator('.switches button').first().click();
  await expect(conversation(page)).toBeHidden();
  expect((await saved(page)).inventory).toEqual([{ room, id: 'monocle' }]);
  await page.reload();
  await talk(page).click();
  await expect(bubble(page)).toBeVisible();
  // Let the line complete on its own, then keep the item in the center while the case is held.
  await expect(handover(page)).toHaveAttribute('data-phase', 'waiting', { timeout: 8000 });
  await expect(handover(page).locator('.handover-caption strong')).toHaveText('Silver tuning fork');
  await expect(handover(page).locator('.handover-caption span')).toHaveText('From Register');
  // The fork comes out of Register, whom the camera showed close up.
  const source = await handover(page).evaluate(el => { const { width, height } = el.__vueParentComponent.props.source; return { width, height }; });
  const figure = await page.locator('[data-figure=register]').boundingBox();
  expect(source.width / figure.width).toBeCloseTo(1.75, 1);
  expect(source.height / figure.height).toBeCloseTo(1.75, 1);
  await expect(caseCount(page)).toHaveText('1');
  expect((await saved(page)).inventory).toEqual([{ room, id: 'monocle' }, { room, id: goal.needs }]);
  await expect(page.locator('.objective')).toHaveText(fixture.ui.en.returnWith);

  await page.locator('.switches button').first().click();
  const settings = page.locator('dialog[open]');
  await expect(settings).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(settings).toHaveCount(0);
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(handover(page)).toHaveAttribute('data-phase', 'waiting');
  await expect(caseCount(page)).toHaveText('1');
  const caption = await handover(page).locator('.handover-caption').boundingBox();
  const next = await continueHandover(page).boundingBox();
  expect(next.y - caption.y - caption.height).toBeGreaterThan(4);
  await continueHandover(page).press('Enter');
  await expect(handover(page)).toHaveAttribute('data-phase', 'landing');
  expect(await page.evaluate(() => {
    const { left, top, width, height } = document.querySelector('.case-cavity').getBoundingClientRect();
    const ring = document.querySelector('.handover-ring').getBoundingClientRect();
    return Math.hypot(left + width / 2 - ring.x - ring.width / 2, top + height / 2 - ring.y - ring.height / 2);
  })).toBeLessThan(2);
  // Hit-test the flying item just before it reaches the cavity, below the scene's clipped edge.
  expect(await page.locator('.handover-item').evaluate(element => {
    const animation = element.getAnimations().at(-1);
    animation.pause();
    animation.currentTime = animation.effect.getTiming().duration - 1;
    element.style.pointerEvents = 'auto';
    const { left, top, width, height } = element.getBoundingClientRect();
    const visibleOverCase = document.elementFromPoint(left + width / 2, top + height / 2) === element;
    element.style.pointerEvents = '';
    animation.play();
    return visibleOverCase;
  })).toBe(true);
  await expect(handover(page)).toHaveCount(0);
  await expect(caseCount(page)).toHaveText('2');
  await page.locator('.tool-case').click();
  await expect(itemCard(page, goal.needs, lang)).toHaveCount(1);
  await itemCard(page, goal.needs, lang).click();
  await itemCard(page, 'monocle', lang).click();
  await expect(page.locator('.case-success')).toBeVisible();
  expect((await saved(page)).inventory.map(entry => entry.id)).toEqual(['monocle', goal.needs]);
  await page.locator('.case-header button').click();
  await page.locator('.location-control').click();

  await revisit(page, goal.room, lang, press);
  await page.locator('.scene-search').click();
  for (const { id } of rooms[goal.room].items) await clickItem(page, goal.room, id);
  await page.locator('.tool-case').click();
  await itemCard(page, goal.needs, lang).click();
  await page.locator('.case-header button').click();
  await page.locator('.scene-inspect').click();
  await expect(page.locator('.installed-part img')).toHaveAttribute('alt', texts[lang].items[goal.needs]);
  await page.locator('.scene-door').click();
  await revisit(page, room, lang, press);
  await page.getByRole('button', { name: dialogueUi.en.replay, exact: true }).click();
  await bubble(page).click();
  await expect(conversation(page)).toHaveCount(0);
  await expect(handover(page)).toHaveCount(0);
  await page.reload();
  await expect(talk(page)).toBeVisible();
  expect((await saved(page)).consumed).toEqual([{ room, id: goal.needs, by: goal.room }]);
  expect((await saved(page)).inventory).toEqual([{ room, id: 'monocle' }]);
});

test.describe('landscape touch with reduced motion', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce' });

  test('Ranke completes the chosen reply without a search and the bloom remains spent after reload and replay', async ({ page }) => {
    const lang = 'de';
    const press = locator => locator.tap();
    const exampleId = 'ranke-handover';
    const { handoverId, nodes } = fixture.dialogue.examples[exampleId];
    const { afterLineId } = fixture.dialogue.handovers[handoverId];
    const choose = page.getByRole('button', { name: new RegExp(fixture.dialogue.lines[nodes.bloom.choices[0].labelId].text.de) });
    const bloomPatch = page.locator(`.glimmer-patch[src$="/${transfer.needs}/patch.webp"]`);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?encounter=ranke-handover&lang=de');
    await expect(bloomPatch).not.toHaveClass(/\bon\b/);
    await expect(page.locator('.finds')).not.toContainText(texts[lang].items[transfer.needs]);
    await talk(page).tap();
    await expect(choose).toBeVisible();
    expect((await saved(page)).found[transfer.source]).toBeUndefined();
    expect((await saved(page)).inventory.some(entry => entry.id === transfer.needs)).toBe(false);
    await choose.tap();
    await expect(conversation(page)).toHaveAttribute('data-line', afterLineId);
    expect((await saved(page)).conversations[exampleId]).toEqual({ node: 'bloom', used: ['bloom:0'], reply: 0 });
    expect((await saved(page)).inventory.some(entry => entry.id === transfer.needs)).toBe(false);

    await page.setViewportSize({ width: 1180, height: 820 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await talk(page).tap();
    await expect(conversation(page)).toHaveAttribute('data-line', afterLineId);
    await bubble(page).tap();
    await expect(handover(page)).toHaveAttribute('data-phase', 'waiting');
    await expect(handover(page).locator('.handover-caption strong')).toHaveText('Laternenblüte');
    await expect(handover(page).locator('.handover-caption span')).toHaveText('Von Ranke');
    await expect(continueHandover(page)).toHaveText(dialogueUi.de.continueHandover);
    await expect(caseCount(page)).toHaveText('1');
    await expect(page.locator('.objective')).toHaveText(fixture.ui.de.bringLight);
    await expect(bloomPatch).toHaveClass(/\bon\b/);
    expect((await saved(page)).conversations[exampleId]).toEqual({ node: 'bloom', used: ['bloom:0'] });
    // Reloading before confirmation preserves the grant without replaying its presentation.
    await page.reload();
    await expect(handover(page)).toHaveCount(0);
    await expect(caseCount(page)).toHaveText('2');
    await talk(page).tap();
    await expect(conversation(page).locator('.choices button')).toHaveCount(1);
    await expect(choose).toHaveCount(0);
    await conversation(page).locator('.farewell').tap();
    await page.locator('.location-control').tap();

    await revisit(page, transfer.room, lang, press);
    await page.locator('.tool-case').tap();
    await expect(itemCard(page, transfer.needs, lang)).toHaveCount(1);
    await itemCard(page, transfer.needs, lang).tap();
    await page.locator('.case-header button').tap();
    await page.locator('.dark-area').tap();
    await expect(page.locator('.deck-light .lantern')).toHaveAttribute('alt', texts[lang].items[transfer.needs]);
    await clickItem(page, transfer.room, transfer.target, true);
    await page.locator('.location-control').tap();
    await revisit(page, transfer.source, lang, press);
    await page.getByRole('button', { name: dialogueUi.de.replay, exact: true }).tap();
    await choose.tap();
    await bubble(page).tap();
    await expect(conversation(page)).toHaveCount(0);
    await expect(handover(page)).toHaveCount(0);
    // Completing the optional search afterwards does not recreate the transferred item.
    const targets = rooms[transfer.source].items.slice(0, 3).filter(item => item.id !== transfer.needs);
    for (const { id } of targets) await clickItem(page, transfer.source, id, true);
    await page.reload();
    await expect(talk(page)).toBeVisible();
    await expect(bloomPatch).toHaveClass(/\bon\b/);
    expect((await saved(page)).found[transfer.source]).toEqual(targets.map(item => item.id));
    expect((await saved(page)).consumed.filter(entry => entry.id === transfer.needs)).toEqual([
      { room: transfer.source, id: transfer.needs, by: transfer.room },
    ]);
    expect((await saved(page)).inventory.map(entry => entry.id)).toEqual(['monocle', transfer.target]);
  });
});

test.describe('landscape touch with motion', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1180, height: 820 } });

  test('Ranke waits for a new tap and shields the scene beneath it', async ({ page }) => {
    await page.goto('/?encounter=ranke-handover&lang=de');
    await talk(page).tap();
    const choose = page.getByRole('button', { name: /Laternenblüte ausleihen/ });
    await choose.tap();
    await expect(conversation(page)).toHaveAttribute('data-line', fixture.dialogue.handovers['arboretum.bloom-loan'].afterLineId);
    await bubble(page).tap();
    await expect(handover(page)).toHaveAttribute('data-phase', 'waiting');
    const scene = page.locator('.glimmer-scene');
    await scene.evaluate(element => {
      element.addEventListener('click', () => { element.dataset.clicked = 'true'; }, { once: true });
    });
    const overlay = await handover(page).boundingBox();
    await page.touchscreen.tap(overlay.x + overlay.width * .25, overlay.y + overlay.height * .5);
    await expect(handover(page)).toHaveAttribute('data-phase', 'landing');
    await expect(handover(page)).toHaveCount(0);
    await expect(scene).not.toHaveAttribute('data-clicked', 'true');
    await expect(caseCount(page)).toHaveText('2');
  });
});
