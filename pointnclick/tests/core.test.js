import { expect, test } from 'vitest';
import { createWalkArea } from '../core/walkArea.js';
import { gaitAt } from '../core/gait.js';
import { isInFront } from '../core/order.js';

const square = [[0, 0], [100, 0], [100, 100], [0, 100]];

test('a path leads round what stands in the way and stops as close as possible', () => {
  const table = createWalkArea(square, [[[40, 20], [60, 20], [60, 120], [40, 120]]]);
  expect(table.findPath([10, 90], [90, 90])).toEqual([[40, 20], [60, 20], [90, 90]]);
  const wall = createWalkArea(square, [[[40, -5], [60, -5], [60, 105], [40, 105]]]);
  expect(wall.findPath([10, 50], [90, 50])).toEqual([[40, 50]]);
});

test('a planted foot never slides', () => {
  const foot = (travelled) => gaitAt(travelled / 300, { stride: 300, lift: 26, planted: .6 }).feet[0];
  for (let way = 0; way < 175; way += 5) {
    expect(foot(way).up).toBe(0);
    expect(foot(way).ahead + way).toBeCloseTo(foot(0).ahead);
  }
});

test('a wall at an angle hides only who is behind it', () => {
  const wall = { footprint: [[100, 100], [150, 100], [250, 200], [200, 200]], baseline: 200, box: [100, 0, 250, 200] };
  expect(isInFront([110, 130], wall)).toBe(true);
  expect(isInFront([60, 130], wall)).toBe(true);
  expect(isInFront([240, 170], wall)).toBe(false);
  expect(isInFront([300, 170], wall)).toBe(false);
});
