<template>
  <button type="button" class="pip-help" :class="{ compact, mascot: !compact }" :aria-label="ui.helpTitle" @click="open">
    <img :src="playtest.portrait" alt="" />{{ ui.help }}
  </button>
  <dialog ref="dialog" class="pip-advice" :aria-label="ui.helpTitle">
    <header><img :src="playtest.portrait" alt="" />Pip <small>{{ level + 1 }} / {{ tips.length }}</small></header>
    <p aria-live="polite">{{ tips[level] }}</p>
    <footer>
      <button type="button" autofocus @click="$refs.dialog.close()">{{ ui.close }}</button>
      <button v-if="level < tips.length - 1" type="button" class="more" @click="level++">
        {{ level === tips.length - 2 ? ui.solution : ui.nextHint }}
      </button>
    </footer>
  </dialog>
</template>

<script>
import { guidance } from './guidance.js';

export default {
  name: 'PipHelp',
  inject: ['playtest'],
  props: { compact: Boolean, circuit: Boolean },
  emits: ['ask'],
  data() { return { level: 0 }; },
  computed: {
    ui() { return this.playtest.ui; },
    topic() { return this.circuit ? 'wiring' : this.compact ? 'sliders' : this.playtest.objective; },
    tips() { return guidance[this.playtest.lang][this.topic] ?? [this.playtest.cue]; },
  },
  watch: {
    topic() { this.level = 0; this.$refs.dialog?.close(); },
  },
  methods: {
    open() {
      this.$emit('ask');
      this.$refs.dialog.showModal();
    },
  },
};
</script>

<style scoped>
.pip-help {
  flex: none; display: grid; justify-items: center; align-content: center;
  font-weight: bold; color: #97eddb; cursor: pointer; font-size: .82em;
  border: 1px solid #54777b; border-radius: .7em; background: #10232e;
  width: 4.65rem; height: 6rem;
}
.pip-help img { width: 3.5rem; }
.pip-help.compact { width: auto; height: auto; display: flex; padding: .5rem; gap: .4rem; }
.compact img { width: 1.8rem; }
.pip-advice {
  margin: auto; width: min(92vw, 29rem); padding: 1.4rem; border-radius: 1rem;
  color: #fff5df; background: linear-gradient(145deg,#21434b,#0c212d);
  border: 1px solid #b99762; box-shadow: 0 1rem 4rem #01090c88; font-size: 1rem;
}
.pip-advice::backdrop { background: #04121bb5; }
.pip-advice header, .pip-advice footer { display: flex; gap: .6rem; align-items: center; }
.pip-advice header { font-size: 1.25rem; font-weight: bold; color: #ffda92; }
.pip-advice img { width: 3rem; }
.pip-advice small { margin-left: auto; color: #99d9d3; }
.pip-advice p { margin: 1rem 0 1.5rem; line-height: 1.45; min-height: 4.35em; }
.pip-advice button { cursor: pointer; border: 1px solid #759c99; border-radius: .6rem; padding: .7rem .85rem; }
.pip-advice .more { margin-left: auto; color: #ffda92; border-color: currentColor; }
.pip-help:hover, .pip-advice button:hover { background: #30595f; }
</style>
