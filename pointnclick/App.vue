<template>
  <Game v-bind="game" :key="part" :texts="texts" :before="before" :inert="Boolean(open)" @onward="onward">
    <template #tools="{ state, jump, language }">
      <button type="button" class="tool" @click="open = { view: 'logic', state, jump, language }">{{ language === 'de' ? 'Logik' : 'Logic' }}</button>
      <button v-if="game.texts.names" type="button" class="tool" @click="open = { view: 'names', language }">{{ language === 'de' ? 'Namen' : 'Names' }}</button>
      <select v-if="parts.length > 1" class="tool" :value="part" :aria-label="language === 'de' ? 'Teil' : 'Part'" @change="turnTo(Number($event.target.value))">
        <option v-for="(one, i) in parts" :key="one.name" :value="i">{{ one.texts.title[language] }}</option>
      </select>
    </template>
  </Game>
  <div v-if="open" class="cover" :class="{ dialog: open.view === 'names' }">
    <LogicView v-if="open.view === 'logic'" :stories="stories" :state="open.state" :language="open.language" embedded @close="open = null" @jump="start" />
    <Names v-else :names="game.texts.names" :chosen="chosen" :language="open.language" @close="open = null" @save="rename" />
  </div>
</template>

<script>
import { fillNames, tidyName } from './core/names.js';
import { restore } from './core/save.js';
import Game from './player/Game.vue';
import Names from './player/Names.vue';
import LogicView from './viewer/LogicView.vue';
import { faultyStory, testStory } from './viewer/samples.js';

/** The preview: the game, part by part, and the view of its logic on top of it. */
export default {
  name: 'PointClickPreview',
  components: { Game, LogicView, Names },
  props: { parts: { type: Array, required: true } },
  data() { return { open: null, ...this.saved() }; },
  computed: {
    game() { return this.parts[this.part]; },
    /** All parts share the names and the progress from one part to the next. */
    chapterKey() { return this.parts[0].saveKey; },
    texts() { return fillNames(this.game.texts, this.chosen); },
    /** How the part before this one ended, if it has been played. */
    before() {
      const last = this.parts[this.part - 1];
      try { return last ? restore(last.story, localStorage.getItem(`${last.saveKey}:end`)) : null; } catch { return null; }
    },
    stories() {
      const { story } = this.game;
      return [{ id: 'game', name: this.texts.title, data: story, texts: this.texts }, ...(story === testStory.data ? [] : [testStory]), faultyStory];
    },
  },
  methods: {
    saved() {
      const [{ saveKey, texts }] = this.parts;
      const read = (key) => { try { return JSON.parse(localStorage.getItem(`${saveKey}:${key}`)); } catch { return null; } };
      const names = read('names');
      const part = read('part');
      return {
        part: this.parts[part] ? part : 0,
        chosen: Object.fromEntries(Object.keys(texts.names ?? {}).map((id) => [id, tidyName(names?.[id])]).filter(([, name]) => name)),
      };
    },
    keep(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* It lasts until the page closes. */ }
    },
    rename(chosen) {
      this.chosen = chosen;
      this.open = null;
      this.keep(`${this.chapterKey}:names`, chosen);
    },
    /** The next part starts afresh with what the player brings along. */
    onward(state) {
      this.keep(`${this.game.saveKey}:end`, state);
      try { localStorage.removeItem(this.parts[this.part + 1].saveKey); } catch { /* Nothing was saved then. */ }
      this.turnTo(this.part + 1);
    },
    turnTo(part) {
      this.part = part;
      this.keep(`${this.chapterKey}:part`, part);
    },
    start(state) {
      this.open.jump(state);
      this.open = null;
    },
  },
};
</script>

<style scoped>
.cover { position: fixed; inset: 0; z-index: 10; background: #14161a; }
.dialog { display: grid; place-items: center; background: #0c0d10b3; }
</style>
