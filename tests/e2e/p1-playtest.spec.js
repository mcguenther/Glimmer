import { expect, test } from './previewTest.js';
import { finishStory } from './arrivalRoute.js';
import { askForFork, cabinet, cabinetFinds, coreTargets, openList, spoken, story, consoleBox, light, patch, resonance, toolCase, startSearch, clickSpot, clickItem, start, enter, leave, expectCenteredGuide, expectRoomInsideViewport } from './p1Helpers.js';

test.use({ baseURL: 'http://localhost:4401', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

test.describe('landscape touch in German', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 }, locale: 'de-DE' });
  test('Cabinet first: find the fork with Pip, finish while muted without storage', async ({ page }) => {
    test.slow();
    const hear = event => finishStory(page, event, 'tap');
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('Storage disabled'); } });
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
    });
    await page.goto('/');
    await expect(page.getByText(/Ein Raumschiff hat um Hilfe gerufen/)).toBeVisible();
    await start(page, 'Neu starten');
    await expect(page.getByText('Finde die Klangkonsole im Kern.')).toBeVisible();
    await enter(page, 'Kuriositätenkabinett');
    await hear('cabinet.first-visit');
    await openList(page);
    await expectRoomInsideViewport(page);
    await page.setViewportSize({ width: 960, height: 720 });
    await expectRoomInsideViewport(page);
    await page.setViewportSize({ width: 1024, height: 768 });
    await expectRoomInsideViewport(page);
    await page.getByRole('button', { name: /Einstellungen/ }).click();
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Schließen/ }).click();
    await page.locator('.glimmer-bar .pip').tap();
    await expect(page.getByText(/Pip sucht:.*Stimmgabel/)).toBeVisible();
    for (const id of cabinetFinds) await clickItem(page, id, true);
    await hear('cabinet.catalogue-complete-early');
    await expect(page.locator('.case-count')).toHaveText('1');
    await leave(page);
    await enter(page, 'Der Kern');
    await hear('core.first-visit');
    await expectCenteredGuide(page);
    await toolCase(page).tap();
    await page.getByRole('button', { name: /Nehmen · Magnetstein/ }).tap();
    await expect(page.locator('.held-cursor')).toHaveCount(0);
    await page.getByRole('button', { name: 'Zur Szene' }).tap();
    await expect(page.locator('.glimmer-target')).toHaveCount(0);
    await expect(page.locator('.case-count')).toHaveText('1');
    await expect(toolCase(page)).toHaveClass(/has-selection/);
    await startSearch(page);
    await expect(toolCase(page)).not.toHaveClass(/has-selection/);
    await expect(light(page)).toHaveCount(0);
    for (const id of coreTargets) await clickItem(page, id, true);
    await hear('core.console-cleared');
    await expect(page.locator('.glimmer-uncovered')).toBeVisible();
    await clickSpot(page, consoleBox, true);
    await expect(page.locator('.glimmer-subs')).toContainText(spoken(story.needFork, 'de'));
    await leave(page);
    await enter(page, 'Kuriositätenkabinett');
    await hear('cabinet.return');
    await askForFork(page, 'tap');
    await expect(page.locator('.case-count')).toHaveText('2');
    await toolCase(page).tap();
    await page.getByRole('button', { name: /Untersuchen · Silberne/ }).tap();
    await expect(page.locator('.case-pip')).toContainText('Gravur');
    await page.keyboard.press('Escape');
    await leave(page);
    await enter(page, 'Der Kern');
    await clickSpot(page, consoleBox, true);
    await expect(page.locator('.glimmer-subs')).toContainText(spoken(story.haveFork, 'de'));
    // The card of a remark stands in the middle and lets every tap through to the picture.
    await expect.poll(() => page.locator('.room-line .speech-card').evaluate((el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      const [x, y] = [left + width / 2, top + height / 2];
      return [Math.abs(x - innerWidth / 2) < 1, Boolean(document.elementFromPoint(x, y).closest('.glimmer-scene'))];
    })).toEqual([true, true]);
    await expect(page.locator('dialog[open], .installed-part')).toHaveCount(0);
    await toolCase(page).tap();
    await page.getByRole('button', { name: /Nehmen · Silberne/ }).tap();
    await expect(page.locator('.held-cursor')).toHaveCount(0);
    await page.getByRole('button', { name: 'Zur Szene' }).tap();
    await expect(page.locator('.glimmer-target')).toHaveCount(1);
    await clickSpot(page, consoleBox, true);
    await expect(light(page)).toHaveCount(1);
    await expect(page.locator('.installed-part img')).toBeVisible();
    await hear('core.insert-fork');
    await page.locator('.tuning-assist').tap();
    await expect(page.locator('.tuning-console')).toHaveCount(0);
    await hear('core.sound-ready');
    await expect(page.locator('.guide')).toContainText('Schau im Kabinett bei Register vorbei.');
    await leave(page);
    await expect(page.locator('.door.resonating')).toHaveCount(1);
    await enter(page, 'Kuriositätenkabinett');
    await hear('cabinet.echo-visit');
    await expect(page.locator('.room-change')).toBeVisible();
    await expect(page.locator('.guide')).toContainText('Hilf Register beim Einsammeln.');
    await page.locator('.memory-replay').tap();
    await expect(page.locator('.finds button')).toHaveCount(6); // Six of the twelve orders are open at a time.
    await expect(page.locator('.guide')).toContainText(`0/${resonance.items.length}`);
    for (const { id } of resonance.items) await clickItem(page, id, true);
    await hear('cabinet.echo-key');
    await hear('cabinet.monocle-return');
    await expect(page.locator('.room-change')).toHaveCount(0);
    await expectCenteredGuide(page);
    await page.reload();
    await expect(page.getByText(/Speichern nicht möglich/)).toBeVisible();
    await expect(light(page)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Glimmer-Spieltest' })).toBeVisible();
  });
});

test('incompatible preview data stays intact until a fresh start is confirmed', async ({ page }) => {
  await page.goto('/');
  await start(page, 'Start fresh');
  const key = await page.evaluate(() => {
    const key = Object.keys(localStorage).find(key => key.startsWith('glimmer:preview:'));
    localStorage.setItem(key, '{"version":0}');
    localStorage.setItem('another-run', 'untouched');
    return key;
  });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('incompatible');
  await expect(page.getByRole('button', { name: 'Resume' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe('{"version":0}');
  await start(page, 'Start fresh');
  expect(await page.evaluate(() => localStorage.getItem('another-run'))).toBe('untouched');
});

test('the changed Cabinet keeps its second search through travel and reload and hands over the monocle once', async ({ page }) => {
  await page.goto('/');
  await page.locator('summary').click();
  await page.locator('[data-checkpoint=echo]').click();
  await page.locator('dialog[open] .btn-primary').click();
  const finds = page.locator('.finds button');
  const removed = page.locator('.glimmer-patch.on');
  const resume = async () => {
    await page.reload();
    await page.getByRole('button', { name: 'Resume' }).click();
  };
  await finishStory(page, 'cabinet.echo-visit');
  await expect(page.locator('.room-change')).toBeVisible();
  await expect(page.locator('.objective')).toHaveText('Help Register pick things up. Open the inventory list.');
  await leave(page);
  await expect(page.locator('.door.resonating')).toContainText('Cabinet');
  await enter(page, 'Cabinet of Curiosities');
  await openList(page);
  await expect(finds).toHaveCount(6); // Six of the twelve orders are open at a time.
  await expect(removed).toHaveCount(6); // The earlier finds do not return.
  const [first, second, ...rest] = resonance.items.map(({ id }) => id);
  await clickItem(page, first);
  await leave(page);
  await enter(page, 'Cabinet of Curiosities');
  await expect(finds).toHaveCount(6);
  await clickItem(page, second);
  await resume();
  await expect(finds).toHaveCount(6);
  await expect(removed).toHaveCount(8); // A find painted into the change has its patch on the change.
  for (const id of rest) await clickItem(page, id);
  // The reward survives a reload in the middle of the conversation that hands it over.
  await expect(page.locator('.scene-dialogue[data-line="stillgrund.cabinet.echo-register-found"]')).toBeVisible();
  await resume();
  await finishStory(page, 'cabinet.echo-key');
  await finishStory(page, 'cabinet.monocle-return');
  await expect(removed).toHaveCount(11);
  await expect(page.locator('.room-change')).toHaveCount(0);
  const carried = await page.locator('.case-count').textContent();
  await page.locator('.memory-replay').click();
  await finishStory(page, 'cabinet.echo-key');
  await expect(page.locator('.scene-dialogue')).toHaveCount(0); // The memory alone, without a second handover.
  await expect(page.locator('.case-count')).toHaveText(carried);
  await leave(page);
  await expect(page.locator('.door.resonating')).toHaveCount(0);
});

test('the controls keep their place in the corridor, in rooms and during a search', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/');
  await start(page, 'Start fresh');
  const controls = page.locator('.switches button, .instrument-panel .pip-help, .tool-case, .location-control');
  const positions = () => controls.evaluateAll(nodes => nodes.map(el => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return [x, y, width, height];
  }));
  const baseline = await positions();
  expect(baseline).toHaveLength(5);
  const samePanel = async () => {
    await expect.poll(positions).toEqual(baseline);
    await expect(page.locator('.instrument-panel')).toHaveCSS('height', '124px');
  };
  await page.locator('.switches button').first().click();
  await page.getByRole('checkbox').check();
  await page.keyboard.press('Escape');
  await enter(page, 'Cabinet of Curiosities', 'cabinet.first-visit');
  await openList(page);
  await samePanel();
  await page.locator('.switches button').first().click();
  await expect(page.getByRole('checkbox')).toBeChecked();
  await page.keyboard.press('Escape');
  await leave(page);
  await enter(page, 'The Core', 'core.first-visit');
  await samePanel();
  await startSearch(page);
  await samePanel();
});
