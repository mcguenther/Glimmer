import { describe, expect, it } from 'vitest';
import { arrivalAction, cell, scanner, vestibule } from '../../tools/playtest-p1/arrival.js';
import { tools } from '../../tools/playtest-p1/arrival/places.js';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { checkpoint, restore, snapshot } from '../../tools/playtest-p1/runs.js';

const { fixture } = loadFixture();

function advance(store) {
  const { phase, line } = store.state.save.arrival;
  return store.arrival({ type: 'advance', phase, line });
}

describe('preview arrival', () => {
  it('knows the painted place of every tool', () => {
    expect(Object.keys(tools).sort()).toEqual(fixture.arrival.tools.map(({ id }) => id).sort());
  });

  it('only accepts active tools and installs a carried cell once', () => {
    const store = checkpoint(fixture, 'arrival');
    const find = item => store.arrival({ type: 'find', item });
    const install = item => store.arrival({ type: 'install', item });
    expect(store.visit(fixture.goal.room)).toBe(false);
    expect(store.arrival({ type: 'enter' })).toBe(false);
    expect(find(fixture.arrival.tools[0].id)).toBe(false);
    expect(install(cell)).toBe(false);
    while (advance(store)) {}
    expect(find('invented')).toBe(false);
    for (const { id } of fixture.arrival.tools) {
      expect(find(id)).toBe(true);
      expect(find(id)).toBe(false);
    }
    expect(store.state.save.inventory).toEqual([{ room: vestibule, id: cell }]);
    expect(install(cell)).toBe(false); // Pip is still identifying the cell.
    advance(store);
    // An interrupted explanation goes on at the same line after a reload.
    expect(restore(fixture, 'rev', snapshot(store, 'rev', 'en')).store.state.save.arrival).toMatchObject({ phase: 'found', line: 1 });
    while (advance(store)) {}
    const save = store.state.save;
    expect(arrivalAction(save, fixture.arrival, { type: 'install', item: fixture.goal.needs })).toBe(save);
    expect(install(cell)).toBe(true);
    expect(install(cell)).toBe(false);
    expect(store.state.save.inventory).toEqual([]);
    expect(store.state.save.consumed).toEqual([{ room: vestibule, id: cell, by: scanner }]);
    expect(store.arrival({ type: 'advance', phase: 'found', line: 0 })).toBe(false);
    advance(store);
    expect(store.arrival({ type: 'enter' })).toBe(true);
    expect(store.visit(fixture.goal.room)).toBe(false);
    while (advance(store)) {}
    expect(store.visit(fixture.goal.room)).toBe(true);
  });

  it('rejects a save claiming registration without the cell being earned and consumed', () => {
    const store = checkpoint(fixture, 'arrival');
    const saved = JSON.parse(snapshot(store, 'rev', 'en'));
    saved.save.arrival.phase = 'hatch';
    expect(() => restore(fixture, 'rev', JSON.stringify(saved))).toThrow('scanner install');
  });
});
