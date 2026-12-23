<template>
  <div class="notice" role="status">
    <span>{{ text }}</span>
    <button v-if="undo" type="button" @click="$emit('undo'); $emit('gone')"><Undo2 aria-hidden="true" />{{ undo }}</button>
  </div>
</template>

<script>
import { Undo2 } from 'lucide-vue-next';

/** A short message at the top that goes away by itself, with a way back where there is one. */
export default {
  name: 'NoticeBar',
  components: { Undo2 },
  props: { text: { type: String, required: true }, undo: { type: String, default: '' } },
  emits: ['undo', 'gone'],
  mounted() { this.timer = setTimeout(() => this.$emit('gone'), this.undo ? 9000 : 4500); },
  beforeUnmount() { clearTimeout(this.timer); },
};
</script>

<style scoped>
.notice {
  position: fixed; z-index: 40; top: 1rem; left: 50%; transform: translateX(-50%);
  display: flex; align-items: center; gap: .9rem; min-height: 3.25rem; width: max-content; max-width: calc(100% - 2rem);
  padding: .4rem 1.1rem; border-radius: .7rem; font-weight: 700; color: #2d2113; background: #f8ecce; box-shadow: 0 .5rem 2rem #000a;
}
button {
  display: flex; align-items: center; gap: .4em; min-height: 44px; margin-right: -.6rem; padding: 0 .9rem;
  border: 1px solid #b08a52; border-radius: .5rem; background: #fff8e6; cursor: pointer;
}
button:hover { background: #fff; }
svg { width: 1.2em; height: 1.2em; }
</style>
