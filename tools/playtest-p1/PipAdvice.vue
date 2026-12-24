<template>
  <dialog ref="dialog" class="pip-advice" :aria-label="ui.helpTitle" @close="shown = false">
    <SpeechCard v-if="shown" class="advice" inline speaker="pip" :text="tips[level]"><template #symbol><PipPortrait /></template></SpeechCard>
    <footer>
      <small>{{ level + 1 }} / {{ tips.length }}</small>
      <button type="button" autofocus @click="$refs.dialog.close()">{{ ui.close }}</button>
      <button v-if="level < tips.length - 1" type="button" class="more" @click="level++">
        {{ level === tips.length - 2 ? ui.solution : ui.nextHint }}
      </button>
    </footer>
  </dialog>
</template>

<script>
import PipPortrait from './PipPortrait.vue';
import SpeechCard from '../../src/game/ui/SpeechCard.vue';

/** Pip's tips on one topic, one step more helpful each time. */
export default {
  name: 'PipAdvice',
  components: { PipPortrait, SpeechCard },
  inject: ['playtest', 'game'],
  props: { topic: { type: String, required: true } },
  expose: ['open'],
  data() { return { level: 0, shown: false }; },
  computed: {
    ui() { return this.playtest.ui; },
    tips() {
      const ids = this.game.roomSession.dialogue.refs.guidance[this.topic] ?? [];
      return ids.map(id => this.game.line(id).text);
    },
  },
  watch: {
    topic() { this.level = 0; this.$refs.dialog?.close(); },
  },
  methods: {
    open() {
      this.playtest.count('hints');
      this.shown = true;
      this.$refs.dialog.showModal();
    },
  },
};
</script>

<style scoped>
.pip-advice {
  margin: auto; width: min(92vw, 29rem); padding: 1.4rem; border-radius: 1rem;
  color: #fff5df; background: linear-gradient(145deg,#21434b,#0c212d);
  border: 1px solid #b99762; box-shadow: 0 1rem 4rem #01090c88; font-size: 1rem;
}
.pip-advice::backdrop { background: #04121bb5; }
.pip-advice footer { display: flex; gap: .6rem; align-items: center; }
.pip-advice small { color: #99d9d3; }
.advice .pip-portrait { width: 80%; height: auto; }
.advice { min-height: 7.4rem; margin-bottom: 1rem; }
.pip-advice button { cursor: pointer; border: 1px solid #759c99; border-radius: .6rem; padding: .7rem .85rem; }
.pip-advice .more { margin-left: auto; color: #ffda92; border-color: currentColor; }
.pip-advice button:hover { background: #30595f; }
</style>
