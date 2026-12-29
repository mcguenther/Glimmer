import { createApp, h } from 'vue';
import { detectLanguage } from '../../src/engine/language.js';
import data from '../stories/test-story/story.json';
import texts from '../stories/test-story/texts.json';
import faulty from './faulty-story.json';
import LogicView from './LogicView.vue';

const stories = [
  { id: 'test-story', name: { de: 'Testgeschichte', en: 'Test story' }, data, texts },
  { id: 'faulty-story', name: faulty.name, data: faulty.data, texts: { ...texts, steps: { ...texts.steps, ...faulty.texts.steps }, items: { ...texts.items, ...faulty.texts.items } } },
];
const language = detectLanguage(navigator.languages);
document.documentElement.lang = language;

createApp({ render: () => h(LogicView, { stories, language }) }).mount('#app');
