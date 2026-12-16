import { describe, expect, it } from 'vitest';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import definition from '../../tools/playtest-p1/fixture.json';
import { checkpoint, restore, snapshot } from '../../tools/playtest-p1/runs.js';

const { fixture } = loadFixture('public', definition);
const { tuning } = fixture;
const resume = (store) => restore(fixture, 'rev', snapshot(store, 'rev', 'de')).store;

describe('tuning in an isolated visit', () => {
  it.each(['start', 'empty', 'carrying', 'inserted', 'partial'])('restores %s using legal transitions', step => {
    const store = checkpoint(fixture, step);
    expect(resume(store).state.save).toEqual(store.state.save);
    if (!store.state.save.puzzle) {
      expect(store.tune('assist')).toBe(false);
      expect(store.tune('change', tuning.target)).toBe(false);
    }
  });

  it('resets only sliders, rejects late actions and locks a close match', () => {
    const store = checkpoint(fixture, 'partial');
    expect(store.state.save.puzzle.values.pitch).toBe(.8);
    store.leave();
    expect(store.tune('assist')).toBe(false);
    store.visit(fixture.goal.room);
    expect(store.tune('change', { ...tuning.target, pitch: NaN })).toBe(false);
    expect(store.tune('reset')).toBe(true);
    expect(store.state.save.puzzle.values).toEqual(tuning.start);
    expect(store.state.save.consumed).toHaveLength(1);
    store.tune('change', { ...tuning.target, pitch: .74 });
    expect(resume(store).state.save.puzzle.result).toBe('solved');
    expect(store.tune('assist')).toBe(false);
    expect(store.tune('reset')).toBe(false);
  });

  it('distinguishes assistance and rejects broken or incompatible runs', () => {
    const store = checkpoint(fixture, 'inserted');
    store.tune('assist');
    expect(resume(store).state.save.puzzle.result).toBe('assisted');
    const raw = snapshot(store, 'rev', 'en');
    expect(() => restore(fixture, 'other', raw)).toThrow();
    const broken = JSON.parse(raw);
    broken.save.consumed = [];
    expect(() => restore(fixture, 'rev', JSON.stringify(broken))).toThrow();
    expect(() => checkpoint(fixture, 'unknown')).toThrow();
    expect(() => loadFixture('public', { ...definition, tuning: { ...tuning, type: 'unknown' } })).toThrow();
  });
});

it('holds keepsakes until the last find, even after leaving and resuming', () => {
  const store = checkpoint(fixture, 'start');
  store.visit('cabinet');
  for (const id of ['tuning-fork', 'monocle']) store.markFound('cabinet', { id });
  store.leave();
  const next = resume(store);
  expect(next.state.save.inventory).toEqual([]);
  next.visit('cabinet');
  next.markFound('cabinet', { id: 'quill' });
  next.leave();
  next.visit('cabinet');
  expect(next.markFound('cabinet', { id: 'quill' })).toBe(false);
  expect(resume(next).state.save.inventory.map(i => i.id)).toEqual(['tuning-fork', 'monocle']);
});
