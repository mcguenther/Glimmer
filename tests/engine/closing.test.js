import { describe, expect, it } from 'vitest';
import closing from '../../tools/playtest-p1/closing/closing.json';
import { newCounts, savedCounts } from '../../tools/playtest-p1/closing/counts.js';
import { closingSummary, timesText } from '../../tools/playtest-p1/closing/summary.js';
import { restore, snapshot } from '../../tools/playtest-p1/runs.js';
import { duet, duetMs, reply, song } from '../../tools/playtest-p1/song.js';
import { closingSave } from './closingRun.js';
import { fixture, revision } from './saveWordsOf.js';

const { bells } = closing;
const loaded = options => restore(fixture, revision, closingSave(fixture, revision, options));
const summaryOf = (options, story = fixture) => closingSummary(story, loaded(options).store.state.save, bells);

describe('closing log', () => {
  it('lists every thing of the airlock and of all searches in the order of the places', () => {
    const { finds, found, total } = summaryOf();
    const { arrival, rooms } = fixture;
    const offered = [...arrival.tools, ...Object.values(rooms).flatMap(room => [...room.items, ...(room.laterSearches ?? []).flatMap(({ items }) => items)])];
    expect(finds.map(({ id }) => id)).toEqual(offered.map(({ id }) => id));
    expect([found, total]).toEqual([offered.length, offered.length]);
  });

  it('leaves out what was only handed over or carried', () => {
    const ids = summaryOf().finds.map(({ id }) => id);
    const { save } = loaded().store.state;
    const carried = [...save.inventory, ...save.consumed].map(({ id }) => id);
    for (const id of [fixture.rooms[fixture.garden.room].handoverItem.id, fixture.recipe.output, 'scanner-cell', 'lift-service-key']) {
      expect(carried).toContain(id);
      expect(ids).not.toContain(id);
    }
  });

  it('counts what is missing, and a bell only once it is found', () => {
    const all = summaryOf();
    for (const id of bells) expect(all.finds.map(find => find.id)).toContain(id);
    expect(all.bells).toBe(bells.length);
    const save = JSON.parse(closingSave(fixture, revision)).save;
    for (const room of Object.keys(save.found)) save.found[room] = save.found[room].filter(id => !bells.includes(id));
    const some = closingSummary(fixture, save, bells);
    expect(some).toMatchObject({ found: all.total - bells.length, total: all.total, bells: 0 });
    expect(some.finds.filter(({ found }) => !found).map(({ id }) => id).sort()).toEqual([...bells].sort());
  });

  it('takes more things from a grown story', () => {
    const more = Array.from({ length: 7 }, (_, i) => ({ id: `more-${i}` }));
    const deck = fixture.rooms['observation-deck'];
    const grown = { ...fixture, rooms: { ...fixture.rooms, [deck.id]: { ...deck, items: [...deck.items, ...more] } } };
    expect(summaryOf({}, grown)).toMatchObject({ found: summaryOf().found, total: summaryOf().total + 7 });
  });

  it('names counts naturally', () => {
    const times = lang => [0, 1, 2, 1234].map(count => timesText(closing.ui[lang], count, lang));
    expect(times('de')).toEqual(['kein einziges Mal', 'einmal', '2-mal', '1.234-mal']);
    expect(times('en')).toEqual(['not once', 'once', '2 times', '1,234 times']);
  });

  it('has every text in both languages and nobody of a later act', () => {
    expect(Object.keys(closing.ui.de)).toEqual(Object.keys(closing.ui.en));
    const texts = [...closing.met.map(({ remark }) => remark), ...Object.values(closing.credits).flat().flatMap(({ role, name }) => [role, name])];
    for (const text of texts) for (const lang of ['de', 'en']) expect(text[lang]?.trim()).toBeTruthy();
    expect(closing.met.map(({ speaker }) => speaker).sort()).toEqual(Object.keys(fixture.mission.cast).filter(id => id !== 'visitor').sort());
    expect(JSON.stringify(closing)).not.toMatch(/Schwelle|Threshold|Tamu|Hush/);
  });
});

describe('counts beside the save', () => {
  const counts = { misses: 23, hints: 1, mismatches: 0 };

  it('survive a save and start at nothing', () => {
    expect(Object.values(newCounts())).toEqual([0, 0, 0]);
    expect(loaded({ counts }).counts).toEqual(counts);
    expect(JSON.parse(closingSave(fixture, revision, { counts })).save).not.toHaveProperty('counts');
  });

  it('are unknown in a run from before them and in a broken one, which can still be continued', () => {
    const run = JSON.parse(closingSave(fixture, revision, { counts }));
    for (const broken of [undefined, null, 7, 'x', [], {}, { ...counts, hints: -1 }, { ...counts, misses: 1.5 }, { ...counts, misses: '3' }, { misses: 1 }]) {
      const again = restore(fixture, revision, JSON.stringify({ ...run, counts: broken }));
      expect(again.counts).toBe(null);
      expect(JSON.parse(snapshot(again.store, revision, 'de', {}, false, undefined, again.counts))).not.toHaveProperty('counts');
    }
    expect(savedCounts({ ...counts, extra: 1 })).toEqual(counts);
  });
});

it('plays song and reply together within the time of the duet', () => {
  expect(duet.map(({ freq }) => freq)).toEqual([...song, ...reply].map(({ freq }) => freq));
  for (const { at, length } of duet) expect((at + length) * 1000).toBeLessThanOrEqual(duetMs);
});
