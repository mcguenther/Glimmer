import { releasedStory } from '../../tools/playtest-p1/adventurePlugin.js';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { checkpoint, snapshot, steps } from '../../tools/playtest-p1/runs.js';

export const { fixture, revision } = releasedStory(loadFixture());

/** Runs from every part of the story, as they are sent to another device. */
export const sentRuns = () => ['arrival', ...steps].map(step => {
  const { settings, ...run } = JSON.parse(snapshot(checkpoint(fixture, step), revision, 'de', {}, false, 1_798_000_000_000, { misses: 1234, hints: 56, mismatches: 7 }));
  return run;
});

/** Every conversation with all of its replies used. */
export const allTalked = () => Object.fromEntries(Object.entries({ ...fixture.dialogue.conversations, 'arrival-questions': fixture.dialogue.questions })
  .map(([id, { nodes }]) => [id, { node: Object.keys(nodes)[0], used: Object.values(nodes).flatMap(({ choices = [] }) => choices.map(choice => choice.id)) }]));

/** Every word a save can contain. */
export function saveWordsOf() {
  const words = new Set(['en', 'de']);
  const collect = (value) => {
    if (typeof value === 'string') words.add(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (value && typeof value === 'object') Object.entries(value).forEach(([key, inner]) => { words.add(key); collect(inner); });
  };
  collect(sentRuns());
  collect(allTalked());
  collect(Object.values(fixture.dialogue.conversations).map(({ nodes }) => Object.keys(nodes)));
  for (const room of Object.values(fixture.rooms)) collect([room.id, ...[...room.items, ...(room.hidden ?? []), ...(room.interactions ?? []), ...(room.handoverItem ? [room.handoverItem] : [])].map(({ id }) => id)]);
  collect([fixture.arrival.tools.map(({ id }) => id), ['intro', 'search', 'found', 'carry', 'registered', 'hatch', 'welcome', 'settled'], Object.keys(fixture.lowerDeck.events)]);
  return [...words];
}
