import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, test } from 'vitest';

test.each(globSync('pointnclick/figures/*/figure.json'))('%s has a walk and all the pictures it names', (file) => {
  const { height, movements, joints = {} } = JSON.parse(readFileSync(file, 'utf8'));
  const views = Object.values(movements).flatMap((movement) => Object.values(movement));
  const pictures = [...views.flatMap(({ frames }) => frames), ...Object.values(joints).map((joint) => joint.file)];
  expect(height).toBe(420);
  expect(movements.walk.side.stride).toBeGreaterThan(0);
  expect(views.every(({ box, frames, loop = [] }) => box.length === 4 && loop.every(([frame, ms]) => frames[frame] && ms > 0))).toBe(true);
  expect(pictures.filter((name) => !existsSync(join(dirname(file), name)))).toEqual([]);
});
