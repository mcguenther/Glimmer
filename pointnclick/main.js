import { createApp, h } from 'vue';
import { checkGame } from './core/checkGame.js';
import { checkScene } from './core/checkScene.js';
import { checkStory, describe } from './core/checkStory.js';
import App from './App.vue';

/** `?story=test-story` plays the small story of the tests. */
const NAME = new URLSearchParams(window.location.search).get('story') ?? 'black-umbrella';

const data = import.meta.glob(['./scenes/*/scene.json', './stories/*/*.json'], { eager: true, import: 'default' });
const files = import.meta.glob(['./scenes/*/*.{svg,webp}', './stories/*/items/*.{svg,webp}'], { eager: true, query: '?url', import: 'default' });

const from = (path) => data[path];
/** The files in a folder by name; `trim` cuts the ending off. */
const picturesIn = (folder, trim) => Object.fromEntries(Object.entries(files).filter(([path]) => path.startsWith(folder))
  .map(([path, url]) => [path.slice(folder.length).replace(trim, ''), url]));

const story = from(`./stories/${NAME}/story.json`);
const texts = from(`./stories/${NAME}/texts.json`);
/** When figures move during a step's lines; a story without scenes has no such file. */
const staging = from(`./stories/${NAME}/staging.json`) ?? {};
const places = Object.keys(story.places);
const byPlace = (read) => Object.fromEntries(places.map((place) => [place, read(place)]));
const scenes = byPlace((place) => from(`./scenes/${place}/scene.json`));

const problems = [
  ...checkStory(story).findings.filter(({ level }) => level === 'error').map(describe),
  ...places.flatMap((place) => checkScene(scenes[place] ?? {}).map((problem) => `${place}: ${problem}`)),
  ...checkGame({ story, texts, scenes, staging }),
];

const game = {
  saveKey: `pointnclick:${NAME}`, story, texts, staging, scenes,
  pictures: byPlace((place) => picturesIn(`./scenes/${place}/`, '')), icons: picturesIn(`./stories/${NAME}/items/`, /\.\w+$/),
};

createApp(problems.length ? { render: () => h('ul', problems.map((problem) => h('li', problem))) } : App, problems.length ? {} : { game }).mount('#app');
