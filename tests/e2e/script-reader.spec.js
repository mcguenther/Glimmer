import { readFile, readdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { readDialogueJson } from '../../tools/playtest-p1/readDialogueJson.js';
import { createReader, traceSource } from '../../tools/script-reader/reader.js';

const { fixture } = loadFixture();
const reader = createReader(fixture, readDialogueJson(new URL('../../' + traceSource, import.meta.url)));
const run = reader.events.filter(event => event.type === 'dialogue');
const last = run.at(-1);
const origin = 'http://localhost:4402';
const sentinels = {
  [`glimmer:save:${fixture.mission.id}`]: 'save sentinel',
  'glimmer:settings': '{"muted":false}',
  'glimmer:lang': 'en',
};

test('presents the entire catalogue in German and English without scripts', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 820, height: 615 } });
  try {
    const page = await context.newPage();
    await page.goto(origin);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    for (const lang of ['de', 'en']) {
      const occurrences = page.locator('#run [data-line-id]');
      const other = page.locator('#other-dialogue [data-line-id]');
      await expect(occurrences.locator('.words')).toHaveText(run.map(event => event.text[lang]));
      await expect(other.locator('.words')).toHaveText(reader.other.map(line => line.text[lang]));
      const ids = elements => elements.map(element => element.dataset.lineId);
      expect(await occurrences.evaluateAll(ids)).toEqual(run.map(event => event.lineId));
      expect(await other.evaluateAll(ids)).toEqual(reader.other.map(line => line.id));
      for (const key of ['run', 'other', 'total']) {
        await expect(page.locator(`[data-count="${key}"]`)).toHaveText(String(
          { run: reader.inRun, other: reader.other.length, total: reader.total }[key],
        ));
      }

      await expect(page.locator('script')).toHaveCount(0);
      await expect(other.filter({ has: page.locator('.triggers li') })).toHaveCount(reader.other.length);
      const first = occurrences.first();
      await first.locator('summary').focus();
      await page.keyboard.press('Enter');
      await expect(first.getByText(run[0].line.source[lang], { exact: true })).toBeVisible();

      // The selected language needs no route changes or expansion to search either section.
      for (const text of [last.text[lang], reader.other.at(-1).text[lang]]) {
        const match = await page.evaluate(query => {
          getSelection().collapse(document.body, 0);
          return window.find(query);
        }, text);
        expect(match).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(820);

      if (lang === 'de') {
        await page.getByRole('link', { name: 'English' }).click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      }
    }
  } finally {
    await context.close();
  }
});

test('shows the opening line on desktop without scrolling', async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(viewport);
    await page.goto(origin);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('#run .words').first()).toBeInViewport({ ratio: 1 });
  }
});

test('ignores normal Glimmer storage and installs no service worker', async ({ page }) => {
  await page.goto(origin);
  await page.evaluate(values => {
    for (const [key, value] of Object.entries(values)) {
      localStorage.setItem(key, value);
      sessionStorage.setItem(key, value);
    }
  }, sentinels);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('link', { name: 'Deutsch' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  expect(await page.evaluate(() => ({
    local: Object.fromEntries(Object.entries(localStorage)),
    session: Object.fromEntries(Object.entries(sessionStorage)),
    controlled: Boolean(navigator.serviceWorker.controller),
  }))).toEqual({ local: sentinels, session: sentinels, controlled: false });
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});

test('reader pages, assets and trace stay out of the production build', async ({ request }) => {
  for (const route of ['/script-reader/', '/tools/script-reader/', '/en.html']) {
    expect((await request.get(route)).status()).toBe(404);
  }
  const prod = new URL('../../dist/', import.meta.url);
  const files = await readdir(prod, { recursive: true });
  expect(files.filter(path => /reader|validatedPlaythrough/.test(path))).toEqual([]);
  const output = files.filter(path => /\.(html|js|xml|webmanifest)$/.test(path));
  expect(output).toEqual(expect.arrayContaining(['sw.js', 'sitemap-index.xml']));
  for (const path of output) {
    const contents = await readFile(new URL(path, prod), 'utf8');
    expect(contents, path).not.toMatch(/script-reader|validatedPlaythrough|id="other-dialogue"/);
  }
});
