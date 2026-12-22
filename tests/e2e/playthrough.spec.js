import { readFile, writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { collectPlaythroughEvents, fixture, playthroughRoute, readPlaythroughEvents, runPlaythrough } from './playthroughRoute.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

const artifact = new URL('../../tools/playtest-p1/validatedPlaythrough.json', import.meta.url);
const origin = 'http://localhost:4401';
const mission = fixture.mission.id;

async function isolatedRun(browser, route) {
  const context = await browser.newContext({
    baseURL: origin, viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
  });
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

test('replays the legal browser run twice and matches the Workbench trace', async ({ browser }) => {
  test.setTimeout(160_000);
  const runs = await Promise.allSettled([
    isolatedRun(browser, runPlaythrough),
    isolatedRun(browser, runPlaythrough),
    isolatedRun(browser, page => runPlaythrough(page, playthroughRoute, 'de')),
  ]);
  const [first, second, german] = runs.map(run => {
    if (run.status === 'rejected') throw run.reason;
    return run.value;
  });
  expect(second).toEqual(first);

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
  expect(dialogue.filter(event => [inspectHint, combineHint, assemblyResult].includes(event.lineId)).map(event => event.lineId))
    .toEqual([inspectHint, combineHint, inspectHint, combineHint, inspectHint, combineHint, inspectHint, combineHint, assemblyResult, combineHint]);
  const { tuningDone, memory, sent, answer, last } = fixture.dialogue.refs.room;
  expect(dialogue.map(event => event.lineId)).toEqual(expect.arrayContaining([tuningDone, memory]));
  expect(dialogue.slice(-3).map(event => event.lineId)).toEqual([sent, answer, last]);
  expect(first.filter(event => ['tune', 'wire'].includes(event.action) && event.result).map(event => event.result))
    .toEqual(['solved', 'solved']);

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

test('stops at the first unmet prerequisite when Workshop is attempted without the prism', async ({ browser }) => {
  await isolatedRun(browser, async page => {
    const lift = playthroughRoute.findIndex(step => step.action === 'lift');
    const workshop = playthroughRoute.find(step => step.action === 'enter' && step.room === fixture.circuit.room);
    const invalid = [...playthroughRoute.slice(0, lift + 1), workshop, ...playthroughRoute.slice(lift + 1)];
    await expect(runPlaythrough(page, invalid)).rejects.toMatchObject({
      name: 'BrokenPlaythroughStep',
      stepNumber: lift + 2,
      message: `Step ${lift + 2} (enter workshop): Recover the focusing prism on the Observation Deck and return to the upper corridor.`,
    });
    const events = await readPlaythroughEvents(page);
    expect(events.at(-1)).toEqual({ type: 'cue', action: 'lift', room: null, to: 'upper' });
    await expect(page.locator('.hatch')).toHaveCount(0);
    await expect(page.locator('.passage')).toHaveClass(/\bupper\b/);
  });
});

test('an unfinished route cannot be returned as a validated trace', async ({ browser }) => {
  await isolatedRun(browser, async page => {
    await expect(runPlaythrough(page, playthroughRoute.slice(0, 2))).rejects.toMatchObject({
      name: 'BrokenPlaythroughStep',
      stepNumber: 3,
      action: 'wait-for-reply',
    });
  });
});
