<template>
  <!-- The painted bloom glows. Until it has been watered it stands in its bush without light. -->
  <div class="garden-light pointer-events-none absolute inset-0">
    <img :src="unlit" alt="" class="unlit" :class="{ lit }" :style="view.boxStyle(box)" draggable="false" />
    <button v-if="!lit" type="button" class="scene-inspect plant" :style="view.boxStyle(spot.bbox)" :aria-label="view.sessionText.lookPot"
      @click.stop="view.interact(spot)"></button>
  </div>
</template>

<script>
import unlit from './garden/unlit.webp?url';

// Pixels of the original scene, written by tools/images/unlit_bloom.py.
const box = [380, 700, 819, 1059];

export default {
  name: 'GardenLight',
  inject: { view: 'roomView', playtest: 'playtest' },
  data: () => ({ box, unlit }),
  computed: {
    spot() { return [...this.view.room.interactions, ...this.view.room.covered ?? []].find(({ keep }) => keep); },
    /** In Ranke's isolated example the bloom is ready to be handed over. */
    lit() { return this.view.used.includes(this.spot.id) || Boolean(this.playtest.encounter); },
  },
};
</script>

<style scoped>
.unlit { position: absolute; max-width: none; user-select: none; }
.unlit.lit { opacity: 0; }
.plant { pointer-events: auto; }
@media (prefers-reduced-motion: no-preference) { .unlit { transition: opacity 1.6s ease-out; } }
</style>
