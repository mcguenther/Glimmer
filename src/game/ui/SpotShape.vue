<template>
  <svg class="spot-shape" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path :d="path" /></svg>
</template>

<script>
import { outlinePath } from '../../engine/outline.js';

/**
 * The painted outline of an interaction spot. Fills an element placed over the spot's box: as a mark it glows,
 * inside a button it is the click area and glows under the pointer. A spot without a `shape` gets an oval.
 */
export default {
  name: 'SpotShape',
  props: { spot: { type: Object, required: true } },
  computed: {
    path() {
      const { bbox, shape } = this.spot, [x0, y0, x1, y1] = bbox;
      return outlinePath(bbox, shape ?? [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    },
  },
};
</script>

<style>
.spot-shape { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.spot-shape path { fill: none; stroke: transparent; stroke-width: 4px; stroke-linejoin: round; vector-effect: non-scaling-stroke; transition: stroke .18s; }
button:has(> .spot-shape) { pointer-events: none; }
button > .spot-shape path { pointer-events: all; cursor: pointer; }
.spot-mark > .spot-shape path, button:is(:hover, :focus-visible) > .spot-shape path {
  stroke: color-mix(in srgb, var(--c-glow) 72%, #fff);
  filter: drop-shadow(0 0 .14em #2b1206) drop-shadow(0 0 .2em #2b1206b0) drop-shadow(0 0 .7em var(--c-glow));
}
.glimmer-scene button:has(> .spot-shape):focus-visible { outline: none; }
</style>
