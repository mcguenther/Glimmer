<template>
  <Game v-bind="game" :inert="Boolean(open)">
    <template #tools="{ state, jump, language }">
      <button type="button" class="tool" @click="open = { state, jump, language }">{{ language === 'de' ? 'Logik' : 'Logic' }}</button>
    </template>
  </Game>
  <div v-if="open" class="logic">
    <LogicView :stories="stories" :state="open.state" :language="open.language" embedded @close="open = null" @jump="start" />
  </div>
</template>

<script>
import Game from './player/Game.vue';
import LogicView from './viewer/LogicView.vue';
import faulty from './viewer/faulty-story.json';

/** The preview: the game, and the view of its logic on top of it. */
export default {
  name: 'PointClickPreview',
  components: { Game, LogicView },
  props: { game: { type: Object, required: true } },
  data: () => ({ open: null }),
  computed: {
    stories() {
      const { story, texts } = this.game;
      const { name, data, texts: extra } = faulty;
      const added = (part) => ({ ...texts[part], ...extra[part] });
      return [
        { id: 'game', name: { de: 'Testgeschichte', en: 'Test story' }, data: story, texts },
        { id: 'faulty', name, data, texts: { ...texts, steps: added('steps'), items: added('items') } },
      ];
    },
  },
  methods: {
    start(state) {
      this.open.jump(state);
      this.open = null;
    },
  },
};
</script>

<style scoped>
.logic { position: fixed; inset: 0; z-index: 10; background: #14161a; }
</style>
