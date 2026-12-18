import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { dialogueLines, dialogues, dialogueUi } from '../../tools/playtest-p1/dialogues.js';
import { guidance } from '../../tools/playtest-p1/guidance.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const { unnoticed, host, open } = dialogues.door.nodes;
const overlay = (page) => page.locator('.scene-dialogue');
const replies = (page) => page.locator('.scene-dialogue .choices button');
const speech = (page) => page.locator('.scene-dialogue .spoken-line');
const bubble = (page) => page.locator('.scene-dialogue .speech-bubble');
const doorway = (page) => page.locator('.speaking-door');
const continueButton = (page, lang = 'en') => page.getByRole('button', { name: dialogueUi[lang].continue });
const closeButton = (page, lang = 'en') => page.getByRole('button', { name: dialogueUi[lang].close });
const barControls = (page) => page.locator('.switches button, .instrument-panel > .pip-help, .tool-case, .location-control');
const rects = (locator) => locator.evaluateAll(nodes => nodes.map(el => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return [x, y, width, height].map(Math.round);
}));

async function expectPrompt(page, node, lang) {
  await expect(speech(page)).toContainText(node.line[lang]);
  await expect(replies(page)).toHaveCount(node.choices.length);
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
}

/** Bubble on top, replies low over the scene with space above the bar; nothing overlaps. */
async function expectLayout(page) {
  // A resize settles over a frame or two; check the layout once it has.
  await expect(async () => checkLayout(page)).toPass({ timeout: 5000 });
}

async function checkLayout(page) {
  const scene = await page.locator('.scene-dialogue').boundingBox();
  const top = await bubble(page).boundingBox();
  const panel = await page.locator('.reply-panel').boundingBox();
  const bar = await page.locator('.instrument-panel').boundingBox();
  expect(top.y + top.height).toBeLessThan(panel.y);
  expect(top.y).toBeGreaterThanOrEqual(scene.y);
  expect(top.y).toBeLessThan(scene.y + scene.height * .2);
  expect(panel.y + panel.height).toBeLessThanOrEqual(bar.y - 8);
  expect(panel.y + panel.height).toBeGreaterThan(scene.y + scene.height * .85);
  expect(Math.abs(panel.x + panel.width / 2 - (scene.x + scene.width / 2))).toBeLessThan(2);
  for (const reply of await replies(page).all()) {
    await expect(reply).toBeInViewport({ ratio: 1, timeout: 500 });
    expect((await reply.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
}

test('every helpful pair opens the same door after its own two reactions', async ({ page }) => {
  await page.goto('/?encounter=door&lang=en');
  const restart = page.getByRole('button', { name: dialogueUi.en.replay });
  await page.getByRole('button', { name: dialogueUi.en.talk, exact: true }).click();

  for (const first of [1, 3, 4]) {
    for (const second of [1, 2, 4]) {
      await expectPrompt(page, unnoticed, 'en');
      await expect(bubble(page)).toHaveClass(/local/);
      await expect(bubble(page)).toContainText('Threshold');
      await expect(page.locator('.speech-pointer polygon')).toHaveCount(1);
      await replies(page).nth(first - 1).click();
      await expectResponse(page, unnoticed.choices[first - 1], 'en');
      await expect(doorway(page)).not.toHaveClass(/is-open/);
      await continueButton(page).click();
      await expectPrompt(page, host, 'en');

      await page.keyboard.press(String(second));
      await expectResponse(page, host.choices[second - 1], 'en');
      await continueButton(page).click();
      await expect(speech(page)).toContainText(open.line.en);
      await expect(doorway(page)).toHaveClass(/is-open/);
      await expect(page.locator('.open-passage')).toHaveCSS('clip-path', 'inset(0px)');
      await expect(page.getByText(dialogueUi.en.opened)).toBeVisible();
      await expect(replies(page)).toHaveCount(0);
      await restart.click();
      await expect(doorway(page)).not.toHaveClass(/is-open/);
    }
  }
  // After her voluntary opening the doorway leads on, and the conversation stays behind in the corridor.
  await page.keyboard.press('1');
  await continueButton(page).click();
  await page.keyboard.press('1');
  await continueButton(page).click();
  await closeButton(page).click();
  await expect(overlay(page)).toHaveCount(0);
  await expect(doorway(page)).toHaveClass(/is-open/);
  await page.getByRole('button', { name: 'The Core', exact: true }).click();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect(overlay(page)).toHaveCount(0);
});

test('both jokes can loop repeatedly, with held digits and double clicks taking one action', async ({ page }) => {
  await page.goto('/?encounter=door&lang=en');
  await page.keyboard.press('2');
  await expect(replies(page)).toHaveCount(0);
  await page.getByRole('button', { name: dialogueUi.en.talk, exact: true }).click();
  await page.keyboard.press('5');
  await page.keyboard.press('Shift+2');
  await expectPrompt(page, unnoticed, 'en');

  await page.keyboard.down('2');
  await expectResponse(page, unnoticed.choices[1], 'en');
  await page.keyboard.press('4');
  await expectResponse(page, unnoticed.choices[1], 'en');
  await continueButton(page).click();
  await page.keyboard.down('2');
  await expectPrompt(page, unnoticed, 'en');
  await page.keyboard.up('2');

  await replies(page).nth(1).dblclick();
  await expectResponse(page, unnoticed.choices[1], 'en');
  // A double click on Continue moves one line, never through the next choice.
  await continueButton(page).dblclick();
  await expectPrompt(page, unnoticed, 'en');
  await page.keyboard.press('3');
  await continueButton(page).focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');

  for (let attempt = 0; attempt < 2; attempt++) {
    await expectPrompt(page, host, 'en');
    await page.keyboard.press('3');
    await expectResponse(page, host.choices[2], 'en');
    await continueButton(page).click();
  }
  await expectPrompt(page, host, 'en');
  await page.keyboard.press('1');
  await continueButton(page).click();
  await page.keyboard.press('4');
  await expect(speech(page)).toContainText(open.line.en);
});

test.describe('landscape touch', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('the German menu launches readable touch encounters with disposable state', async ({ page }) => {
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
    const voices = [];
    page.on('request', (request) => { if (request.url().includes('/audio/voice/')) voices.push(request.url()); });

    await page.getByRole('link', { name: dialogues.door.title.de }).tap();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await page.getByRole('button', { name: dialogueUi.de.talk }).tap();
    await expectPrompt(page, unnoticed, 'de');
    for (const size of [{ width: 1280, height: 720 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
      await page.setViewportSize(size);
      await expect(page.locator('.passage')).toBeInViewport({ ratio: 1 });
      await expectLayout(page);
    }

    await replies(page).nth(3).tap();
    await expectResponse(page, unnoticed.choices[3], 'de');
    await continueButton(page, 'de').tap();
    await expectPrompt(page, host, 'de');
    await replies(page).nth(1).tap();
    await expectResponse(page, host.choices[1], 'de');
    await continueButton(page, 'de').tap();
    await expect(speech(page)).toContainText(open.line.de);
    await expect(page.getByText(dialogueUi.de.opened)).toBeVisible();

    await page.reload();
    await expect(replies(page)).toHaveCount(0);
    await expect(doorway(page)).not.toHaveClass(/is-open/);

    for (const id of ['deck-ship', 'deck-pip', 'core']) {
      await page.goto(`/?encounter=${id}&lang=de`);
      const { nodes, start } = dialogues[id];
      await expect(speech(page)).toBeVisible();
      if (nodes[start].choices) await expectPrompt(page, nodes[start], 'de');
      await replies(page).first().or(continueButton(page, 'de')).first().tap();
      await expect(overlay(page)).toBeVisible();
    }
    expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)))).toEqual(storage);
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
    // Only the existing lines reused by the Core example may load their recordings; new lines have none.
    expect(voices.filter(url => !dialogueLines().some(id => url.includes(`/audio/voice/de/${id}.`)))).toEqual([]);

    await page.getByRole('link', { name: dialogueUi.de.back }).tap();
    await expect(page.getByRole('button', { name: 'Neu starten' }).or(page.getByRole('button', { name: 'Start fresh' }))).toBeVisible();
  });
});

for (const lang of ['en', 'de']) {
  test(`Ship, Pip and the small voice share one presentation in two rooms (${lang})`, async ({ page }) => {
    const deck = dialogues['deck-ship'];
    await page.goto(`/?encounter=deck-ship&lang=${lang}`);
    await expectPrompt(page, deck.nodes.chairs, lang);
    // Ship: named warm intercom card with its signal icon and no pointer.
    await expect(bubble(page)).toHaveClass(/intercom/);
    await expect(bubble(page).locator('.speaker-name')).toContainText(lang === 'de' ? 'Das Schiff' : 'The Ship');
    await expect(bubble(page).locator('svg.signal')).toBeVisible();
    await expect(page.locator('.speech-pointer polygon')).toHaveCount(0);
    await expectLayout(page);
    await page.keyboard.press('1');
    await continueButton(page, lang).click();
    // The small voice without a local anchor: muted card, own name, no pointer.
    await expect(bubble(page)).toHaveClass(/muted/);
    await expect(bubble(page)).toContainText(lang === 'de' ? 'Eine leise Stimme' : 'A Small Voice');
    await expect(bubble(page)).toHaveCSS('font-style', 'italic');
    await expect(page.locator('.speech-pointer polygon')).toHaveCount(0);
    await continueButton(page, lang).click();
    await expect(speech(page)).toContainText(deck.nodes.done.line[lang]);
    await closeButton(page, lang).click();
    await expect(overlay(page)).toHaveCount(0);

    const pip = dialogues['deck-pip'];
    await page.goto(`/?encounter=deck-pip&lang=${lang}`);
    await expectPrompt(page, pip.nodes.telescope, lang);
    await expect(bubble(page)).toHaveClass(/companion/);
    await expect(page.locator('.companion-symbol img')).toHaveAttribute('src', /helper\.svg$/);
    await expect(page.locator('.speech-pointer polygon.companion')).toHaveCount(1);
    await expectLayout(page);

    const core = dialogues.core;
    await page.goto(`/?encounter=core&lang=${lang}`);
    const crystal = page.locator('.speech-pointer polygon');
    await expect(bubble(page)).toHaveClass(/intercom/);
    await expect(speech(page)).toHaveText((lang === 'de' ? 'Es wärmt sich noch auf. Wie alles hier drin.' : 'It is warming up. Like everything in here.'));
    await expect(crystal).toHaveClass(/intercom/);
    await continueButton(page, lang).click();
    await expect(bubble(page)).toHaveClass(/muted/);
    await expect(crystal).toHaveClass(/muted/);
    await continueButton(page, lang).click();
    await expect(bubble(page)).toHaveClass(/companion/);
    await expect(replies(page)).toHaveCount(core.nodes.hum.choices.length);
    await page.keyboard.press('1');
    await expect(bubble(page)).toHaveClass(/intercom/);
    await expect(speech(page)).toHaveText(core.nodes.hum.choices[0].response[lang]);
    // The pointer reaches the crystal: its tip lies inside the anchor box.
    const [tipX, tipY] = (await crystal.getAttribute('points')).split(' ')[2].split(',').map(Number);
    const tip = { x: tipX, y: tipY };
    const scene = await overlay(page).boundingBox();
    const sceneBox = await page.locator('.glimmer-scene').boundingBox();
    const x = (tip.x + scene.x - sceneBox.x) / sceneBox.width * 2752, y = (tip.y + scene.y - sceneBox.y) / sceneBox.height * 1536;
    expect(x > 1230 && x < 1530 && y > 140 && y < 1100).toBe(true);
  });
}

test('the bar and scene keep their layout while a conversation opens, advances, closes and resizes', async ({ page }) => {
  for (const size of [{ width: 1280, height: 720 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(size);
    await page.goto('/?encounter=deck-ship&lang=de');
    await expect(replies(page)).toHaveCount(3);
    const controls = await rects(barControls(page));
    const scene = await rects(page.locator('.glimmer-scene'));
    expect(controls).toHaveLength(5);
    await expectLayout(page);
    await page.keyboard.press('1');
    await expect(rects(barControls(page))).resolves.toEqual(controls);
    await continueButton(page, 'de').click();
    await continueButton(page, 'de').click();
    await expect(rects(barControls(page))).resolves.toEqual(controls);
    await closeButton(page, 'de').click();
    await expect(overlay(page)).toHaveCount(0);
    expect(await rects(barControls(page))).toEqual(controls);
    expect(await rects(page.locator('.glimmer-scene'))).toEqual(scene);
  }
  // The corridor bar stays put through Schwelle's conversation and her opening.
  await page.goto('/?encounter=door&lang=en');
  const hall = await rects(barControls(page));
  expect(hall).toHaveLength(5);
  await page.getByRole('button', { name: dialogueUi.en.talk, exact: true }).click();
  for (const key of ['1', null, '1', null]) {
    if (key) await page.keyboard.press(key);
    else await continueButton(page).click();
    await expect(rects(barControls(page))).resolves.toEqual(hall);
  }
  await closeButton(page).click();
  expect(await rects(barControls(page))).toEqual(hall);
  // Resizing during the choice phase keeps the bubble, pointer and replies inside the scene.
  await page.goto('/?encounter=core&lang=en');
  await continueButton(page).click();
  await continueButton(page).click();
  for (const size of [{ width: 1600, height: 1000 }, { width: 1180, height: 820 }, { width: 1366, height: 768 }]) {
    await page.setViewportSize(size);
    await expectLayout(page);
    const points = await page.locator('.speech-pointer polygon').getAttribute('points');
    const box = await overlay(page).boundingBox();
    for (const pair of points.split(' ')) {
      const [x, y] = pair.split(',').map(Number);
      expect(x >= 0 && x <= box.width && y >= 0 && y <= box.height).toBe(true);
    }
  }
});

test('settings, help, inventory and room changes leave no stale or overlapping dialogue', async ({ page }) => {
  await page.goto('/?encounter=deck-pip&lang=en');
  const pip = dialogues['deck-pip'].nodes.telescope;
  await expectPrompt(page, pip, 'en');
  // The scene below cannot be used while Pip is talking.
  await expect(page.locator('.glimmer-scene')).toHaveJSProperty('inert', true);

  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.locator('.glimmer-dialog[open]')).toBeVisible();
  await expect(overlay(page)).toBeHidden();
  await page.keyboard.press('1');
  await page.keyboard.press('Escape');
  await expect(overlay(page)).toBeVisible();
  await expectPrompt(page, pip, 'en');

  // Pip's ordinary help keeps working beside the conversation.
  await page.locator('.instrument-panel > .pip-help').click();
  const advice = page.locator('.pip-advice[open]');
  await expect(advice).toContainText(guidance.en.dark[0]);
  await expect(overlay(page)).toBeHidden();
  await page.keyboard.press('2');
  await advice.getByRole('button', { name: 'Close' }).click();
  await expectPrompt(page, pip, 'en');

  await page.locator('.tool-case').click();
  await expect(page.locator('.case-dialog[open]')).toBeVisible();
  await expect(overlay(page)).toBeHidden();
  await page.keyboard.press('1');
  await page.keyboard.press('Escape');
  await expectPrompt(page, pip, 'en');

  await page.keyboard.press('2');
  await expectResponse(page, pip.choices[1], 'en');
  await page.locator('.location-control').click();
  await expect(page.locator('.passage')).toBeVisible();
  await expect(overlay(page)).toHaveCount(0);
  await page.locator('.door').filter({ hasText: 'Observation Deck' }).click();
  await expect(page.locator('.glimmer-scene')).toBeVisible();
  await expect(page.locator('.glimmer-scene')).toHaveJSProperty('inert', false);
  await expect(overlay(page)).toHaveCount(0);
  await page.keyboard.press('1');
  await expect(overlay(page)).toHaveCount(0);

  // A new run of the example replaces the old one.
  await page.getByRole('button', { name: dialogueUi.en.replay }).click();
  await expectPrompt(page, pip, 'en');
  await expect(overlay(page)).toHaveCount(1);
});

test('the preview save and resume ignore speaker examples, and production carries none of them', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Start fresh' }).click();
  await expect(page.locator('.passage')).toBeVisible();
  await expect(overlay(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: dialogueUi.en.talk })).toHaveCount(0);
  const saved = await page.evaluate(() => Object.entries(localStorage).filter(([key]) => key.startsWith('glimmer:preview:')));
  expect(saved).toHaveLength(1);

  await page.goto('/?encounter=deck-ship&lang=en');
  await expect(replies(page)).toHaveCount(3);
  await page.keyboard.press('3');
  await continueButton(page).click();
  expect(await page.evaluate(() => Object.entries(localStorage).filter(([key]) => key.startsWith('glimmer:preview:')))).toEqual(saved);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();

  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(html|js|css|json|webmanifest)$/.test(name)) files.push(path);
    }
  };
  walk('dist');
  expect(files.length).toBeGreaterThan(0);
  const markers = ['scene-dialogue', 'speech-bubble', dialogues.door.nodes.open.line.en, dialogues['deck-pip'].nodes.telescope.line.de, 'encounter='];
  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    for (const marker of markers) expect(content.includes(marker), `${file}: ${marker}`).toBe(false);
  }
});

/** Track which audio elements are playing, at which volume. */
async function watchAudio(page) {
  await page.addInitScript(() => {
    window.__voices = [];
    const { play, pause } = HTMLMediaElement.prototype;
    const playing = new Set();
    window.__playing = () => [...playing].filter(el => !el.paused && !el.ended && el.src.includes('/voice/')).map(el => el.src.split('/').pop());
    // Only playback the browser actually started counts (it blocks audio before the first gesture).
    HTMLMediaElement.prototype.play = function (...args) {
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

test('reused lines keep their recorded voice, new lines stay silent and audio never advances', async ({ page }) => {
  await watchAudio(page);
  await page.goto('/?encounter=core&lang=en');
  const core = dialogues.core.nodes;
  await expect(speech(page)).toHaveText('It is warming up. Like everything in here.');
  // Audio is locked until the first gesture; a tap on the line then plays its recording.
  await speech(page).click();
  await expect(bubble(page)).toHaveAttribute('data-voice', 'core-enter.ship-warming');
  await expect.poll(() => playing(page)).toEqual(['core-enter.ship-warming.mp3']);
  await continueButton(page).click();
  // The next line replaces the previous recording; nothing keeps playing underneath.
  await expect(bubble(page)).toHaveAttribute('data-voice', 'core-enter.voice-look');
  await expect.poll(() => playing(page)).toEqual(['core-enter.voice-look.mp3']);
  await continueButton(page).click();
  await expect(bubble(page)).toHaveAttribute('data-voice', 'core-enter.pip-hum');
  await page.keyboard.press('2');
  await expect(speech(page)).toHaveText(core.hum.choices[1].response.en);
  await expect(bubble(page)).not.toHaveAttribute('data-voice');
  await expect.poll(() => playing(page)).toEqual([]);
  // However long a line plays or waits, only explicit input moves on.
  await page.waitForTimeout(4000);
  await expect(page.locator('.spoken-choice')).toContainText(core.hum.choices[1].label.en);
  await continueButton(page).click();
  await closeButton(page).click();
  await expect(overlay(page)).toHaveCount(0);
  expect(await playing(page)).toEqual([]);
  // New lines never request a recording.
  expect((await page.evaluate(() => window.__voices)).map(([name]) => name)).toEqual([
    'core-enter.ship-warming.mp3', 'core-enter.voice-look.mp3', 'core-enter.pip-hum.mp3',
  ]);
});

test('muted play and missing recordings neither block nor advance the conversation', async ({ page }) => {
  await watchAudio(page);
  await page.goto('/?encounter=core&lang=de');
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.locator('.glimmer-dialog[open] input[type=checkbox]').check();
  await page.keyboard.press('Escape');
  await expect(overlay(page)).toBeVisible();
  await speech(page).click();
  await expect.poll(() => page.evaluate(() => window.__voices)).toEqual([['core-enter.ship-warming.mp3', 0]]);
  await page.waitForTimeout(3500);
  await expect(speech(page)).toHaveText('Es wärmt sich noch auf. Wie alles hier drin.');
  await continueButton(page, 'de').click();
  await expect(bubble(page)).toHaveClass(/muted/);

  // A recording that fails to load leaves the text and the controls as they are.
  await page.route('**/audio/voice/**', route => route.abort());
  await page.getByRole('button', { name: dialogueUi.de.replay }).click();
  await speech(page).click();
  await page.waitForTimeout(1500);
  await expect(bubble(page)).not.toHaveAttribute('data-voice');
  await expect(speech(page)).toHaveText('Es wärmt sich noch auf. Wie alles hier drin.');
  await continueButton(page, 'de').click();
  await continueButton(page, 'de').click();
  await expect(speech(page)).toHaveText('Dein Summen ist schief, Schiff. Das ist es sonst nie.');
  await expect(replies(page)).toHaveCount(dialogues.core.nodes.hum.choices.length);
});

/** The real bar component that plays the preview's ordinary timed lines (dev build only). */
const sayTimed = (page, text) => page.evaluate((line) => {
  const bar = document.querySelector('.instrument-panel').__vueParentComponent.parent.proxy;
  window.__timed = window.__timed ?? [];
  bar.say(null, { speaker: 'pip', text: line }, false, () => window.__timed.push(line));
}, text);
const timedDone = (page) => page.evaluate(() => window.__timed ?? []);

test('timed lines wait for a conversation and keep their follow-up, but play as before otherwise', async ({ page }) => {
  await page.goto('/?encounter=deck-pip&lang=en');
  const pip = dialogues['deck-pip'].nodes;
  await expectPrompt(page, pip.telescope, 'en');
  await sayTimed(page, 'First timed line.');
  await sayTimed(page, 'Second timed line.');
  // Nothing appears over the conversation, and no callback runs early.
  await page.waitForTimeout(1500);
  await expect(page.locator('.glimmer-subs')).toHaveCount(0);
  expect(await timedDone(page)).toEqual([]);
  await page.keyboard.press('2');
  await continueButton(page).click();
  await closeButton(page).click();
  await expect(overlay(page)).toHaveCount(0);
  // Both lines then play in order, each followed by its callback.
  await expect(page.locator('.glimmer-subs')).toContainText('First timed line.');
  await expect.poll(() => timedDone(page), { timeout: 10000 }).toEqual(['First timed line.']);
  await expect(page.locator('.glimmer-subs')).toContainText('Second timed line.');
  await expect.poll(() => timedDone(page), { timeout: 10000 }).toEqual(['First timed line.', 'Second timed line.']);
  await expect(page.locator('.glimmer-subs')).toHaveCount(0);

  // Without a conversation a timed line shows at once and a newer one replaces it, as before.
  await sayTimed(page, 'Third timed line.');
  await expect(page.locator('.glimmer-subs')).toContainText('Third timed line.');
  await sayTimed(page, 'Fourth timed line.');
  await expect(page.locator('.glimmer-subs')).toContainText('Fourth timed line.');
  await expect(page.locator('.glimmer-subs')).not.toContainText('Third');

  // A conversation started during a timed line appears once the line and its follow-up are done.
  await page.evaluate(() => document.querySelector('#playtest').__vue_app__._instance.proxy.converse());
  await expect(page.locator('.glimmer-subs')).toContainText('Fourth timed line.');
  await expect(overlay(page)).toHaveCount(0);
  await expect.poll(() => timedDone(page), { timeout: 10000 }).toContain('Fourth timed line.');
  await expectPrompt(page, pip.telescope, 'en');
  await expect(page.locator('.glimmer-subs')).toHaveCount(0);
});
