import { expect, test } from './previewTest.js';
import { readingTimeMs } from '../../src/engine/subtitles.js';
import { dialogues, overlay, replies, speech, card, goto, reload, tick } from './dialogueHelpers.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

/** Track which audio elements are playing, at which volume. */
async function watchAudio(page) {
  await page.addInitScript(() => {
    window.__voices = [];
    const { play, pause } = HTMLMediaElement.prototype;
    const playing = new Set();
    window.__playing = () => [...playing].filter(el => !el.paused && !el.ended && el.src.includes('/voice/')).map(el => el.src.split('/').pop());
    // Only playback the browser actually started counts.
    window.__ended = {};
    window.__choicesAt = [];
    new MutationObserver(() => {
      const shown = Boolean(document.querySelector('.scene-dialogue .choices'));
      if (shown && !window.__shown) window.__choicesAt.push(performance.now());
      window.__shown = shown;
    }).observe(document, { subtree: true, childList: true });
    HTMLMediaElement.prototype.play = function (...args) {
      this.addEventListener('ended', () => { window.__ended[this.src.split('/').pop()] = performance.now(); }, { once: true });
      return play.apply(this, args).then((result) => {
        playing.add(this);
        if (this.src.includes('/voice/')) window.__voices.push([this.src.split('/').pop(), this.volume]);
        return result;
      });
    };
    HTMLMediaElement.prototype.pause = function (...args) { playing.delete(this); return pause.apply(this, args); };
  });
}
const playing = (page) => page.evaluate(() => window.__playing());

test('reused lines keep their recorded voice, follow on after it, and new lines stay silent', async ({ page }) => {
  await watchAudio(page);
  await page.goto('/?encounter=core&lang=en');
  const core = dialogues.core.nodes;
  // Addressing the crystal is the gesture that lets the recordings play.
  await page.locator('.talk-place').click();
  await expect(card(page)).toHaveAttribute('data-voice', 'core-enter.ship-warming');
  await expect.poll(() => playing(page)).toEqual(['core-enter.ship-warming.mp3']);
  // The next line replaces the previous recording once it has been spoken; nothing plays underneath.
  await expect(card(page)).toHaveAttribute('data-voice', 'core-enter.voice-look', { timeout: 15000 });
  await expect.poll(() => playing(page)).toEqual(['core-enter.voice-look.mp3']);
  await expect(card(page)).toHaveAttribute('data-voice', 'core-enter.pip-hum', { timeout: 15000 });
  await expect(replies(page)).toHaveCount(3, { timeout: 15000 });
  // The replies follow the end of the recording without an extra pause.
  await expect.poll(() => page.evaluate(() => window.__ended['core-enter.pip-hum.mp3'] ?? null), { timeout: 5000 }).not.toBeNull();
  const [ended, shown] = await page.evaluate(() => [window.__ended['core-enter.pip-hum.mp3'], window.__choicesAt[0]]);
  expect(shown - ended).toBeLessThan(400);
  await page.keyboard.press('2');
  await expect(speech(page)).toHaveText(core.hum.choices[1].response.en);
  await expect(card(page)).not.toHaveAttribute('data-voice');
  await expect.poll(() => playing(page)).toEqual([]);
  await expect(speech(page)).toHaveText(core.end.line.en, { timeout: 15000 });
  await expect(replies(page)).toHaveCount(1, { timeout: 15000 });
  await replies(page).click();
  await expect(overlay(page)).toHaveCount(0);
  expect(await playing(page)).toEqual([]);
  expect((await page.evaluate(() => window.__voices)).map(([name]) => name)).toEqual([
    'core-enter.ship-warming.mp3', 'core-enter.voice-look.mp3', 'core-enter.pip-hum.mp3',
  ]);
});

test.describe('with the word reveal', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('replies appear the moment a line has fully revealed, never earlier and without extra wait', async ({ page }) => {
    await page.clock.install();
    const pip = dialogues['deck-pip'];
    await goto(page, '/?encounter=deck-pip&lang=en');
    await page.evaluate(() => localStorage.clear());
    await reload(page);
    const unlit = () => page.locator('.scene-dialogue .glimmer-subs span:not(.on)').count();
    /** The reveal of an unrecorded line ends after (words - 1) steps of at most 190 ms. */
    const revealMs = (text) => {
      const words = text.split(/\s+/).filter(Boolean).length;
      return Math.ceil(Math.min(190, readingTimeMs(text) * .65 / words) * (words - 1));
    };
    const expectHandover = async (text) => {
      await expect(speech(page)).toHaveText(text);
      await page.clock.runFor(revealMs(text) - 40);
      await expect(replies(page)).toHaveCount(0);
      expect(await unlit()).toBeGreaterThan(0);
      await page.clock.runFor(60);
      await expect(replies(page).first()).toBeVisible();
      expect(await unlit()).toBe(0);
      await page.clock.runFor(400);
    };
    await tick(page);
    await page.locator('.talk-companion').click();
    await expectHandover(pip.nodes.telescope.line.en);
    // An answer that loops back to the question hands over the same way.
    await page.keyboard.press('1');
    await expectHandover(pip.nodes.telescope.choices[0].response.en);
    await replies(page).last().click();
    // So does the short greeting.
    await tick(page);
    await page.locator('.talk-companion').click();
    await expectHandover(pip.again.en);
  });

  test('the box with the chosen reply stays and only grows when the next replies appear', async ({ page }) => {
    await page.goto('/?encounter=door&lang=de');
    await page.locator('.talk').click();
    const panel = page.locator('.reply-panel');
    await card(page).click(); // Skip to the replies.
    await expect(replies(page)).toHaveCount(5);
    await panel.evaluate((el) => { el.dataset.same = 'yes'; });
    // This reply leads through an answer and the next question before there are replies again.
    await replies(page).first().click();
    await expect(page.locator('.spoken-choice')).toBeVisible();
    await page.waitForTimeout(400);
    await page.evaluate(() => {
      window.__heights = [];
      const measure = () => {
        window.__heights.push(document.querySelector('.reply-panel')?.offsetHeight ?? 0);
        requestAnimationFrame(measure);
      };
      measure();
    });
    await card(page).click();
    await expect(speech(page)).toHaveText(dialogues.door.nodes.host.line.de);
    await expect(page.locator('.spoken-choice')).toBeVisible();
    await card(page).click();
    await expect(replies(page).first()).toBeVisible();
    await page.waitForTimeout(400);
    await expect(panel).toHaveAttribute('data-same', 'yes');
    const heights = await page.evaluate(() => window.__heights);
    expect(heights.at(-1)).toBeGreaterThan(heights[0] * 2);
    // Never smaller than before, and not in one jump.
    for (const [i, height] of heights.entries()) if (i) expect(height).toBeGreaterThanOrEqual(heights[i - 1]);
    expect(new Set(heights).size).toBeGreaterThan(3);
  });

  test('missing recordings still bring the replies on time, never early', async ({ page }) => {
    // Recordings that fail to load fall back to reading time.
    await page.route('**/audio/voice/**', route => route.abort());
    await page.goto('/?encounter=core&lang=de');
    await page.locator('.talk-place').click();
    await expect(speech(page)).toHaveText('Es wärmt sich noch auf. Wie alles hier drin.');
    await expect(replies(page)).toHaveCount(0);
    await page.waitForTimeout(1000);
    await expect(replies(page)).toHaveCount(0);
    await expect(card(page)).not.toHaveAttribute('data-voice');
    await expect(card(page)).toHaveAttribute('data-speaker', 'small-voice', { timeout: 15000 });
    await expect(replies(page)).toHaveCount(3, { timeout: 20000 });
    await expect(speech(page)).toHaveText('Dein Summen ist schief, Schiff. Das ist es sonst nie.');
  });
});
