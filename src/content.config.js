import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { Mission, Room, Names, RoomText, StoryText } from './content/schemas.js';

// All mission content lives in public/missions/<mission-id>/ (served as-is to the game);
// these collections read and validate it at build time.
const base = './public/missions';
const texts = (pattern) => glob({ base, pattern, generateId: ({ entry }) => entry.replace('/text/', '/').replace(/\.json$/, '') });

export const collections = {
  missions: defineCollection({
    loader: glob({ base, pattern: '*/mission.json', generateId: ({ entry }) => entry.split('/')[0] }),
    schema: Mission,
  }),
  rooms: defineCollection({
    // id: "<mission>/<room>"
    loader: glob({ base, pattern: '*/rooms/*/room.json', generateId: ({ entry }) => entry.replace(/\/rooms\//, '/').replace(/\/room\.json$/, '') }),
    schema: Room,
  }),
  // Texts, id: "<mission>/<file>"; see src/engine/missionText.js
  names: defineCollection({ loader: texts('*/text/names.json'), schema: Names }),
  roomTexts: defineCollection({ loader: texts(['*/text/*.json', '!*/text/names.json', '!*/text/story.json']), schema: RoomText }),
  storyTexts: defineCollection({ loader: texts('*/text/story.json'), schema: StoryText }),
};
