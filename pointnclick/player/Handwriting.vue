<template>
  <!-- Words written with a finger on a fogged pane: the breath first, then stroke after stroke. -->
  <svg class="pane" :class="{ writing }" :viewBox="`${-MARGIN[0]} ${-MARGIN[1]} ${drawn.width + 2 * MARGIN[0]} ${drawn.height + 2 * MARGIN[1]}`" role="img" :aria-label="text">
    <defs>
      <filter id="breath" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="13" /></filter>
      <mask id="wiped" maskUnits="userSpaceOnUse" :x="-MARGIN[0]" :y="-MARGIN[1]" :width="drawn.width + 2 * MARGIN[0]" :height="drawn.height + 2 * MARGIN[1]">
        <path :d="cloud" fill="#fff" filter="url(#breath)" />
        <g class="strokes" stroke="#000" stroke-width="15"><path v-for="(stroke, i) in drawn.strokes" :key="i" :d="stroke.path" :transform="stroke.transform" :style="delay(i)" pathLength="1" /></g>
        <g class="drops" stroke="#000" stroke-width="5"><path v-for="(d, i) in drops" :key="d" :d="d" :style="delay(drawn.strokes.length + i * 3)" pathLength="1" /></g>
      </mask>
    </defs>
    <rect class="fog" :x="-MARGIN[0]" :y="-MARGIN[1]" :width="drawn.width + 2 * MARGIN[0]" :height="drawn.height + 2 * MARGIN[1]" fill="#dbe7ff" mask="url(#wiped)" />
    <!-- The wet rim that a finger leaves makes the strokes readable in front of anything. -->
    <g class="strokes" stroke="#14255e" stroke-width="12" opacity=".8"><path v-for="(stroke, i) in drawn.strokes" :key="i" :d="stroke.path" :transform="stroke.transform" :style="delay(i)" pathLength="1" /></g>
  </svg>
</template>

<script>
import { strokesOf } from '../core/handwriting.js';

/** The time until the pane is fogged, and for each stroke. */
const BREATH_MS = 700;
const STROKE_MS = 135;

export default {
  name: 'PointClickHandwriting',
  props: {
    text: { type: String, required: true },
    /** Being written at this moment; otherwise the words are already there. */
    writing: Boolean,
  },
  created() { this.MARGIN = [52, 46]; },
  computed: {
    drawn() { return strokesOf(this.text); },
    /** A breath: a few round lobes, never a neat oval. */
    cloud() {
      const { width: w, height: h } = this.drawn;
      return `M-22 ${h * .3}C-30 -26 ${w * .2} -30 ${w * .34} -18C${w * .5} -36 ${w * .82} -32 ${w * .9} -8C${w + 34} -2 ${w + 30} ${h * .42} ${w + 16} ${h * .55}C${w + 34} ${h * .9} ${w * .86} ${h + 34} ${w * .66} ${h + 18}C${w * .5} ${h + 36} ${w * .2} ${h + 32} ${w * .12} ${h + 12}C-34 ${h + 14} -34 ${h * .62} -22 ${h * .3}Z`;
    },
    /** Two drops run down from the letters. */
    drops() {
      const { width: w, height: h } = this.drawn;
      return [`M${w * .28} ${h - 6}l1 34`, `M${w * .69} ${h - 6}l-1 22`];
    },
  },
  methods: {
    delay(i) { return this.writing ? { animationDelay: `${BREATH_MS + i * STROKE_MS}ms`, animationDuration: `${STROKE_MS * 1.1}ms` } : null; },
  },
};
</script>

<style scoped>
.pane { position: absolute; inset: 0; width: 100%; height: 100%; }
.fog { opacity: .86; }
.strokes, .drops { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.writing .fog { animation: breathe .7s ease-out backwards; }
.writing path[pathLength] { stroke-dasharray: 1.02; animation: draw linear backwards; }
@keyframes breathe { from { opacity: 0; } }
@keyframes draw { from { stroke-dashoffset: 1.02; visibility: hidden; } to { stroke-dashoffset: 0; } }
</style>
