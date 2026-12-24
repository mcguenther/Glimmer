import { readFile, writeFile } from 'node:fs/promises';
import { expect, instantPlaces, test } from './previewTest.js';
import { collectPlaythroughEvents, fixture, lastLine, playthroughRoute, runPlaythrough } from './playthroughRoute.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const artifact = new URL('../../tools/playtest-p1/validatedPlaythrough.json', import.meta.url);
const origin = 'http://localhost:4401';
const mission = fixture.mission.id;

async function isolatedRun(browser, route) {
  const context = await browser.newContext({
    baseURL: origin, viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
  });
  await instantPlaces(context);
  const page = await context.newPage();
  const sentinels = {
    [`glimmer:save:${mission}`]: 'save sentinel',
    'glimmer:settings': '{"muted":false}',
    'glimmer:lang': 'de',
  };
  await context.addInitScript(values => {
    Object.entries(values).forEach(([key, value]) => localStorage.setItem(key, value));
  }, sentinels);
  await collectPlaythroughEvents(page);
  try {
    await page.goto('/?record-playthrough=1');
    const revision = await page.locator('code').textContent();
    const previewKey = `glimmer:preview:${mission}:${fixture.tuning.id}:${revision}`;
    sentinels[previewKey] = 'preview sentinel';
    await page.evaluate(key => localStorage.setItem(key, 'preview sentinel'), previewKey);
    await page.reload();
    await expect(page.getByRole('alert')).toHaveCount(0);
    return await route(page);
  } finally {
    try {
      expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)))).toEqual(sentinels);
      expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
      expect(await page.evaluate(async () => ({
        controlled: Boolean(navigator.serviceWorker.controller),
        registrations: (await navigator.serviceWorker.getRegistrations()).length,
      }))).toEqual({ controlled: false, registrations: 0 });
    } finally {
      await context.close();
    }
  }
}

test('plays the whole adventure in both languages and matches the Workbench trace', async ({ browser }) => {
  test.setTimeout(240_000);
  const runs = await Promise.allSettled([
    isolatedRun(browser, runPlaythrough),
    isolatedRun(browser, page => runPlaythrough(page, playthroughRoute, 'de')),
  ]);
  const [first, german] = runs.map(run => {
    if (run.status === 'rejected') throw run.reason;
    return run.value;
  });
  const dialogue = first.filter(event => event.type === 'dialogue');
  for (const event of dialogue) {
    const line = fixture.dialogue.lines[event.lineId];
    expect(event.speaker).toBe(line.speaker);
    expect(Object.keys(event.parameters).sort()).toEqual([...line.parameters].sort());
  }
  const clueId = fixture.rooms[fixture.goal.room].interactions[0].lineWithout;
  expect(dialogue.filter(event => event.lineId === clueId)).toHaveLength(2);
  expect(dialogue.filter(event => event.lineId === fixture.dialogue.refs.hint.item)).toEqual([
    expect.objectContaining({ parameters: { name: fixture.mission.helper.name.en, item: fixture.texts.en.items[fixture.goal.needs] } }),
  ]);
  const { inspectHint, combineHint, assemblyResult } = fixture.dialogue.refs.case;
  // Six items are taken from the case, each on its own. The seventh time two of them become the lens. The last time the key winds up the beetle.
  expect(dialogue.filter(event => [inspectHint, combineHint, assemblyResult].includes(event.lineId)).map(event => event.lineId))
    .toEqual([...Array(7).fill([inspectHint, combineHint]).flat(), assemblyResult, combineHint, inspectHint, combineHint]);
  const ids = dialogue.map(event => event.lineId);
  // The wish for the fork comes before Register hands it over.
  expect(ids.indexOf('stillgrund.cabinet.pip-fork-request')).toBeGreaterThan(-1);
  expect(ids.indexOf('stillgrund.cabinet.pip-fork-request')).toBeLessThan(ids.indexOf('stillgrund.cabinet.register-fork-loan'));
  expect(ids).toEqual(expect.arrayContaining(['stillgrund.core.ship-tuned', 'stillgrund.cabinet.echo-ship']));
  expect(ids.at(-1)).toBe(lastLine);
  expect(first.filter(event => ['tune', 'wire'].includes(event.action) && event.result).map(event => event.result)).toEqual(['solved', 'solved']);

  const withoutParameters = events => events.map(({ parameters, ...event }) => event);
  expect(withoutParameters(german)).toEqual(withoutParameters(first));
  expect(german.find(event => event.lineId === fixture.dialogue.refs.hint.item).parameters)
    .toEqual({ name: fixture.mission.helper.name.de, item: fixture.texts.de.items[fixture.goal.needs] });

  const events = first.map((event, index) => event.type === 'dialogue'
    ? { ...event, parameters: { en: event.parameters, de: german[index].parameters } }
    : event);
  const trace = { version: 1, mission, events };
  if (process.env.GLIMMER_UPDATE_PLAYTHROUGH === '1') {
    await writeFile(artifact, JSON.stringify(trace, null, 2) + '\n');
  } else {
    expect(trace).toEqual(JSON.parse(await readFile(artifact, 'utf8')));
  }
});
