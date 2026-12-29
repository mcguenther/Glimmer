import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { FULL_ONLY, TOOL_TESTS, affectedParts, affectedSpecs, specs } from '../groups.js';

// A wrong rule would skip browser tests without anyone noticing.
const all = [
  { name: 'site.spec.js', group: 'game' },
  { name: 'p1-case.spec.js', group: 'preview' },
  { name: 'playthrough.spec.js', group: 'preview' },
  { name: 'scene-figures.spec.js', group: 'preview' },
  { name: 'script-reader.spec.js', group: 'reader' },
];
const game = 'site.spec.js', preview = 'p1-case.spec.js', walk = 'playthrough.spec.js', reader = 'script-reader.spec.js';
const slow = 'scene-figures.spec.js';

test.each([
  [[], []],
  [['README.md', 'docs/DESIGN.md', 'tests/engine/save.test.js', 'tools/images/export.py'], []],
  [['pointnclick/core/camera.js'], []],
  [['docs/DESIGN.md', 'src/game/Game.vue'], [game, preview]],
  [['docs/stillgrund-script/act-i.de.json'], [game, reader]],
  [['tools/script-reader/reader.js'], [game, reader]],
  [['tools/playtest-p1/Playtest.vue'], [game, preview, reader]],
  [['src/game/Game.vue'], [game, preview]],
  [['src/engine/save.js'], [game, preview, reader]],
  [['public/missions/small-misunderstanding/text/story.json'], [game, preview, reader]],
  [['package.json'], [game, preview, reader]],
  [['tests/e2e/p1Helpers.js'], [game, preview, reader]],
  [['tools/playtest-p1/validatedPlaythrough.json'], [game, preview, walk, reader]],
  [['tests/e2e/playthroughRoute.js'], [game, preview, walk, reader]],
  [['tests/e2e/p1-case.spec.js'], [game, preview]],
  [['tests/e2e/scene-figures.spec.js'], [game, slow]],
])('%j runs %j', (changed, expected) => {
  expect(affectedSpecs(changed, all)).toEqual(expected);
});

test.each([
  [['pointnclick/core/camera.js'], { site: false, kit: true }],
  [['pointnclick/core/camera.js', 'src/game/Game.vue'], { site: true, kit: true }],
  [['src/engine/language.js'], { site: true, kit: true }],
  [['src/game/Game.vue'], { site: true, kit: false }],
  [[], { site: true, kit: false }],
])('%j checks %j', (changed, expected) => {
  expect(affectedParts(changed)).toEqual(expected);
});

test('every listed test file exists and every group has specs', () => {
  for (const path of TOOL_TESTS) expect(existsSync(path), path).toBe(true);
  const found = specs();
  expect(found.map(spec => spec.name)).toEqual(expect.arrayContaining(FULL_ONLY));
  expect(new Set(found.map(spec => spec.group))).toEqual(new Set(['game', 'preview', 'reader']));
});
