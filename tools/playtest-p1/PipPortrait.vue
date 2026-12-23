<template>
  <!-- `data-figure` marks the figures of a scene; a portrait on a control is none of them. -->
  <SceneFigure id="pip" guest class="pip-portrait" :class="{ blinks }" :data-figure="null" />
</template>

<script>
import SceneFigure from './figures/SceneFigure.vue';

/** Pip as in the dialogues, small and at rest on a control. At most he blinks, and not while the control waits. */
export default {
  name: 'PipPortrait',
  components: { SceneFigure },
  props: { blinks: Boolean },
};
</script>

<style scoped>
.pip-portrait { flex: none; aspect-ratio: 960 / 730; }
.pip-portrait :deep(:is(.hovering, .rotor, .eye)) { animation: none; }
@media (prefers-reduced-motion: no-preference) {
  .pip-portrait.blinks :deep(.eye) { animation: portrait-blink 9s infinite; }
  [inert] .pip-portrait.blinks :deep(.eye) { animation: none; }
}
/* Two blinks at uneven distances, so that it does not look like a clock. */
@keyframes portrait-blink { 0%, 62%, 65%, 95%, 98%, 100% { transform: none; } 63.5%, 96.5% { transform: scaleY(.07); } }
</style>
