import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { MISSION, saveAt } from './helpers.js';

for (const [lang, start, play] of [
  ['de', '/de/', '/spielen/eigentlich-nur-ein-kleines-missverstaendnis/'],
  ['en', '/', '/play/merely-a-small-misunderstanding/'],
]) {
  test(`the intro is spoken in ${lang} with word-by-word subtitles`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(start);
    await page.evaluate((k) => localStorage.removeItem(k), `glimmer:save:${MISSION}`);
    const voice = page.waitForResponse((r) => r.url().includes(`/audio/voice/${lang}/intro.`) && r.url().endsWith('.mp3') && r.ok());
    const words = page.waitForResponse((r) => r.url().includes(`/audio/voice/${lang}/intro.`) && r.url().endsWith('.words.json') && r.ok());
    await page.goto(play);
    await page.getByRole('button', { name: lang === 'de' ? /Los geht/ : /^Start$/ }).first().click();
    await words;
    await voice;
  });
}

// Pip's suspect list builds up to the finale: one spoken entry per room, before or after the search, never during it.
test('Pip names one suspect per room outside the search', async ({ page }) => {
  await page.goto('/de/');
  for (const [index, scene, entry] of [
    [0, 'cabinet-enter', 'Schnurrbart'], [1, 'arboretum-enter', 'Die Ziege'], [2, 'workshop-leave', 'Putzschwarm'],
    [3, 'observation-deck-leave', 'Ellbogen'], [4, 'core-enter', 'letzter Eintrag'],
  ]) {
    const save = saveAt(index);
    save.seenScenes = save.seenScenes.filter((id) => id !== scene);
    if (scene.endsWith('-leave')) {
      const id = scene.replace('-leave', '');
      const room = JSON.parse(fs.readFileSync(`public/missions/${MISSION}/rooms/${id}/room.json`, 'utf8'));
      Object.assign(save, { found: { [id]: room.items.map((i) => i.id) }, used: { [id]: room.interactions.map((i) => i.id) }, minigames: [id] });
    }
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [`glimmer:save:${MISSION}`, save]);
    await page.goto('/spielen/eigentlich-nur-ein-kleines-missverstaendnis/');
    const voice = page.waitForResponse((r) => r.url().includes('.clue-suspects.mp3') && r.ok());
    await page.getByRole('button', { name: /Weiterspielen|Los geht/ }).first().click();
    const line = page.locator('.glimmer-stage').getByText('Verdächtigenliste');
    await page.locator('.glimmer-subs').waitFor();
    for (let i = 0; i < 6 && !(await line.isVisible()); i++) await page.getByRole('button', { name: 'Weiter', exact: true }).click();
    await expect(page.locator('.glimmer-stage'), scene).toContainText(entry);
    await voice;
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/suspect-${index}.png` });
  }
});
