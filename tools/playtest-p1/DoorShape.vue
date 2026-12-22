<template>
  <svg class="door-shape" :class="{ lit: resonating }" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path v-if="resonating && place.gap" class="gap-light" :d="place.gap" />
    <path class="shape" :d="place.shape" />
  </svg>
</template>

<script>
/** The painted outline of a door (`corridor/places.js`): its click area, highlight and resonance light. */
export default {
  name: 'DoorShape',
  props: { place: { type: Object, required: true }, resonating: Boolean },
};
</script>

<style scoped>
.door-shape { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.shape { fill: transparent; stroke: transparent; stroke-width: 3px; stroke-linejoin: round; vector-effect: non-scaling-stroke; transition: fill .18s, stroke .18s; }
button .shape { pointer-events: auto; cursor: pointer; }
button:hover > .door-shape .shape, button:focus-visible > .door-shape .shape, .door-shape.lit .shape { fill: #ffe2a024; stroke: #ffdc97; filter: drop-shadow(0 0 .5cqw #ffbe62); }
.gap-light { fill: #ffd06e; filter: blur(1.3cqw); mix-blend-mode: screen; }
@media (prefers-reduced-motion: no-preference) {
  .gap-light { animation: resonance 1.6s ease-in-out infinite alternate; }
}
@keyframes resonance { from { opacity: .45; } to { opacity: 1; } }
</style>
