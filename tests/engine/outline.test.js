import { describe, expect, it } from 'vitest';
import { inOutline, outlinePath } from '../../src/engine/outline.js';

// An L: its upper right quarter is empty.
const shape = [[100, 100], [150, 100], [150, 150], [200, 150], [200, 200], [100, 200]];

describe('outlines', () => {
  it('hit the painted object, not the empty part of its box', () => {
    expect(inOutline(shape, 125, 125)).toBe(true);
    expect(inOutline(shape, 180, 120)).toBe(false);
    expect(inOutline(shape, 90, 150)).toBe(false);
  });

  it('forgive a near miss, also with repeated points', () => {
    const corners = shape.flatMap(point => [point, point]);
    for (const points of [shape, corners]) {
      expect(inOutline(points, 90, 150, 12)).toBe(true);
      expect(inOutline(points, 180, 120, 12)).toBe(false);
    }
  });

  it('become a path in percent of the box, with sharp corners at repeated points', () => {
    const square = [[0, 0], [200, 0], [200, 100], [0, 100]];
    expect(outlinePath([0, 0, 200, 100], square)).toBe('M0 50Q0 0 50 0Q100 0 100 50Q100 100 50 100Q0 100 0 50Z');
    expect(outlinePath([0, 0, 200, 100], [square[0], ...square])).toContain('Q0 0 0 0');
  });
});
