import { createApp, h } from 'vue';
import { checkScene } from './core/checkScene.js';
import Stage from './player/Stage.vue';

const NAME = 'test-room';

const scenes = import.meta.glob('./scenes/*/scene.json', { eager: true, import: 'default' });
const files = import.meta.glob('./scenes/*/*.{svg,webp}', { eager: true, query: '?url', import: 'default' });

const folder = `./scenes/${NAME}/`;
const scene = scenes[`${folder}scene.json`];
const pictures = Object.fromEntries(Object.entries(files)
  .filter(([path]) => path.startsWith(folder))
  .map(([path, url]) => [path.slice(folder.length), url]));
const problems = scene ? checkScene(scene) : [`${NAME}: scene.json is missing`];

createApp({
  render: () => (problems.length
    ? h('ul', problems.map((problem) => h('li', problem)))
    : h(Stage, { scene, pictures })),
}).mount('#app');
