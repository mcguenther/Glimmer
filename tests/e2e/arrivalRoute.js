import { expect } from '@playwright/test';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { cell } from '../../tools/playtest-p1/arrival.js';

const { fixture } = loadFixture();

/** A click anywhere sends the item into the case, once it waits in the middle. */
async function confirmHandover(flight, input) {
  await expect(flight).toHaveAttribute('data-phase', 'waiting');
  await flight[input]();
}

export async function finishArrivalLines(page, stage, input = 'click') {
  for (const id of fixture.arrival.sequences[stage]) {
    const bubble = page.locator(`.scene-dialogue[data-line="${id}"] .speech-bubble`);
    await expect(bubble).toBeVisible();
    await bubble[input]();
    await expect(bubble).toHaveCount(0);
    if (id === fixture.arrival.sequences.found[0]) await confirmHandover(page.locator('.handover-flight'), input);
  }
}

/** Hear a story beat of the lower deck to its end, including the items it hands over. */
export async function finishStory(page, event, input = 'click') {
  const { lines, grants = [], interludes = {} } = fixture.lowerDeck.events[event];
  for (const id of lines) {
    if (interludes[id] === 'signal') {
      const signal = page.locator('.signal-exchange');
      await expect(signal).toBeVisible();
      // A click skips song and reply, but not one that still belongs to the line before.
      await page.waitForTimeout(800);
      await signal[input]();
    }
    const card = page.locator(`.scene-dialogue[data-line="${id}"] .speech-bubble`);
    await expect(card).toBeVisible();
    await card[input]();
    await expect(card).toHaveCount(0);
    if (!grants.some(({ afterLineId }) => afterLineId === id)) continue;
    await confirmHandover(page.locator('.handover-flight[data-kind="dialogue"]'), input);
    await expect(page.locator('.handover-flight')).toHaveCount(0);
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
