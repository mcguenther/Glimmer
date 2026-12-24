import { expect, it } from 'vitest';
import { releasedStory } from '../../tools/playtest-p1/adventurePlugin.js';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { checkpoint, restore, snapshot, steps } from '../../tools/playtest-p1/runs.js';

const { fixture, passages, revision } = releasedStory(loadFixture());

it('has every line in both languages', () => {
  for (const [id, { text }] of Object.entries(fixture.dialogue.lines)) for (const lang of ['en', 'de']) {
    expect(text[lang]?.trim(), `${lang}: ${id}`).toBeTruthy();
    expect(text[lang], `${lang}: ${id}`).not.toMatch(/placeholder/i);
  }
  expect(JSON.stringify(fixture.dialogue.refs)).not.toMatch(/placeholder/i);
});

it('calls the visitor’s case „Koffer“ everywhere; only Pip’s green box is a toolbox', () => {
  const texts = JSON.stringify([fixture.ui.de, fixture.arrival.ui.de, Object.values(fixture.dialogue.lines).map(({ text }) => text.de)]);
  expect(texts).not.toContain('Werkzeugkoffer');
  expect(Object.entries(fixture.dialogue.lines).filter(([, { text }]) => /Werkzeugkasten/.test(text.de)).map(([id]) => id))
    .toEqual(['stillgrund.opening.pip-search', 'stillgrund.opening.pip-cell-found']);
});

it('leaves out test entries and everything of a later act', () => {
  expect(fixture.dialogue.examples).toEqual({});
  expect(passages.plans).toEqual([]);
  expect(Object.keys(fixture.mission.cast)).not.toContain('schwelle');
  expect(JSON.stringify(fixture)).not.toMatch(/Tamu|Schwelle|Hush/);
});

it('refers only to lines it has', () => {
  const { lines, refs, conversations, questions, handovers } = fixture.dialogue;
  const ids = new Set(JSON.stringify([refs, conversations, questions, handovers, fixture.arrival, fixture.lowerDeck.reactions, Object.values(fixture.lowerDeck.events).map(({ lines }) => lines)]).match(/"(adventure|stillgrund|epilogue|core-enter)\.[a-z0-9.-]+"/g));
  expect(ids.size).toBeGreaterThan(100);
  expect([...ids].map(id => id.slice(1, -1)).filter(id => !Object.hasOwn(lines, id))).toEqual([]);
});

it('continues a save from every part of the story, whatever build wrote it', () => {
  expect(revision).toBe('act-1b');
  for (const step of steps) {
    const raw = snapshot(checkpoint(fixture, step), revision, 'de');
    expect(restore(fixture, revision, raw).store.state.save, step).toEqual(JSON.parse(raw).save);
  }
});
