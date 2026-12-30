import { createApp, h } from 'vue';
import { checkGame } from './core/checkGame.js';
import { checkScene } from './core/checkScene.js';
import { checkStory, describe } from './core/checkStory.js';
import { checkFigure } from './core/puppet.js';
import { castOf, withPictures } from './player/figures.js';
import App from './App.vue';

/** `?story=test-story` plays the small story of the tests; any other name starts with that part of the chapter. */
const address = new URLSearchParams(window.location.search);
const FIRST = address.get('story') ?? 'black-umbrella';

const data = import.meta.glob(['./scenes/*/scene.json', './stories/*/*.json', './figures/*/figure.json'], { eager: true, import: 'default' });
const files = import.meta.glob(['./scenes/*/*.{svg,webp}', './people/*.{svg,webp}', './figures/*/parts/*.{svg,webp}', './stories/*/items/*.{svg,webp}', './stories/*/map.{svg,webp}'], { eager: true, query: '?url', import: 'default' });

const from = (path) => data[path];
/** The files in a folder by name; `trim` cuts the ending off. */
const picturesIn = (folder, trim) => Object.fromEntries(Object.entries(files).filter(([path]) => path.startsWith(folder))
  .map(([path, url]) => [path.slice(folder.length).replace(trim, ''), url]));

/** Pictures of people are shared by all scenes, under `people/`. */
const people = Object.fromEntries(Object.entries(picturesIn('./people/', '')).map(([name, url]) => [`people/${name}`, url]));

/** Figures in moving pieces. `?figure=traveller` lets any figure that can walk take the player's place. */
const drawn = Object.entries(data).filter(([path, { views }]) => path.startsWith('./figures/') && views);
const figures = castOf(drawn.map(([path, figure]) => withPictures(figure, (file) => files[path.replace('figure.json', file)])), address.get('figure'));

function partOf(name) {
  const story = from(`./stories/${name}/story.json`);
  const texts = from(`./stories/${name}/texts.json`);
  /** When figures move during a step's lines; a story without scenes has no such file. */
  const staging = from(`./stories/${name}/staging.json`) ?? {};
  const byPlace = (read) => Object.fromEntries(Object.keys(story.places).map((place) => [place, read(place)]));
  return {
    name, saveKey: `pointnclick:${name}`, story, texts, staging, figures,
    scenes: byPlace((place) => from(`./scenes/${place}/scene.json`)),
    pictures: byPlace((place) => ({ ...people, ...picturesIn(`./scenes/${place}/`, '') })),
    icons: picturesIn(`./stories/${name}/items/`, /\.\w+$/),
    map: files[`./stories/${name}/map.svg`] ?? files[`./stories/${name}/map.webp`],
  };
}

const problemsOf = ({ name, story, texts, scenes, staging }) => [
  // Playing through every order takes seconds in a large part; `tools/check-story.mjs` does that.
  ...checkStory(story, { limit: 1 }).findings.filter(({ kind }) => kind === 'broken-link').map(describe),
  ...Object.entries(scenes).flatMap(([place, scene]) => checkScene(scene ?? {}).map((problem) => `${place}: ${problem}`)),
  ...checkGame({ story, texts, scenes, staging }),
].map((problem) => `${name}: ${problem}`);

/** The parts of the chapter, one after another. */
const parts = [];
for (let name = FIRST; name; name = parts.at(-1).story.next) parts.push(partOf(name));
const problems = [...drawn.flatMap(([path, figure]) => checkFigure(figure).map((problem) => `${path}: ${problem}`)), ...parts.flatMap(problemsOf)];

createApp(problems.length ? { render: () => h('ul', problems.map((problem) => h('li', problem))) } : App, problems.length ? {} : { parts }).mount('#app');
