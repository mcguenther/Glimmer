import { createApp, h } from 'vue';
import { checkGame } from './core/checkGame.js';
import { checkScene } from './core/checkScene.js';
import { checkStory, describe } from './core/checkStory.js';
import Game from './player/Game.vue';

const NAME = 'test-story';

const data = import.meta.glob(['./scenes/*/scene.json', './stories/*/*.json'], { eager: true, import: 'default' });
const files = import.meta.glob(['./scenes/*/*.{svg,webp}', './stories/*/items/*.{svg,webp}'], { eager: true, query: '?url', import: 'default' });

const from = (path) => data[path];
/** The files in a folder by name; `trim` cuts the ending off. */
const picturesIn = (folder, trim) => Object.fromEntries(Object.entries(files).filter(([path]) => path.startsWith(folder))
  .map(([path, url]) => [path.slice(folder.length).replace(trim, ''), url]));

const story = from(`./stories/${NAME}/story.json`);
const texts = from(`./stories/${NAME}/texts.json`);
const places = Object.keys(story.places);
const byPlace = (read) => Object.fromEntries(places.map((place) => [place, read(place)]));
const scenes = byPlace((place) => from(`./scenes/${place}/scene.json`));

const problems = [
  ...checkStory(story).findings.filter(({ level }) => level === 'error').map(describe),
  ...places.flatMap((place) => checkScene(scenes[place] ?? {}).map((problem) => `${place}: ${problem}`)),
  ...checkGame({ story, texts, scenes }),
];

createApp({
  render: () => (problems.length
    ? h('ul', problems.map((problem) => h('li', problem)))
    : h(Game, { saveKey: `pointnclick:${NAME}`, story, texts, scenes, pictures: byPlace((place) => picturesIn(`./scenes/${place}/`, '')), icons: picturesIn(`./stories/${NAME}/items/`, /\.\w+$/) })),
}).mount('#app');
