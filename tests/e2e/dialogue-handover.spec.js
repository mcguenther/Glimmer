import { expect, test } from '@playwright/test';
import { dialogueUi } from '../../tools/playtest-p1/dialogues.js';
import { clickItem, fixture } from './playthroughRoute.js';

test.use({ baseURL: 'http://localhost:4401' });

const { goal, rooms, texts, transfer } = fixture;
const conversation = page => page.locator('.scene-dialogue');
const bubble = page => conversation(page).locator('.speech-bubble');
const talk = page => page.locator('.talk-local');
const toast = page => page.locator('[aria-live="polite"]').filter({ hasText: /received from|von .* erhalten/ });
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
  await expect(bubble(page)).toHaveAttribute('data-speaker', 'register');
  await page.locator('.switches button').first().click();
  await expect(conversation(page)).toBeHidden();
  expect((await saved(page)).inventory).toEqual([{ room, id: 'monocle' }]);
  await page.reload();
  await talk(page).click();
  await expect(bubble(page)).toBeVisible();
  // Let the line complete on its own. The case is immediately usable when it closes.
  await expect(toast(page)).toHaveText('Silver tuning fork received from Register.');
  await expect(page.locator('.objective')).toHaveText(fixture.ui.en.returnWith);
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
  await expect(toast(page)).toHaveCount(0);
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
    await expect(toast(page)).toHaveText('Laternenblüte von Ranke erhalten.');
    await expect(page.locator('.objective')).toHaveText(fixture.ui.de.bringLight);
    await expect(bloomPatch).toHaveClass(/\bon\b/);
    expect((await saved(page)).conversations[exampleId]).toEqual({ node: 'bloom', used: ['bloom:0'] });
    await page.reload();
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
    await expect(page.locator('.installed-part img')).toHaveAttribute('alt', texts[lang].items[transfer.needs]);
    await clickItem(page, transfer.room, transfer.target, true);
    await page.locator('.location-control').tap();
    await revisit(page, transfer.source, lang, press);
    await page.getByRole('button', { name: dialogueUi.de.replay, exact: true }).tap();
    await choose.tap();
    await bubble(page).tap();
    await expect(conversation(page)).toHaveCount(0);
    await expect(toast(page)).toHaveCount(0);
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
