import { expect, test } from '@playwright/test';
import { doorDialogue, doorUi } from '../../tools/playtest-p1/doorDialogue.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const { unnoticed, host, open } = doorDialogue.nodes;
const replies = (page) => page.locator('.choices button');
const speech = (page) => page.locator('.spoken-line');
const doorway = (page) => page.locator('.speaking-door');
const continueButton = (page, lang) => page.getByRole('button', { name: doorUi[lang].continue });

async function expectPrompt(page, node, lang) {
  await expect(speech(page)).toContainText(node.line[lang]);
  await expect(replies(page)).toHaveCount(4);
  for (const [index, choice] of node.choices.entries()) {
    const reply = replies(page).nth(index);
    await expect(reply.locator('.choice-number')).toHaveText(String(index + 1));
    await expect(reply).toContainText(choice.label[lang]);
  }
}

async function expectResponse(page, choice, lang) {
  await expect(replies(page)).toHaveCount(0);
  await expect(speech(page)).toContainText(choice.response[lang]);
  await expect(page.locator('.spoken-choice')).toContainText(choice.label[lang]);
  await expect(doorway(page)).not.toHaveClass(/is-open/);
}

test('every helpful pair opens the same door after its own two reactions', async ({ page }) => {
  await page.goto('/?encounter=door&lang=en');
  const restart = page.getByRole('button', { name: doorUi.en.replay });
  await page.getByRole('button', { name: doorUi.en.talk, exact: true }).click();

  for (const first of [1, 3, 4]) {
    for (const second of [1, 2, 4]) {
      await expectPrompt(page, unnoticed, 'en');
      await replies(page).nth(first - 1).click();
      await expectResponse(page, unnoticed.choices[first - 1], 'en');
      await continueButton(page, 'en').click();
      await expectPrompt(page, host, 'en');

      await page.keyboard.press(String(second));
      await expectResponse(page, host.choices[second - 1], 'en');
      await continueButton(page, 'en').click();
      await expect(speech(page)).toContainText(open.line.en);
      await expect(doorway(page)).toHaveClass(/is-open/);
      await expect(page.locator('.open-passage')).toHaveCSS('clip-path', 'inset(0px)');
      await expect(replies(page)).toHaveCount(0);
      await restart.click();
      await expect(doorway(page)).not.toHaveClass(/is-open/);
    }
  }
});

test('both jokes can loop repeatedly, with held digits and double clicks taking one action', async ({ page }) => {
  await page.goto('/?encounter=door&lang=en');
  await page.keyboard.press('2');
  await expect(replies(page)).toHaveCount(0);
  await page.getByRole('button', { name: doorUi.en.talk, exact: true }).click();
  await page.keyboard.press('5');
  await page.keyboard.press('Shift+2');
  await expectPrompt(page, unnoticed, 'en');

  await page.keyboard.down('2');
  await expectResponse(page, unnoticed.choices[1], 'en');
  await page.keyboard.press('4');
  await expectResponse(page, unnoticed.choices[1], 'en');
  await continueButton(page, 'en').click();
  await page.keyboard.down('2');
  await expectPrompt(page, unnoticed, 'en');
  await page.keyboard.up('2');

  await replies(page).nth(1).dblclick();
  await expectResponse(page, unnoticed.choices[1], 'en');
  await continueButton(page, 'en').click();
  await expectPrompt(page, unnoticed, 'en');
  await page.keyboard.press('3');
  await continueButton(page, 'en').click();

  for (let attempt = 0; attempt < 2; attempt++) {
    await expectPrompt(page, host, 'en');
    await page.keyboard.press('3');
    await expectResponse(page, host.choices[2], 'en');
    await continueButton(page, 'en').click();
  }
  await expectPrompt(page, host, 'en');
  await page.keyboard.press('1');
  await continueButton(page, 'en').click();
  await page.keyboard.press('4');
  await expect(speech(page)).toContainText(open.line.en);
});

test.describe('landscape touch', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('the German menu launches a readable touch encounter with disposable state', async ({ page }) => {
    await page.goto('/');
    await page.locator('#playtest-language').selectOption('de');
    const storage = {
      'glimmer:save:small-misunderstanding': 'save sentinel',
      'glimmer:settings': 'settings sentinel',
      'glimmer:lang': 'en',
      'glimmer:preview:door-test-sentinel': 'preview sentinel',
    };
    await page.evaluate((entries) => {
      for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, storage);
    const audio = [];
    page.on('request', (request) => { if (request.url().includes('/audio/')) audio.push(request.url()); });

    await page.getByRole('link', { name: doorUi.de.title }).tap();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await page.getByRole('button', { name: doorUi.de.talk }).tap();
    await expectPrompt(page, unnoticed, 'de');
    for (const size of [{ width: 1280, height: 720 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
      await page.setViewportSize(size);
      await expect(page.locator('.passage')).toBeInViewport({ ratio: 1 });
      for (const button of await replies(page).all()) {
        await expect(button).toBeInViewport({ ratio: 1 });
        expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
      }
    }

    await replies(page).nth(3).tap();
    await expectResponse(page, unnoticed.choices[3], 'de');
    await continueButton(page, 'de').tap();
    await expectPrompt(page, host, 'de');
    await replies(page).nth(1).tap();
    await expectResponse(page, host.choices[1], 'de');
    await continueButton(page, 'de').tap();
    await expect(speech(page)).toContainText(open.line.de);
    await expect(page.getByText(doorUi.de.opened)).toBeVisible();

    await page.reload();
    await expect(replies(page)).toHaveCount(0);
    await expect(doorway(page)).not.toHaveClass(/is-open/);
    expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)))).toEqual(storage);
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
    expect(audio).toEqual([]);

    await page.getByRole('link', { name: doorUi.de.back }).tap();
    await expect(page.getByRole('button', { name: 'Start fresh' })).toBeVisible();
  });
});
