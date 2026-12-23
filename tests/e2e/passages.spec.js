import { expect, test } from '@playwright/test';
import { readDialogueJson } from '../../tools/playtest-p1/readDialogueJson.js';
import { gameUrl, planPassages, readerUrl } from '../../tools/playtest-p1/passages.js';
import { describeSteps } from '../../tools/playtest-p1/passageText.js';
import { passageVersion } from '../../tools/playtest-p1/passageVersion.js';
import { clickItem, fixture } from './playthroughRoute.js';

const trace = readDialogueJson(new URL('../../tools/playtest-p1/validatedPlaythrough.json', import.meta.url));
const { plans } = planPassages(fixture, trace);
const { refs, lines } = fixture.dialogue;
const { goal, transfer, echo } = fixture;
const version = passageVersion(fixture, trace);
const numberOf = lineId => plans.findIndex(plan => plan.lineId === lineId) + 1;
const url = (number, lang = 'en', v = version) => `${gameUrl}?${new URLSearchParams({ passage: number, v, lang })}`;
const clean = text => text.replace(/\s+/g, ' ').trim();

test.describe.configure({ mode: 'parallel' });
test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });

/** Everything said, written or offered as a reply since the page opened, however briefly. */
async function listen(page) {
  await page.addInitScript(() => {
    window.heard = new Set();
    setInterval(() => {
      for (const element of document.querySelectorAll('.glimmer-subs, .case-pip .sr-only, .case-pip p, .objective, .pip-advice, .choices button, .reply-panel')) {
        if (element.getClientRects().length) window.heard.add(element.textContent.replace(/\s+/g, ' ').trim());
      }
    }, 25);
  });
}
const hears = (page, text) => page.evaluate(text => [...window.heard].some(heard => heard.includes(text)), text);

/** Do what the bar tells the player, and nothing else except skipping lines. */
async function followSteps(page, plan, lang = 'en') {
  const { items } = fixture.texts[lang];
  const ui = fixture.ui[lang];
  const dialog = page.locator('.case-dialog[open]');
  const item = id => dialog.locator('.case-item').filter({ hasText: items[id] });
  const spot = page.locator('.dark-area, .scene-inspect').first();
  const toScene = () => dialog.getByRole('button', { name: ui.toScene, exact: true }).click();
  const actions = {
    'open-case': () => page.locator('.tool-case').click(),
    take: step => item(step.item).click(),
    async use() { await toScene(); await spot.click(); },
    async show() { await toScene(); await page.locator('.pip-companion').click(); },
    examine: step => dialog.getByRole('button', { name: `${ui.inspect} · ${items[step.item]}`, exact: true }).click(),
    async combine(step) { for (const id of step.items) await item(id).click(); },
    async find(step) {
      const room = Object.values(fixture.rooms).find(({ items, echoItem }) => [...items, echoItem].some(entry => entry?.id === step.item));
      await clickItem(page, room.id, step.item);
    },
    inspect: () => spot.click(),
    hint: () => page.locator('.pip').click(),
    press: step => page.getByRole('button', { name: step.button === 'help' ? ui.helpTitle : ui[step.button], exact: true }).last().click(),
    talk: () => page.locator(plan.example ? '.talk, .talk-target' : plan.steps.at(-1).speaker === 'pip' ? '.pip-companion' : '.ship-talk').click(),
    async choose(step) {
      const reply = page.locator('.choices button').filter({ hasText: lines[step.lineId].text[lang] });
      await skipUntil(page, () => reply.isVisible());
      // Presses which began before the replies appeared are ignored on purpose.
      await reply.click();
    },
  };
  for (const step of plan.steps) await actions[step.do](step);
}

/** Skip through lines like a player until something has happened. */
async function skipUntil(page, done) {
  await expect(async () => {
    if (await done()) return;
    // The card changes with every line, so a click can miss it.
    if (!await page.locator('.choices button').count()) {
      await page.locator('.scene-dialogue .speech-bubble').click({ timeout: 300 }).catch(() => {});
    }
    expect(await done()).toBe(true);
  }).toPass({ timeout: 9000, intervals: [60] });
}

async function reach(page, number, lang = 'en') {
  const plan = plans[number - 1];
  const parameters = trace.events.filter(event => event.type === 'dialogue')[number - 1]?.parameters?.[lang] ?? {};
  const text = clean(lines[plan.lineId].text[lang].replace(/\{(\w+)\}/g, (_, key) => parameters[key]));
  await page.goto(url(number, lang));
  await expect(page.locator('.passage-bar')).toBeVisible();
  await expect(page.locator('.passage-bar h1')).toContainText(text);
  await expect(page.locator('.glimmer-scene, .corridor, .vestibule, .passage').first()).toBeVisible();
  await followSteps(page, plan, lang);
  // Lines in a room follow each other in reading time. Conversations are skipped by a click.
  if (await page.locator('.scene-dialogue').count()) await skipUntil(page, () => hears(page, text));
  else await expect.poll(() => hears(page, text), { timeout: 15_000 }).toBe(true);
}

const every = process.env.GLIMMER_ALL_PASSAGES === '1';
const samples = [
  'stillgrund.opening.ship-mission', 'stillgrund.opening.ship-signal', refs.case.combineHint,
  fixture.rooms[goal.room].interactions[0].lineWithout, refs.room.tuningDone, refs.room.memory, refs.entry.ascend,
  refs.guidance.prism[1], refs.hint.item, refs.guidance.returnCue[0], refs.mismatch['monocle:dark-corner'], refs.room.answer,
  'adventure.encounter.deck-ship.window', 'adventure.encounter.register-handover.loan',
].map(numberOf);
const selected = every ? plans.flatMap((plan, index) => plan.steps ? [index + 1] : []) : samples;
for (const number of selected) {
  test(`passage ${number} (${plans[number - 1].lineId}) is heard after exactly the listed steps`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await listen(page);
    await reach(page, number, number % 2 ? 'de' : 'en');
    expect(errors).toEqual([]);
  });
}

test('keeps every saved run and rejects entries which do not fit this script', async ({ page }) => {
  const saved = {
    [`glimmer:save:${fixture.mission.id}`]: 'save sentinel', 'glimmer:settings': '{"muted":false}', 'glimmer:lang': 'de',
  };
  await page.goto(gameUrl);
  const revision = await page.locator('code').textContent();
  saved[`glimmer:preview:${fixture.mission.id}:${fixture.tuning.id}:${revision}`] = 'preview sentinel';
  saved[`glimmer:preview:${fixture.mission.id}:${fixture.tuning.id}:${revision}:encounter:door`] = 'encounter sentinel';
  await page.evaluate(values => Object.entries(values).forEach(([key, value]) => localStorage.setItem(key, value)), saved);
  const storage = () => page.evaluate(() => [Object.fromEntries(Object.entries(localStorage)), sessionStorage.length]);

  // A find in the entry's run is forgotten on reload and on restart.
  const memory = numberOf(refs.room.memory);
  const patch = page.locator(`.glimmer-patch[src$="/${echo.item}/patch.webp"]`);
  await page.goto(url(memory));
  for (const again of [() => page.reload(), () => page.getByRole('button', { name: 'Restart here' }).click()]) {
    await clickItem(page, echo.room, echo.item);
    await again();
    await expect(page.locator('.glimmer-scene')).toBeVisible();
    await expect(patch).not.toHaveClass(/\bon\b/);
  }
  // A speaker example is as disposable as the run.
  await page.goto(url(numberOf('adventure.encounter.door.host')));
  await page.locator('.talk').click();
  await expect(page.locator('.scene-dialogue')).toBeVisible();
  expect(await storage()).toEqual([saved, 0]);

  const unsupported = plans.findIndex(plan => plan.reason) + 1;
  for (const [address, message] of [
    [url(memory, 'en', '0000000000000000'), 'different version'],
    [`${gameUrl}?passage=${memory}&lang=en`, 'different version'],
    [url(plans.length + 1), 'no such passage'],
    [url('constructor'), 'no such passage'],
    [url(unsupported), 'no situation'],
  ]) {
    await page.goto(address);
    await expect(page.locator('.passage-problem')).toContainText(message);
    await expect(page.locator('.glimmer-game')).toHaveCount(0);
  }
  expect(await storage()).toEqual([saved, 0]);
});

test('opens a line from the filtered script and returns to the same place', async ({ page }) => {
  await page.goto(readerUrl);
  await page.getByLabel('Raum', { exact: true }).selectOption(goal.room);
  const row = page.locator(`#passage-${numberOf(refs.room.tuningDone)}`);
  await row.scrollIntoViewIfNeeded();
  await row.hover();
  const visible = page.locator('.line:visible');
  const matches = await visible.count();
  const top = () => row.evaluate(element => Math.round(element.getBoundingClientRect().top));
  const before = await top();
  await row.getByRole('link', { name: 'Ab hier im Spiel testen' }).click();
  await expect(page.locator('.passage-bar h1')).toContainText(lines[refs.room.tuningDone].text.de);
  await expect(page.locator('.passage-bar p')).toHaveText('Die Zeile kommt gleich von selbst.');
  await page.getByRole('link', { name: 'Zum Skript' }).click();
  await expect(page.getByLabel('Raum', { exact: true })).toHaveValue(goal.room);
  await expect(visible).toHaveCount(matches);
  await expect.poll(async () => Math.abs(await top() - before)).toBeLessThanOrEqual(2);

  // Every line says whether it has an entry. The remaining steps are also listed under ID and source.
  await page.getByRole('button', { name: 'Filter zurücksetzen' }).first().click();
  await expect(page.locator('a.play')).toHaveCount(plans.filter(plan => plan.steps).length);
  await expect(page.locator('.play.unsupported')).toHaveCount(plans.filter(plan => plan.reason).length);
  const used = plans.find(plan => plan.steps?.at(-1)?.item === transfer.needs && plan.steps.at(-1).do === 'use');
  await expect(page.locator('a.play').first()).toBeVisible();
  const details = page.locator(`#passage-${plans.indexOf(used) + 1} .source`);
  await details.locator('summary').click();
  await expect(details.locator('ol li')).toHaveText(describeSteps(fixture, used, 'de'));

  // The link back works from the other language and without a visit to the reader first.
  await page.goto(url(1, 'en'));
  await page.getByRole('link', { name: 'To the script' }).click();
  await expect(page).toHaveURL(`${readerUrl}en.html#passage-1`);
});
