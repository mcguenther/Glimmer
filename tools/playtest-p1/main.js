import '@fontsource-variable/figtree';
import '@fontsource-variable/fraunces';
import './playtest.css';
import { createApp } from 'vue';
import { resolveLanguage } from '../../src/engine/language.js';
import DoorEncounter from './DoorEncounter.vue';
import Playtest from './Playtest.vue';

const params = new URLSearchParams(location.search);
if (params.get('encounter') === 'door') {
  const lang = resolveLanguage(params.get('lang'), navigator.languages);
  createApp(DoorEncounter, { lang }).mount('#playtest');
} else {
  createApp(Playtest).mount('#playtest');
}
