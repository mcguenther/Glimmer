<template>
  <button type="button" class="pip-help" :aria-label="playtest.ui.helpTitle" @click="open">
    <PipPortrait />{{ playtest.ui.help }}
  </button>
  <PipAdvice ref="advice" :topic="topic" />
</template>

<script>
import PipAdvice from './PipAdvice.vue';
import PipPortrait from './PipPortrait.vue';

/** Asks Pip for tips inside a puzzle. In the bar Pip himself is the button (`PanelFrame`). */
export default {
  name: 'PipHelp',
  components: { PipAdvice, PipPortrait },
  inject: ['playtest'],
  props: { topic: { type: String, required: true } },
  emits: ['ask'],
  methods: {
    open() {
      this.$emit('ask');
      this.$refs.advice.open();
    },
  },
};
</script>

<style scoped>
.pip-help { display: flex; align-items: center; padding: .5rem; gap: .4rem; cursor: pointer; }
.pip-help .pip-portrait { width: 2.2rem; }
.pip-help:hover { background: #30595f; }
</style>
