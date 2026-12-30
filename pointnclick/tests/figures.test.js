import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import { checkFigure, gaitsOf, posePuppet } from '../core/puppet.js';

const figures = globSync('pointnclick/figures/*/figure.json').map((file) => [file, JSON.parse(readFileSync(file, 'utf8'))]);

test.each(figures)('%s is complete and has all the pictures it names', (file, figure) => {
  const movements = Object.values(figure.movements ?? {}).flatMap((movement) => Object.values(movement));
  const pictures = [...movements.flatMap(({ frames }) => frames), ...Object.values(figure.joints ?? {}).map((joint) => joint.file)];
  expect(figure.height).toBe(420);
  expect(checkFigure(figure)).toEqual([]);
  expect(movements.every(({ box, frames, loop = [] }) => box.length === 4 && loop.every(([frame, ms]) => frames[frame] && ms > 0))).toBe(true);
  expect(pictures.filter((name) => !existsSync(join(dirname(file), name)))).toEqual([]);
});

test.each(figures.filter(([, { views }]) => views?.side))('%s stands as laid out, and a planted foot never slides', (_, { views: { side } }) => {
  const resting = posePuppet(side, {});
  for (const { id, at } of side.parts) at.forEach((value, i) => expect(resting[id].at[i]).toBeCloseTo(value));
  const { stride, planted } = gaitsOf(side).walk;
  const [under, floor] = side.parts.find(({ id }) => id === 'foot-near').at;
  for (let phase = .02; phase < planted; phase += .02) {
    const [x, y] = posePuppet(side, { phase, weight: 1 })['foot-near'].at;
    expect(x - under + phase * stride).toBeCloseTo(planted * stride / 2);
    expect(floor - y).toBeLessThan(20);
  }
});
