import { fileURLToPath } from 'node:url';
import { freezeDialogue } from '../../src/engine/dialogue.js';
import { loadFixture } from './loadFixture.js';

const moduleId = 'virtual:glimmer-playtest';
const enginePath = fileURLToPath(new URL('../../src/engine/dialogue.js', import.meta.url)).replaceAll('\\', '/');

/** The module every adventure page reads its story from. */
export function adventureModule({ fixture, passages, revision, released = false }) {
  return {
    name: 'glimmer-adventure',
    resolveId(id) { return id === moduleId ? '\0' + moduleId : null; },
    load(id) {
      if (id !== '\0' + moduleId) return null;
      return `import { freezeDialogue } from ${JSON.stringify(`/@fs/${enginePath}`)};
        export const fixture = ${JSON.stringify(fixture)};
        freezeDialogue(fixture.dialogue);
        export const passages = ${JSON.stringify(passages)};
        export const revision = ${JSON.stringify(revision)};
        export const released = ${released};`;
    },
  };
}

/**
 * Saves of the published game carry this instead of a Git revision, so an update keeps them.
 * Raise it only when older saves can no longer be continued.
 */
export const SAVE_REVISION = 'act-1b';

/** What players get: the story without speaker examples, their lines and the script entries. */
export function releasedStory({ fixture }) {
  const { lines, examples, ...dialogue } = fixture.dialogue;
  const kept = Object.fromEntries(Object.entries(lines).filter(([id]) => !id.startsWith('adventure.encounter.')));
  const handovers = Object.fromEntries(Object.entries(dialogue.handovers)
    .filter(([id]) => !Object.values(examples).some(({ handoverId }) => handoverId === id)));
  // Only who speaks in this story: the preview also knows a character of a later act.
  const speakers = new Set(Object.values(kept).map(({ speaker }) => speaker));
  const cast = Object.fromEntries(Object.entries(fixture.mission.cast).filter(([id]) => speakers.has(id)));
  return {
    fixture: { ...fixture, mission: { ...fixture.mission, cast }, dialogue: freezeDialogue({ ...dialogue, handovers, lines: kept, examples: {} }) },
    passages: { version: null, events: [], plans: [] }, revision: SAVE_REVISION, released: true,
  };
}

/** For the site build. Its media already lie in `public/`. */
export const publishedAdventure = () => adventureModule(releasedStory(loadFixture()));
