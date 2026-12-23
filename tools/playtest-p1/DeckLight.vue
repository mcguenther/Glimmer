<template>
  <!-- Light over the shipped scene. The wrapper must not form a stacking context, or the layers could not blend with the picture. -->
  <div class="deck-light pointer-events-none absolute inset-0" :class="{ lit }">
    <img :src="images.lampOff" alt="" class="shade" draggable="false" />
    <img :src="images.litLantern" :alt="lit ? view.game.itemName(spot.needs) : ''" class="lantern" :style="view.boxStyle(boxes.lit)" draggable="false" />
    <img :src="images.prismGone" alt="" class="prism-gone" :class="{ on: lit && view.isFound(spot.unlocks) }"
      :style="view.boxStyle(boxes.prismGone)" draggable="false" />
    <!-- The ship keeps the rear windows shut until its greeting. Telescopes in front of them stay visible. -->
    <svg class="shutters" :class="{ open }" viewBox="0 0 1376 768" preserveAspectRatio="none" aria-hidden="true">
      <template v-for="(pane, i) in shutters" :key="i">
        <clipPath :id="uid + i"><path :d="pane.glass" clip-rule="evenodd" /></clipPath>
        <g :clip-path="`url(#${uid}${i})`"><g class="blind"><path v-for="(slat, n) in pane.slats" :key="n" :d="slat" :fill="n % 2 ? '#3b3038' : '#473a40'" /></g></g>
      </template>
    </svg>
    <img :src="images.darkness" alt="" class="shade darkness" :style="torch && { maskImage: hole, WebkitMaskImage: hole }" draggable="false" />
    <template v-if="!lit">
      <!-- Overlay at most doubles the light and never burns out, so two of them add up. -->
      <template v-if="torch"><div v-for="n in 2" :key="n" class="torch" :style="{ backgroundImage: glow }" aria-hidden="true"></div></template>
      <button v-if="view.searching" type="button" class="scene-inspect dark-area" :style="[view.boxStyle(darkBox), { clipPath }]"
        :aria-label="view.sessionText.lookDark" @focus="lightTable" @blur="point = null" @click.stop="view.interact(spot)"></button>
    </template>
    <!-- It hints at the prism in the dark and points at it again once the light is on. -->
    <div v-if="!lit || view.revealItem" class="glint" :style="glintStyle" aria-hidden="true"></div>
  </div>
</template>

<script>
import { useId } from 'vue';
import lampOff from './deck/lamp-off.webp?url';
import darkness from './deck/dark.webp?url';
import litLantern from './deck/lit.webp?url';
import prismGone from './deck/prism-gone.webp?url';

const images = { lampOff, darkness, litLantern, prismGone };

// Pixels of the original scene. The layers and their boxes come from tools/images/light_layers.mjs.
const boxes = { lit: [1769.6, 0, 2751, 1535], prismGone: [2128.8, 890.1, 2270.5, 1028.5] };
const darkBox = [1560, 0, 2751, 1535];
/** Outline of what looks dark: past the big window and the armchair, down to the front table. */
const darkShape = [[1560, 0], [2752, 0], [2752, 1536], [1760, 1536], [1860, 1180], [1780, 790], [1570, 790], [1570, 690], [1660, 640], [1650, 420], [1560, 250]];
const clipPath = `polygon(${darkShape.map(([x, y]) => `${((x - 1560) / 1192 * 100).toFixed(2)}% ${(y / 1536 * 100).toFixed(2)}%`).join(', ')})`;

/** Glass of the four rear windows in the 1376 × 768 picture; `left` and `right` are `[x, top, bottom]` of its edges. */
const shutters = [
  { glass: 'M1213 241L1227 231L1226 313L1213 318Z', left: [1213, 241, 318], right: [1227, 231, 314], count: 9 },
  { glass: 'M1247 215L1285 185L1282 346L1246 332ZM1247 312L1269 297L1275 308L1247 324Z', left: [1246, 215, 333], right: [1285, 185, 346], count: 13 },
  { glass: 'M1331 153L1376 117L1376 388L1323 367Z', left: [1323, 158, 367], right: [1376, 117, 388], count: 17 },
  { glass: 'M911 311L928 314L932 326L975 320L977 309L959 300L963 290L995 304C995 270 992 252 980 235C966 218 948 212 934 221C919 232 912 262 911 311Z', left: [908, 214, 326], right: [996, 214, 322], count: 13 },
].map(({ glass, left: [x0, top0, bottom0], right: [x1, top1, bottom1], count }) => {
  const at = (top, bottom, n) => (top + (bottom - top) * n / count).toFixed(1);
  return { glass, slats: Array.from({ length: count }, (_, n) =>
    `M${x0} ${at(top0, bottom0, n)}L${x1} ${at(top1, bottom1, n)}L${x1} ${at(top1, bottom1, n + 1)}L${x0} ${at(top0, bottom0, n + 1)}Z`) };
});

/** The deck's dark half: unlit until the lantern bloom stands on the table, which lights the painted room. */
export default {
  name: 'DeckLight',
  inject: { view: 'roomView', playtest: 'playtest' },
  data() { return { images, uid: useId(), shutters, open: false, boxes, darkBox, clipPath, point: null }; },
  computed: {
    spot() { return this.view.room.interactions.find(spot => spot.unlocks); },
    lit() { return this.view.used.includes(this.spot.id); },
    prism() {
      const [x0, y0, x1, y1] = this.view.room.items.find(item => item.id === this.spot.unlocks).bbox;
      return { x: (x0 + x1) / 2 / this.view.size.w, y: (y0 + y1) / 2 / this.view.size.h };
    },
    glintStyle() { return { left: `${this.prism.x * 100}%`, top: `${this.prism.y * 100}%` }; },
    /** The carried bloom lights the dark around the pointer or finger. */
    torch() { return !this.lit && this.view.selectedInv === this.spot.needs && this.point; },
    circle() {
      const { w, h } = this.view.size;
      return `ellipse 20% ${20 * w / h}% at ${this.point.x * 100}% ${this.point.y * 100}%`;
    },
    hole() { return `radial-gradient(${this.circle}, transparent 12%, #0006 50%, #000)`; },
    glow() { return `radial-gradient(${this.circle}, #ffe6b4, #ffd08c99 45%, transparent)`; },
  },
  watch: {
    /** The light around the picture darkens with it. */
    lit: { immediate: true, handler(lit) { this.view.shades = lit ? [lampOff] : [lampOff, darkness]; } },
  },
  mounted() {
    // Drawn once closed, so they can be seen opening for the greeting.
    if (this.playtest.facts.complete) this.open = true;
    else if (this.playtest.shuttersOpen) this.opening = setTimeout(() => { this.open = true; }, 500);
    this.scene = this.$el.closest('.glimmer-scene');
    for (const type of ['pointermove', 'pointerdown', 'pointerleave']) this.scene.addEventListener(type, this.follow);
  },
  beforeUnmount() {
    clearTimeout(this.opening);
    this.view.shades = [];
    for (const type of ['pointermove', 'pointerdown', 'pointerleave']) this.scene.removeEventListener(type, this.follow);
  },
  methods: {
    follow(event) {
      // A lifted finger leaves the light where it was, so the spot under it becomes visible.
      if (event.type === 'pointerleave') {
        if (event.pointerType === 'mouse') this.point = null;
        return;
      }
      const { left, top, width, height } = this.scene.getBoundingClientRect();
      this.point = { x: (event.clientX - left) / width, y: (event.clientY - top) / height };
    },
    /** With the keyboard there is no pointer: show the table instead. */
    lightTable(event) { if (event.target.matches(':focus-visible')) this.point = this.prism; },
  },
};
</script>

<style>
.deck-light > img { position: absolute; max-width: none; user-select: none; }
.shutters { position: absolute; inset: 0; width: 100%; height: 100%; }
.shutters path { stroke: #1b1519; stroke-width: 1; }
.shutters.open .blind { transform: translateY(-300px); }
.deck-light .shade { inset: 0; width: 100%; height: 100%; mix-blend-mode: multiply; }
.deck-light .lantern, .deck-light .prism-gone { opacity: 0; }
.deck-light.lit .lantern, .deck-light .prism-gone.on { opacity: 1; }
.deck-light.lit .darkness { opacity: 0; }
/* The glow stays out of the half that has its own lamp. */
.torch {
  position: absolute;
  inset: 0;
  mix-blend-mode: overlay;
  -webkit-mask-image: linear-gradient(90deg, transparent 50%, #000 66%);
  mask-image: linear-gradient(90deg, transparent 50%, #000 66%);
}
.glint {
  position: absolute;
  width: 3.4%;
  aspect-ratio: 1;
  translate: -50% -70%;
  opacity: .35;
  background:
    radial-gradient(ellipse 50% 5% at center, #eaf6ff, transparent),
    radial-gradient(ellipse 5% 50% at center, #eaf6ff, transparent),
    radial-gradient(circle at center, #b9dcff88, transparent 40%);
}
.lit .glint { opacity: .8; }
.dark-area { pointer-events: auto; border-radius: 0; touch-action: none; }
/* An outline would be cut off by the shape, so a ring marks the table. */
.glimmer-scene .dark-area:focus-visible {
  outline: none;
  background: radial-gradient(ellipse 25% 20% at 58% 60%, transparent 93%, #ffdc97 95% 98%, transparent);
}
@media (prefers-reduced-motion: no-preference) {
  .deck-light .lantern, .deck-light .darkness { transition: opacity 1.8s ease-out; }
  .deck-light .prism-gone { transition: opacity .6s ease-out; }
  .shutters .blind { transition: transform 3s ease-in-out; }
  .glint { animation: deck-glint 7s ease-in-out infinite; }
  .lit .glint { animation-duration: 2.4s; }
  @keyframes deck-glint {
    0%, 78%, 100% { opacity: 0; transform: scale(.4) rotate(-12deg); }
    86% { opacity: .9; transform: scale(1) rotate(0deg); }
    91% { opacity: .25; transform: scale(.7) rotate(4deg); }
    95% { opacity: .6; transform: scale(.85) rotate(8deg); }
  }
}
</style>
