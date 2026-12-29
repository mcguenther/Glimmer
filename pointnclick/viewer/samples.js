import data from '../stories/test-story/story.json';
import texts from '../stories/test-story/texts.json';
import faulty from './faulty-story.json';

const added = (part) => ({ ...texts[part], ...faulty.texts[part] });

/** Two stories to try the view on: the small one from the tests, and one that is full of faults on purpose. */
export const testStory = { id: 'test-story', name: texts.title, data, texts };
export const faultyStory = { id: 'faulty', name: faulty.name, data: faulty.data, texts: { ...texts, steps: added('steps'), items: added('items') } };
