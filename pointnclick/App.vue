<template>
  <Game v-bind="game" :texts="texts" :inert="Boolean(open)">
    <template #tools="{ state, jump, language }">
      <button type="button" class="tool" @click="open = { view: 'logic', state, jump, language }">{{ language === 'de' ? 'Logik' : 'Logic' }}</button>
      <button v-if="game.texts.names" type="button" class="tool" @click="open = { view: 'names', language }">{{ language === 'de' ? 'Namen' : 'Names' }}</button>
    </template>
  </Game>
  <div v-if="open" class="cover" :class="{ dialog: open.view === 'names' }">
    <LogicView v-if="open.view === 'logic'" :stories="stories" :state="open.state" :language="open.language" embedded @close="open = null" @jump="start" />
    <Names v-else :names="game.texts.names" :chosen="chosen" :language="open.language" @close="open = null" @save="rename" />
  </div>
</template>

<script>
import { fillNames, tidyName } from './core/names.js';
import Game from './player/Game.vue';
import Names from './player/Names.vue';
import LogicView from './viewer/LogicView.vue';
import { faultyStory, testStory } from './viewer/samples.js';

/** The preview: the game, and the view of its logic on top of it. */
export default {
  name: 'PointClickPreview',
  components: { Game, LogicView, Names },
  props: { game: { type: Object, required: true } },
  data() { return { open: null, chosen: this.load() }; },
  computed: {
    texts() { return fillNames(this.game.texts, this.chosen); },
    stories() {
      const { story } = this.game;
      return [{ id: 'game', name: this.texts.title, data: story, texts: this.texts }, ...(story === testStory.data ? [] : [testStory]), faultyStory];
    },
  },
  methods: {
    load() {
      try {
        const saved = JSON.parse(localStorage.getItem(`${this.game.saveKey}:names`));
        return Object.fromEntries(Object.keys(this.game.texts.names ?? {}).map((id) => [id, tidyName(saved?.[id])]).filter(([, name]) => name));
      } catch { return {}; }
    },
    rename(chosen) {
      this.chosen = chosen;
      this.open = null;
      try { localStorage.setItem(`${this.game.saveKey}:names`, JSON.stringify(chosen)); } catch { /* The names last until the page closes. */ }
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
