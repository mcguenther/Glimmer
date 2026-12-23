<template>
  <button v-if="playtest.skippable" type="button" class="debug-skip" :title="label" :aria-label="label" @click.stop="$emit('skip')">
    <SkipForward aria-hidden="true" />
  </button>
</template>

<script>
import { SkipForward } from 'lucide-vue-next';

export default {
  name: 'DebugSkip',
  components: { SkipForward },
  inject: ['playtest'],
  props: { search: Boolean },
  emits: ['skip'],
  computed: {
    label() { return this.search ? this.playtest.ui.skipSearch : this.playtest.ui.skipPuzzle; },
  },
};
</script>

<style scoped>
.debug-skip {
  position: fixed; top: .4rem; right: .4rem; z-index: 40; display: grid; place-items: center;
  width: 36px; height: 36px; cursor: pointer; color: #ffe3a9;
}
.debug-skip svg {
  width: 28px; height: 28px; padding: 5px; background: #071921bf;
  border: 1px solid #e8ba7480; border-radius: 7px;
}
.debug-skip:hover svg, .debug-skip:focus-visible svg { background: #163f45; border-color: currentColor; }
</style>
