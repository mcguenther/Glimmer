import { existsSync, globSync, readFileSync } from 'node:fs';
import { relative, resolve, dirname } from 'node:path';
import { expect, test } from 'vitest';
import { KIT_SHARED } from '../../tests/groups.js';
import { checkGame } from '../core/checkGame.js';
import { checkScene } from '../core/checkScene.js';

test('the kit uses only what is listed as shared from the rest of the project', () => {
  const outside = globSync('pointnclick/{core,player,scenes,viewer}/**/*.{js,vue}').concat('pointnclick/main.js', 'pointnclick/App.vue').flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(/(?:from\s+|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)]
      .map(([, path]) => relative('.', resolve(dirname(file), path)).replaceAll('\\', '/')))
    .filter((path) => !path.startsWith('pointnclick/'));
  expect(outside.filter((path) => !KIT_SHARED.includes(path))).toEqual([]);
});

test.each(globSync('pointnclick/scenes/*/scene.json'))('%s is a valid scene', (file) => {
  expect(checkScene(JSON.parse(readFileSync(file, 'utf8')))).toEqual([]);
});

test.each(globSync('pointnclick/stories/*/'))('%s: story, texts and scenes fit together', (folder) => {
  const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
  const story = read(`${folder}/story.json`);
  const scenes = Object.fromEntries(Object.keys(story.places).map((place) => [place, read(`pointnclick/scenes/${place}/scene.json`)]));
  const staging = existsSync(`${folder}/staging.json`) ? read(`${folder}/staging.json`) : {};
  expect(checkGame({ story, texts: read(`${folder}/texts.json`), staging, scenes })).toEqual([]);
});
