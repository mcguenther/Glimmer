import { createApp, h } from 'vue';
import { detectLanguage } from '../../src/engine/language.js';
import { fillNames } from '../core/names.js';
import data from '../stories/black-umbrella/story.json';
import texts from '../stories/black-umbrella/texts.json';
import LogicView from './LogicView.vue';
import { faultyStory, testStory } from './samples.js';

const stories = [{ id: 'black-umbrella', name: texts.title, data, texts: fillNames(texts) }, testStory, faultyStory];
const language = detectLanguage(navigator.languages);
document.documentElement.lang = language;

createApp({ render: () => h(LogicView, { stories, language }) }).mount('#app');
