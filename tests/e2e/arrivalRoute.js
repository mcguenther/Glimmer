import { expect } from '@playwright/test';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { cell } from '../../tools/playtest-p1/arrival.js';

const { fixture } = loadFixture();

export async function finishArrivalLines(page, stage, input = 'click') {
  for (const id of fixture.arrival.sequences[stage]) {
    const bubble = page.locator(`.scene-dialogue[data-line="${id}"] .speech-bubble`);
    await expect(bubble).toBeVisible();
    await bubble[input]();
    await expect(bubble).toHaveCount(0);
  }
}

export async function findArrivalTools(page, input = 'click') {
  for (const tool of fixture.arrival.tools) await page.locator(`[data-tool="${tool.id}"]`)[input]();
}

export async function selectScannerCell(page, lang = 'en', input = 'click') {
  await page.locator('.tool-case')[input]();
  await page.locator('.case-item').filter({ hasText: fixture.texts[lang].items[cell] })[input]();
  await page.getByRole('button', { name: fixture.ui[lang].toScene, exact: true })[input]();
}

export async function reachLowerCorridor(page, lang = 'en', input = 'click') {
  await finishArrivalLines(page, 'intro', input);
  await findArrivalTools(page, input);
  await finishArrivalLines(page, 'found', input);
  await selectScannerCell(page, lang, input);
  await page.locator('.pip-companion')[input]();
  await finishArrivalLines(page, 'registered', input);
  await page.locator('.inner-hatch')[input]();
  await finishArrivalLines(page, 'welcome', input);
}
