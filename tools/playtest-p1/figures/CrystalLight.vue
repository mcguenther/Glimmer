<template>
  <div class="crystal-light" data-figure="crystal" aria-hidden="true">
    <Transition name="tone"><CrystalGlow :key="tone" :picture="picture" :tone="tone" /></Transition>
  </div>
</template>

<script>
import CrystalGlow from './CrystalGlow.vue';

/**
 * The ship's heart while the ship speaks in the Core: light rises in it and its facets sparkle one after the other.
 * It goes out while someone else has the word (`listening`).
 * For the small voice (`whisper`) it turns violet. Without motion it is lit evenly.
 */
export default {
  name: 'CrystalLight',
  components: { CrystalGlow },
  props: { picture: { type: String, required: true }, whisper: Boolean },
  computed: { tone() { return this.whisper ? 'whisper' : 'ship'; } },
};
</script>

<style scoped>
.crystal-light { pointer-events: none; }
.crystal-light.listening { opacity: 0; }
@media (prefers-reduced-motion: no-preference) {
  .crystal-light { animation: wake .7s ease-out; transition: opacity .7s; }
  /* The new colour fades in over the old one. */
  .tone-enter-active { z-index: 1; transition: opacity .8s; }
  .tone-enter-from { opacity: 0; }
  .tone-leave-active { transition: opacity .1s .8s; }
  .tone-leave-to { opacity: 0; }
}
@keyframes wake { from { opacity: 0; } }
</style>
