import { describe, expect, it } from 'vitest';
import { SLOT_COUNT, changeSlots, loadSlots, savedAtLabel, withSlot } from '../../src/engine/saveSlots.js';

const key = 'slots';
const storageOf = (entries = {}) => ({ entries, getItem: name => entries[name] ?? null, setItem(name, value) { entries[name] = value; } });

describe('save slots', () => {
  it('starts with free slots and keeps what is put into one', () => {
    const storage = storageOf();
    expect(loadSlots(storage, key).slots).toEqual(Array(SLOT_COUNT).fill(null));
    expect(changeSlots(storage, key, ({ slots }) => ({ slots: withSlot(slots, 2, { run: 'a' }) })).slots[2]).toEqual({ run: 'a' });
    changeSlots(storage, key, () => ({ previous: 'b' }));
    expect(loadSlots(storage, key)).toMatchObject({ previous: 'b', slots: [null, null, { run: 'a' }, null, null] });
    changeSlots(storage, key, ({ slots }) => ({ slots: withSlot(slots, 2, null) }));
    expect(loadSlots(storage, key).slots[2]).toBe(null);
  });

  it('leaves alone what it cannot read', () => {
    for (const raw of ['{', '1', '{"version":2,"slots":[]}', '{"version":1}', `{"version":1,"slots":[${Array(SLOT_COUNT + 1).fill('null')}]}`]) {
      const storage = storageOf({ [key]: raw });
      expect(loadSlots(storage, key).locked, raw).toBe(true);
      expect(changeSlots(storage, key, () => ({ previous: 'x' })), raw).toBe(null);
      expect(storage.entries[key]).toBe(raw);
    }
  });

  it('reports storage that is missing or full', () => {
    const full = { getItem: () => null, setItem() { throw new Error('full'); } };
    expect(changeSlots(full, key, () => ({}))).toBe(null);
    expect(changeSlots(undefined, key, () => ({}))).toBe(null);
    expect(loadSlots(undefined, key).locked).toBeUndefined();
  });

  it('names the time of a save the way people do', () => {
    const now = new Date(2026, 11, 23, 9, 5).getTime();
    const label = (lang, ...date) => savedAtLabel(new Date(...date).getTime(), now, lang).replace(/\s/g, ' ');
    expect(label('de', 2026, 11, 23, 0, 1)).toBe('heute, 00:01');
    expect(label('de', 2026, 11, 22, 23, 59)).toBe('gestern, 23:59');
    expect(label('de', 2026, 11, 20, 17, 45)).toBe('Sonntag, 17:45');
    expect(label('de', 2026, 11, 16, 17, 45)).toBe('16.12.2026, 17:45');
    // The clock of another device can be ahead.
    expect(label('de', 2026, 11, 24, 8, 0)).toBe('24.12.2026, 08:00');
    expect(label('en', 2026, 11, 22, 14, 32)).toBe('yesterday, 2:32 PM');
    expect(savedAtLabel(undefined, now, 'de')).toBe('');
  });
});
