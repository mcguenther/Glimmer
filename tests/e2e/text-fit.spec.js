import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { openRoom, saveAt, inside } from './helpers.js';

// 16:9, wide, 16:10 and 4:3, in German (the longer texts); one English run checks the other language.
const RUNS = [[1366, 768, 'de'], [2560, 1080, 'de'], [1440, 900, 'de'], [1024, 768, 'de'], [1366, 768, 'en']];

/** Every piece of text in `selector` that is cut off or sticks out of the container (except a scrolling list). */
async function clippedTexts(page, selector) {
  return page.locator(selector).evaluate((root) => {
    const box = root.getBoundingClientRect();
    const scroller = root.querySelector('ul');
    const bad = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent.trim();
      if (!text) continue;
      const el = n.parentElement;
      if (!el.offsetParent || getComputedStyle(el).visibility === 'hidden') continue;
      // Items of a scrolling list may be scrolled out of view; they are only checked for being cut or clamped.
      const scrolled = scroller && scroller.contains(el) && (scroller.scrollHeight > scroller.clientHeight + 1 || scroller.scrollWidth > scroller.clientWidth + 1);
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const rect of r.getClientRects()) {
        const out = rect.left < box.left - 1 || rect.right > box.right + 1 || rect.top < box.top - 1 || rect.bottom > box.bottom + 1;
        if (out && !scrolled) { bad.push(text); break; }
      }
      const cs = getComputedStyle(el);
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible') bad.push(`${text} (cut)`);
      if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 1) bad.push(`${text} (clamped)`);
      if (parseFloat(cs.fontSize) < 11.5) bad.push(`${text} (font ${cs.fontSize})`);
    }
    return bad;
  });
}

const helperLines = (lang) => {
  const h = JSON.parse(fs.readFileSync('public/missions/small-misunderstanding/text/story.json', 'utf8')).helper;
  return [...h.idle, ...h.hint.flat(), ...h.found].map((bark) => bark[lang]).sort((a, b) => b.length - a.length)[0];
};
const LONGEST_BARK = { de: helperLines('de'), en: helperLines('en') };

/** The fullest bar of the mission: three inventory items carried, and a hint for the longest names. */
const FULL = saveAt(3, {
  inventory: [{ room: 'cabinet', id: 'tuning-fork' }, { room: 'arboretum', id: 'lantern-bloom' }, { room: 'workshop', id: 'door-shim' }],
  consumed: [{ room: 'cabinet', id: 'lodestone', by: 'arboretum' }],
  used: { arboretum: ['floating-cluster'] },
});

for (const [w, h, lang] of RUNS) {
  test(`no cut-off text in the room bar at ${w}x${h} (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await openRoom(page, saveAt(0, { found: { cabinet: ['quill'] } }), lang);
    expect(await clippedTexts(page, '.glimmer-bar')).toEqual([]);
    // With a hint the helper names the item it looks for.
    await page.locator('.glimmer-charge').click();
    await page.waitForTimeout(150);
    // Barks are picked at random: measure with the longest one.
    await page.locator('[data-bark]').evaluate((el, t) => { el.textContent = t; }, LONGEST_BARK[lang]);
    expect(await clippedTexts(page, '.glimmer-bar')).toEqual([]);
    // A full inventory: every slot and label inside the bar and clickable.
    await openRoom(page, FULL, lang);
    expect(await clippedTexts(page, '.glimmer-bar')).toEqual([]);
    const bar = await page.locator('.glimmer-bar').boundingBox();
    for (const slot of await page.locator('.glimmer-bar li button[aria-pressed]').filter({ has: page.locator('img') }).all()) {
      const b = await slot.boundingBox();
      expect(inside(bar, b)).toBe(true);
      const hit = await slot.evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
      expect(hit).toBe(true);
      expect(inside(b, await slot.locator('img').boundingBox()), 'icon inside its slot').toBe(true);
    }
  });
}

test('a long German item name wraps inside the sidebar with fallback fonts', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.route('https://fonts.bunny.net/**', (route) => route.abort());
  await openRoom(page, FULL, 'de');
  await page.evaluate(() => document.fonts.ready);

  const name = page.locator('.glimmer-bar .overflow-y-auto').getByText('Zerknüllter Entwurf Nr. 12', { exact: true });
  await expect(name).toHaveCSS('-webkit-line-clamp', 'none');
  const { lineCount, allInside } = await name.evaluate((label) => {
    const text = document.createRange();
    text.selectNodeContents(label);
    const lines = [...text.getClientRects()];
    const { top, right, bottom, left } = label.closest('button').getBoundingClientRect();
    const allInside = lines.every((line) => line.top >= top - 1 && line.right <= right + 1 && line.bottom <= bottom + 1 && line.left >= left - 1);
    return { lineCount: lines.length, allInside };
  });
  expect(lineCount).toBeGreaterThan(1);
  expect(allInside).toBe(true);
});

test('no cut-off text on the mission map', async ({ page }) => {
  for (const [w, h] of [[1366, 768], [2560, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/de/');
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ version: 1, missionId: 'small-misunderstanding', room: 2, found: { cabinet: ['quill'] }, inventory: [], consumed: [], shards: [], seenScenes: ['intro'], used: {}, minigames: [] })), 'glimmer:save:small-misunderstanding');
    await page.goto('/spielen/eigentlich-nur-ein-kleines-missverstaendnis/');
    await page.getByRole('button', { name: 'Weiterspielen' }).first().waitFor();
    expect(await clippedTexts(page, '.glimmer-stage')).toEqual([]);
  }
});
