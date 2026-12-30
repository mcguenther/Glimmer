import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checkStory } from '../core/checkStory.js';
import { restore } from '../core/save.js';
import { createStory } from '../core/story.js';

const testStory = () => JSON.parse(readFileSync('pointnclick/stories/test-story/story.json', 'utf8'));

test('the test story can be played to the end and has no faults', () => {
  const data = testStory();
  expect(checkStory(data)).toMatchObject({ complete: true, findings: [] });
  const story = createStory(data);
  let state = story.start();
  for (const action of [{ use: 'cushion' }, { use: 'crate', with: 'screwdriver' }, { use: 'clock', with: 'battery' }, { use: 'door' }]) {
    state = story.perform(state, action).state;
  }
  state = story.go(state, 'yard');
  expect(story.actions(state).map(({ step }) => step)).toEqual(['praise-hat', 'ask-soup', 'tell-time']);
  expect(story.isEnd(story.perform(state, { talk: 'neighbour' }).state)).toBe(true);
});

// One small story with one of each fault: a coin that can be thrown away, and a bell that needs no hammer.
const faulty = {
  start: { place: 'hall', things: { bell: 'still' }, items: ['coin'] },
  places: { hall: {}, attic: {} },
  things: { bell: ['still', 'rung', 'cracked'] },
  items: ['coin', 'hammer'],
  steps: {
    'throw-coin': { do: { use: 'well', with: 'coin' }, then: { lose: ['coin'] } },
    ring: { do: { use: 'bell' }, when: { bell: 'still', has: ['coin'] }, then: { bell: 'rung' } },
    knock: { do: { use: 'bell' }, when: { bell: 'still' } },
    oil: { do: { use: 'hinge' }, required: true },
    bow: { do: { talk: 'crowd' }, when: { bell: 'rung' } },
  },
  order: [['oil', 'bow']],
  end: { done: ['bow'] },
};

test('every kind of fault is found', () => {
  const found = ({ findings }) => findings.map(({ kind, subject }) => `${kind} ${subject}`).sort();
  expect(found(checkStory(faulty))).toEqual([
    'ambiguous ring', 'dead-end throw-coin', 'skipped oil', 'unreachable attic', 'unreachable bell',
    'unreachable hammer', 'useless hammer', 'wrong-order bow',
  ]);
  expect(checkStory(faulty).findings.find(({ kind }) => kind === 'dead-end').route).toEqual([{ step: 'throw-coin' }]);
  expect(found(checkStory({ ...faulty, end: { bell: 'gone' } }))).toEqual(['broken-link end']);
  expect(checkStory(faulty, { limit: 1 })).toMatchObject({ complete: false });
});

test('a reply is a step of its own, and the checker sees through it', () => {
  const data = {
    start: { place: 'hall', things: {}, items: ['coin'] },
    places: { hall: {} },
    things: {},
    items: ['coin'],
    steps: {
      pay: { do: { talk: 'guard', say: 'bribe' }, when: { has: ['coin'] }, then: { lose: ['coin'] } },
      ask: { do: { talk: 'guard', say: 'ask' }, when: { has: ['coin'] } },
      pass: { do: { talk: 'guard', say: 'pass' }, when: { done: ['ask'] } },
      never: { do: { talk: 'guard', say: 'never' }, when: { done: ['pay', 'pass'], has: ['coin'] } },
    },
    end: { done: ['pass'] },
  };
  const story = createStory(data);
  expect(story.stepsFor(story.start(), { talk: 'guard' })).toEqual([]);
  expect(story.stepsFor(story.start(), { talk: 'guard', say: 'ask' })).toEqual(['ask']);
  const found = checkStory(data).findings.filter(({ level }) => level === 'error').map(({ kind, subject }) => `${kind} ${subject}`);
  expect(found).toEqual(['unreachable never', 'dead-end pay']);
});

test('some steps happen by themselves, may take one of several things, and a later part remembers', () => {
  const data = {
    start: { place: 'hall', things: { door: 'shut' }, items: ['key', 'pin'], carry: ['door', 'pin'] },
    places: { hall: { exits: { attic: { when: { door: 'open' } } } }, attic: {} },
    things: { door: ['shut', 'open'] },
    items: ['key', 'pin'],
    steps: {
      greet: { do: { auto: true }, at: 'hall' },
      unlock: { do: { use: ['door', 'lock'], with: ['key', 'pin'] }, when: { door: 'shut' }, then: { door: 'open' } },
      marvel: { do: { auto: true }, at: 'attic' },
    },
    end: { done: ['marvel'] },
  };
  expect(checkStory(data).findings.filter(({ level }) => level === 'error')).toEqual([]);
  const story = createStory(data);
  expect(story.auto(story.start())).toBe('greet');
  const greeted = story.perform(story.start(), { auto: true }).state;
  expect(story.auto(greeted)).toBe(null);
  const opened = story.perform(greeted, { use: 'lock', with: 'pin' }).state;
  expect(story.auto(story.go(opened, 'attic'))).toBe('marvel');
  expect(story.start({ ...opened, items: ['key'] })).toMatchObject({ things: { door: 'open' }, items: ['key'] });
});

test('the notes know what was skipped, even after a reload and further steps', () => {
  const data = testStory();
  const story = createStory(data);
  const [id] = Object.keys(data.steps);
  const saved = restore(data, JSON.stringify({ ...story.start(), skipped: [id] }));
  expect(story.holds(saved, { skipped: [id] })).toBe(true);
  expect(story.holds(story.start(), { skipped: [id] })).toBe(false);
  // A save from before remembers nothing and still fits.
  expect(restore(data, JSON.stringify(story.start()))).toEqual(story.start());
});
