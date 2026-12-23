import { expect, test } from '@playwright/test';
import { dialogueUi } from '../../tools/playtest-p1/dialogues.js';
import { clickItem, fixture } from './playthroughRoute.js';

test.use({ baseURL: 'http://localhost:4401' });

const { rooms, texts, transfer } = fixture;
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
    // Away from the reply just tapped: a second tap on that spot counts as a double tap and is ignored.
    await bubble(page).tap({ position: { x: 24, y: 16 } });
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
    expect((await saved(page)).inventory.map(entry => entry.id)).toEqual(['lodestone', transfer.target, fixture.garden.needs]);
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
