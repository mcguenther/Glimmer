<template>
  <svg class="crystal-light" data-figure="crystal" viewBox="0 0 1376 768" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <clipPath :id="ref('panes')"><polygon v-for="points in panes" :key="points" :points="points" /></clipPath>
      <radialGradient :id="ref('halo')"><stop class="lit" stop-opacity=".8" /><stop class="lit" offset=".35" stop-opacity=".34" /><stop class="lit" offset="1" stop-opacity="0" /></radialGradient>
      <linearGradient :id="ref('rise')" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="0" /><stop offset=".35" stop-color="#fff" stop-opacity=".85" /><stop class="lit" offset="1" stop-opacity="0" /></linearGradient>
    </defs>
    <ellipse class="light halo" cx="688" cy="310" rx="400" ry="430" :fill="url('halo')" />
    <g :clip-path="url('panes')"><g class="glass">
      <image :href="picture" width="1376" height="768" preserveAspectRatio="none" />
      <rect class="rest" x="600" y="60" width="176" height="500" />
      <g class="light"><polygon v-for="(points, i) in facets" :key="points" class="facet" :class="{ deep: i % 3 === 1 }" :points="points"
        :style="{ '--time': 2.3 + i * 7 % 5 * .45 + 's', '--delay': -i * 1.37 % 4 + 's' }" /></g>
      <g class="light"><rect class="rise" x="600" y="0" width="176" height="300" :fill="url('rise')" /></g>
    </g></g>
    <g class="light glints"><path v-for="(d, i) in edges" :key="d" pathLength="100" :d="d" :style="{ '--delay': -i * 1.13 + 's' }" /></g>
    <g class="light stars"><path v-for="([x, y, r], i) in stars" :key="i" :style="{ '--delay': -i * 1.61 % 4.2 + 's' }"
      :d="`M${x} ${y - r * 1.5}Q${x + 1} ${y - 1} ${x + r} ${y}Q${x + 1} ${y + 1} ${x} ${y + r * 1.5}Q${x - 1} ${y + 1} ${x - r} ${y}Q${x - 1} ${y - 1} ${x} ${y - r * 1.5}Z`" /></g>
  </svg>
</template>

<script>
import { useId } from 'vue';

// The shapes follow the crystal painted in the Core (coordinates of its 1376 × 768 picture), so the painting itself lights up.
const panes = ['628,80 644,74 644,540 613,534 613,86', '654,70 724,70 724,548 654,548', '734,74 750,80 763,86 763,534 734,542'];
const facets = [
  // left pane
  '628,85 643,143 643,250 617,200 615,145', '617,200 643,250 643,310 615,330', '615,330 643,310 643,410 617,400', '617,400 643,410 643,485 630,536 617,478',
  // middle pane
  '654,70 690,70 654,140', '690,70 724,70 723,140', '690,70 723,140 722,160 693,215 655,250 654,140', '722,160 693,215 664,297 685,280 706,330 723,300', '655,250 693,215 664,297 654,330',
  '664,297 685,280 706,330 712,400 693,430 672,390 688,350', '654,330 664,297 688,350 672,390 693,430 672,458 654,450', '706,330 723,300 723,486 712,440 693,430 712,400', '672,458 693,430 712,440 723,486 690,547 654,487',
  '654,487 690,547 654,548', '723,486 724,548 690,547',
  // right pane
  '750,83 762,150 756,200 735,145', '735,145 756,200 762,310 735,310', '735,310 762,310 757,405 750,445 735,405', '735,405 750,445 762,474 750,536 734,482',
];
const edges = ['M654 140L690 70L723 140', 'M654 487L690 547L723 486', 'M722 160L693 215L664 297', 'M615 145L628 85L643 143', 'M617 478L630 536L643 485', 'M735 143L750 83L762 150', 'M734 482L750 536L762 474'];
const stars = [[690, 72, 15], [664, 297, 12], [723, 140, 10], [628, 86, 10], [750, 445, 11], [690, 545, 14], [643, 310, 9], [756, 200, 9], [693, 430, 12]];

/**
 * The ship's heart while the ship speaks in the Core: light rises in it and its facets sparkle one after the other.
 * It goes out while someone else has the word (`listening`).
 * For the small voice (`whisper`) it turns violet. Without motion it is lit evenly.
 */
export default {
  name: 'CrystalLight',
  props: { picture: { type: String, required: true } },
  data: () => ({ uid: useId(), panes, facets, edges, stars }),
  methods: {
    ref(name) { return `crystal-${this.uid}-${name}`; },
    url(name) { return `url(#${this.ref(name)})`; },
  },
};
</script>

<style scoped>
.crystal-light { --light: #ffd48a; --deep: #a63f5c; display: block; overflow: visible; pointer-events: none; }
.crystal-light.listening { opacity: 0; }
.crystal-light.whisper { --light: #b9a0ff; --deep: #3a2aa0; }
.lit { stop-color: var(--light); }
.glass { isolation: isolate; }
.rest { fill: #e0a08c; mix-blend-mode: multiply; opacity: .55; }
.whisper .rest { fill: #8a70f2; opacity: .95; }
.light { opacity: .38; }
.talking .light { opacity: 1; }
.whisper.talking .light { opacity: .72; }
.halo { transform-box: fill-box; transform-origin: center; }
.rise { display: none; mix-blend-mode: soft-light; }
.facet { fill: var(--light); mix-blend-mode: color-dodge; opacity: .3; }
.facet.deep { --most: .36; fill: var(--deep); mix-blend-mode: multiply; }
.glints { display: none; fill: none; stroke: #fffdf2; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
.glints path { stroke-dasharray: 14 86; }
.stars { fill: #fffef6; }
.stars path { transform-box: fill-box; transform-origin: center; transform: scale(0); }

@media (prefers-reduced-motion: no-preference) {
  .crystal-light { animation: wake .7s ease-out; transition: opacity .7s; }
  .lit, .rest, .facet { transition: stop-color .8s, fill .8s, opacity .8s; }
  .light { transition: opacity .7s; }
  .rise, .glints { display: inline; }
  .halo { animation: halo 2.4s ease-in-out infinite; }
  .rise { animation: rise 2.4s cubic-bezier(.4, 0, .5, 1) infinite; }
  .facet { animation: facet var(--time) ease-in-out var(--delay) infinite; }
  .glints path { animation: glint 3.6s ease-in-out var(--delay) infinite; }
  .stars path { animation: star 4.2s ease-in-out var(--delay) infinite; }
}
@keyframes wake { from { opacity: 0; } }
@keyframes halo { 0%, 100% { stroke-opacity: 1; transform: scale(.86); fill-opacity: .25; } 45% { transform: scale(1.06); fill-opacity: 1; } }
@keyframes rise { from { transform: translateY(560px); } to { transform: translateY(-260px); } }
@keyframes facet { 0%, 30%, 100% { opacity: 0; } 62% { opacity: var(--most, .6); } }
@keyframes glint { 0%, 20% { stroke-dashoffset: 14; opacity: 0; } 35%, 65% { opacity: 1; } 80%, 100% { stroke-dashoffset: -90; opacity: 0; } }
@keyframes star { 0%, 70%, 100% { transform: scale(0) rotate(-20deg); } 84% { transform: scale(1) rotate(12deg); } }
</style>
