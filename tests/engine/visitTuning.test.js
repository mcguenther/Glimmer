import { describe, expect, it } from 'vitest';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import definition from '../../tools/playtest-p1/fixture.json';
import { checkpoint, restore, snapshot } from '../../tools/playtest-p1/runs.js';

const { fixture } = loadFixture('public', definition);
const { tuning } = fixture;
const resume = (store) => restore(fixture, 'rev', snapshot(store, 'rev', 'de')).store;

describe('tuning in an isolated visit', () => {
  it.each(['start', 'empty', 'carrying', 'inserted', 'partial', 'echo', 'memory'])('restores %s using legal transitions', step => {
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

describe('the cabinet response', () => {
  const { room, item } = fixture.echo;

  it.each(['change', 'assist'])('gates the second search on %s and preserves its outcome', action => {
    const store = checkpoint(fixture, 'inserted');
    store.leave();
    store.visit(room);
    expect(store.markFound(room, { id: item })).toBe(false);
    store.leave();
    store.visit(fixture.goal.room);
    expect(store.tune(action, tuning.target)).toBe(true);
    const next = resume(store);
    expect(next.acknowledgeTuning()).toBe(true);
    expect(resume(next).acknowledgeTuning()).toBe(false);
    next.leave();
    next.visit(room);
    expect(next.markFound(room, { id: item })).toBe(true);
    expect(resume(next).markFound(room, { id: item })).toBe(false);
    expect(next.state.save.inventory.map(i => i.id)).toEqual(['monocle']);
    expect(next.state.save.consumed).toHaveLength(1);
  });

  it('rejects a memory injected before tuning', () => {
    const data = JSON.parse(snapshot(checkpoint(fixture, 'inserted'), 'rev', 'en'));
    data.save.found[room].push(item);
    expect(() => restore(fixture, 'rev', JSON.stringify(data))).toThrow();
  });
});

it.each([['short', 3], ['upper', 10]])('requires the memory, complete %s search and light before the prism', (step, count) => {
  const { source, room, needs, interaction, target } = fixture.transfer;
  expect(checkpoint(fixture, 'echo').visit(source)).toBe(false);
  const store = checkpoint(fixture, step);
  store.visit(room);
  expect(store.markFound(room, { id: target })).toBe(false);
  store.leave();
  store.visit(source);
  const items = store.rooms[source].items;
  expect(items).toHaveLength(count);
  for (const item of items.slice(0, -1)) expect(store.markFound(source, item)).toBe(true);
  const next = resume(store);
  expect(next.state.save.inventory.map(i => i.id)).not.toContain(needs);
  expect(next.markFound(source, items.at(-1))).toBe(true);
  next.leave();
  next.visit(room);
  expect(next.useInteraction(room, { id: interaction }, needs)).toBe(true);
  const lit = resume(next);
  expect(lit.useInteraction(room, { id: interaction }, needs)).toBe(false);
  expect(lit.markFound(room, { id: target })).toBe(true);
  expect(resume(lit).found(room)).toEqual([target]);
});

it('defaults to three garden finds even on a fresh run and after resume', () => {
  const store = checkpoint(fixture, 'start');
  expect(resume(store).rooms[fixture.transfer.source].items).toHaveLength(3);
});

describe('the workshop transmitter', () => {
  const { room, needs, interaction } = fixture.circuit;
  const insert = store => store.useInteraction(room, { id: interaction }, needs);
  it('requires the prism and clear bench, restores turns and rejects impossible pieces', () => {
    expect(checkpoint(fixture, 'short').visit(room)).toBe(false);
    const store = checkpoint(fixture, 'workshop');
    expect(store.visit(room)).toBe(true);
    expect(insert(store)).toBe(false);
    for (const item of store.rooms[room].items) expect(store.markFound(room, item)).toBe(true);
    expect(store.wire('assist')).toBe(false);
    expect(insert(store)).toBe(false);
    expect(store.useInteraction(room, { id: interaction }, fixture.transfer.target)).toBe(false);
    expect(store.combine(...fixture.recipe.inputs)).toBe(true);
    expect(insert(store)).toBe(true);
    expect(insert(store)).toBe(false);
    expect(store.wire('turn', { r: 0, c: 2 })).toBe(true);
    expect(store.wire('turn', { r: 4, c: 0 })).toBe(false);
    const broken = JSON.parse(snapshot(store, 'rev', 'en'));
    broken.save.circuit.tiles[0][0] = 15;
    expect(() => restore(fixture, 'rev', JSON.stringify(broken))).toThrow();
    store.leave();
    expect(store.wire('assist')).toBe(false);
    const next = resume(store);
    expect(next.state.save.circuit.tiles).toEqual(store.state.save.circuit.tiles);
    next.visit(room);
    expect(next.wire('assist')).toBe(true);
    expect(resume(next).state.save.circuit.result).toBe('assisted');
    expect(next.wire('turn', { r: 1, c: 3 })).toBe(false);
  });
});

it('assembles the lens once in either order and restores it before installation', () => {
  const { inputs, output } = fixture.recipe;
  const [a, b] = inputs;
  expect(checkpoint(fixture, 'short').combine(a, b)).toBe(false);
  for (const pair of [inputs, [b, a]]) {
    const store = checkpoint(fixture, 'workshop');
    const before = store.state.save;
    expect(store.combine(a, a)).toBe(false);
    expect(store.combine(b, 'other')).toBe(false);
    expect(store.state.save).toBe(before);
    expect(store.combine(...pair)).toBe(true);
    const next = resume(store);
    expect(next.state.save.inventory.map(e => e.id)).toEqual([output]);
    expect(next.combine(...pair)).toBe(false);
    const forged = JSON.parse(snapshot(next, 'rev', 'de'));
    forged.save.consumed.pop();
    expect(() => restore(fixture, 'rev', JSON.stringify(forged))).toThrow();
  }
});
