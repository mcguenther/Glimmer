import { expect, test } from '@playwright/test';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { clickItem, enter, leave, start, toolCase } from './p1Helpers.js';

const { lines, refs } = loadFixture().fixture.dialogue;
const said = (id, lang = 'en') => lines[id].text[lang];
const caseItem = (page, name) => page.locator('.case-item').filter({ hasText: name });

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

async function hold(page, name, toScene) {
  await toolCase(page).click();
  await caseItem(page, name).click();
  await page.locator('.case-dialog').getByRole('button', { name: toScene, exact: true }).click();
}

test('figures answer to an item they are shown, and the player keeps it', async ({ page }) => {
  await page.goto('/');
  await start(page, 'Start fresh');
  await enter(page, 'Cabinet of Curiosities');
  for (const id of ['tuning-fork', 'quill', 'monocle']) await clickItem(page, id);
  await expect(page.locator('.show-target')).toHaveCount(0);

  await hold(page, 'Monocle', 'Use in scene');
  await page.getByRole('button', { name: 'Register: Show Monocle' }).click();
  await expect(page.locator('.glimmer-subs')).toContainText(said(refs.shown.register.monocle[0]));
  await expect(page.locator('.show-target, .held-cursor')).toHaveCount(0);
  await expect(page.locator('.case-count')).toHaveText('2');

  await hold(page, 'Monocle', 'Use in scene');
  await page.locator('.pip-companion').click();
  await expect(page.locator('.glimmer-subs')).toContainText(said(refs.shown.pip.monocle[0]));
  await leave(page);

  await hold(page, 'Silver tuning fork', 'Use in scene');
  await expect(page.locator('.ship-talk')).toHaveText('Show Silver tuning fork');
  await page.locator('.ship-talk').click();
  await expect(page.locator('.scene-dialogue')).toContainText(said(refs.shown.ship['tuning-fork'][0]));
  await page.locator('.scene-dialogue .speech-bubble').click();
  await expect(page.locator('.ship-talk')).toHaveText('Talk to the ship');
  await expect(page.locator('.case-count')).toHaveText('2');
});

test('a failed combination gets its own remark, then a different one each time', async ({ page }) => {
  await page.goto('/?encounter=ranke-handover&lang=de');
  await page.locator('.talk-target').click();
  await page.locator('.scene-dialogue .speech-bubble').click();
  await page.locator('.choices button').first().click();
  await page.locator('.scene-dialogue .speech-bubble').click();
  await page.locator('.handover-continue').click();
  await expect(page.locator('.case-count')).toHaveText('2');

  await toolCase(page).click();
  const { pairs, retry } = refs.case;
  for (const id of [pairs['monocle:lantern-bloom'], ...retry, retry[0]]) {
    await caseItem(page, 'Monokel').click();
    await caseItem(page, 'Laternenblüte').click();
    await expect(page.locator('.case-pip')).toContainText(said(id, 'de'));
    await expect(page.locator('.case-item')).toHaveCount(2);
  }
  await page.keyboard.press('Escape');

  // Ranke, by touch or mouse the same button. Letting go of the item removes it.
  await hold(page, 'Laternenblüte', 'Zur Szene');
  await page.getByRole('button', { name: 'Ranke: Laternenblüte zeigen' }).click();
  await expect(page.locator('.glimmer-subs')).toContainText(said(refs.shown.ranke['lantern-bloom'][0], 'de'));
  await expect(page.locator('.show-target')).toHaveCount(0);
});
