import { expect, test } from '@playwright/test';
import { searchReward } from './playthroughRoute.js';
import { toolCase, clickItem, start, enter, leave } from './p1Helpers.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

test('kept finds wait in order and fly into the actual case only after separate confirmations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await start(page, 'Start fresh');
  await enter(page, 'Cabinet of Curiosities');
  const reward = searchReward(page);
  await clickItem(page, 'monocle', false, false);
  await expect(page.locator('.glimmer-flyer')).toBeVisible();
  await expect(reward).toHaveCount(0);
  await expect(page.locator('.case-count')).toHaveText('0');
  await clickItem(page, 'tuning-fork');
  await clickItem(page, 'quill', false, false);

  const continueButton = reward.locator('.handover-continue');
  await expect(reward).toHaveAttribute('data-phase', 'approaching');
  const overlay = await reward.boundingBox();
  await page.mouse.move(overlay.x + overlay.width * .2, overlay.y + overlay.height * .45);
  await page.mouse.down();
  await expect(reward).toHaveAttribute('data-phase', 'waiting');
  await page.mouse.up();
  await expect(reward).toHaveAttribute('data-phase', 'waiting');
  await expect(reward.locator('.handover-caption span')).toHaveText('For the tool case');
  // No button to look at: the one for keyboard and screen reader takes no room.
  expect((await continueButton.boundingBox()).width).toBeLessThanOrEqual(1);
  await expect(page.locator('.case-count')).toHaveText('0');
  expect(await page.evaluate(() => {
    const key = Object.keys(localStorage).find(key => key.startsWith('glimmer:preview:'));
    return JSON.parse(localStorage.getItem(key)).save.inventory.map(({ id }) => id);
  })).toEqual(['tuning-fork', 'monocle']);

  await page.locator('.switches button').first().click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(reward).toHaveAttribute('data-phase', 'waiting');
  await expect(page.locator('.bar-slot[inert] .tool-case')).toBeVisible();
  for (const [index, id] of ['tuning-fork', 'monocle'].entries()) {
    await expect(reward).toHaveAttribute('data-item', id);
    await expect(reward).toHaveAttribute('data-phase', 'waiting');
    await expect(page.locator('.case-count')).toHaveText(String(index));
    await expect(reward.locator('.handover-caption strong')).toHaveText(index ? 'Monocle' : 'Silver tuning fork');
    if (index) await reward.click();
    else await continueButton.press('Space');
    await expect(reward).toHaveAttribute('data-phase', 'landing');
    const distance = await reward.locator('.handover-item').evaluate(element => {
      const flight = element.getAnimations().at(-1);
      flight.pause();
      flight.currentTime = flight.effect.getTiming().duration - .01;
      const item = element.getBoundingClientRect();
      const caseOpening = document.querySelector('.case-cavity').getBoundingClientRect();
      flight.play();
      return Math.hypot(
        item.x + item.width / 2 - caseOpening.x - caseOpening.width / 2,
        item.y + item.height / 2 - caseOpening.y - caseOpening.height / 2,
      );
    });
    expect(distance).toBeLessThan(1);
  }
  await expect(reward).toHaveCount(0);
  await expect(page.locator('.glimmer-subs')).toContainText('There’s the tuning fork');
  await leave(page);
  await toolCase(page).click();
  await page.locator('.case-item').filter({ hasText: 'Monocle' }).press('Enter');
  await expect(toolCase(page)).toHaveClass(/has-selection/);
  await page.getByRole('button', { name: /Put back · Monocle/ }).click();
  await expect(toolCase(page)).not.toHaveClass(/has-selection/);
  await expect(page.locator('.case-count')).toHaveText('2');
});

test('a pending search reward survives a reload; case and bar stay compact and centered at any size', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 850 });
  await page.goto('/');
  await start(page, 'Start fresh');
  await enter(page, 'Cabinet of Curiosities');
  await clickItem(page, 'monocle');
  await clickItem(page, 'tuning-fork');
  await clickItem(page, 'quill', false, false);
  await expect(searchReward(page)).toHaveAttribute('data-phase', 'waiting');
  await expect(page.locator('.case-count')).toHaveText('0');
  await searchReward(page).locator('.handover-continue').focus();
  await page.keyboard.down('Enter');
  await expect(searchReward(page)).toHaveAttribute('data-item', 'monocle');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(searchReward(page)).toHaveAttribute('data-phase', 'waiting');
  await expect(page.locator('.case-count')).toHaveText('1');
  await page.reload();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(searchReward(page)).toHaveCount(0);
  await expect(page.locator('.case-count')).toHaveText('2');

  // Repeated visits and resizes: the case keeps its size and balance, the bar stays low.
  for (const [width, height] of [[960, 850], [1280, 720], [1024, 768]]) {
    await leave(page);
    await page.setViewportSize({ width, height });
    await enter(page, 'Cabinet of Curiosities');
    const bar = page.locator('.glimmer-bar');
    expect((await bar.boundingBox()).height).toBeLessThanOrEqual(124);
    for (const control of await bar.locator('.guide, .finds, .leave-area, .tool-case').all()) {
      expect(await control.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    }
    await expect(toolCase(page)).toHaveCSS('width', '96px');
    await expect(toolCase(page)).toHaveCSS('height', '104px');
    const gaps = await toolCase(page).evaluate((button) => {
      const bounds = button.getBoundingClientRect();
      const top = button.querySelector('.case-handle').getBoundingClientRect().top - bounds.top;
      const bottom = bounds.bottom - button.querySelector('.case-caption').getBoundingClientRect().bottom;
      return { top, bottom, height: bounds.height };
    });
    expect(Math.abs(gaps.top - gaps.bottom)).toBeLessThan(10);
    expect(gaps.top).toBeLessThan(gaps.height * .25);
  }
});
