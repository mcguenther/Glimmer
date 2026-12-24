<template>
  <!-- Light over the shipped scene. The wrapper must not form a stacking context, or the layers could not blend with the picture. -->
  <div class="deck-light pointer-events-none absolute inset-0" :class="{ lit }">
    <img :src="images.lampOff" alt="" class="shade" draggable="false" />
    <img :src="images.litLantern" :alt="lit ? view.game.itemName(spot.needs) : ''" class="lantern" :style="view.boxStyle(boxes.lit)" draggable="false" />
    <!-- The lit picture covers the room's own patches, so what is found in it has patches of its own. -->
    <img v-for="{ id, src, box } in gone" :key="id" :src="src" alt="" class="gone" :class="{ on: lit && view.isFound(id) }"
      :style="view.boxStyle(box)" draggable="false" />
    <!-- The ship keeps the rear windows shut until its greeting. The painted shutters roll up behind the telescopes. -->
    <!-- An SVG mask, not CSS mask-image: that would fetch the mask again in CORS mode instead of using the preloaded copy. -->
    <svg class="shutters" :class="{ open }" :style="view.boxStyle(boxes.shutters)" viewBox="0 0 1680 944" preserveAspectRatio="none" aria-hidden="true">
      <mask :id="uid"><image :href="images.shutterMask" width="1680" height="944" preserveAspectRatio="none" /></mask>
      <g :mask="`url(#${uid})`">
        <image :href="images.shutters" class="blind" width="1680" height="944" preserveAspectRatio="none" />
        <image :href="images.shuttersLit" class="blind shutters-lit" width="1680" height="944" preserveAspectRatio="none" />
      </g>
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
import marbleGone from './deck/constellation-marble-gone.webp?url';
import glassesGone from './deck/reading-glasses-gone.webp?url';
import shutters from './deck/shutters.webp?url';
import shuttersLit from './deck/shutters-lit.webp?url';
// Where the shutters may be seen: the window openings, without the telescopes and the globe in front of them.
import shutterMask from './deck/shutters-mask.webp?url';

const images = { lampOff, darkness, litLantern, shutters, shuttersLit, shutterMask };

// Pixels of the original scene. The layers and their boxes come from tools/images/light_layers.mjs, the patches of
// marble and glasses from tools/images/relit_patches.py, the shutters from assets-src/stillgrund/observation-deck/shutters.py.
const boxes = { lit: [1770, 0, 2752, 1536], shutters: [1720, 214, 2751, 793] };
const gone = [
  { id: 'focusing-prism', src: prismGone, box: [2128, 890.4, 2272, 1030.3] },
  { id: 'constellation-marble', src: marbleGone, box: [2094, 1170, 2291, 1327] },
  { id: 'reading-glasses', src: glassesGone, box: [2234, 1250, 2481, 1419] },
];
const darkBox = [1560, 0, 2751, 1535];
/** Outline of what looks dark: past the big window and the armchair, down to the front table. */
const darkShape = [[1560, 0], [2752, 0], [2752, 1536], [1760, 1536], [1860, 1180], [1780, 790], [1570, 790], [1570, 690], [1660, 640], [1650, 420], [1560, 250]];
const clipPath = `polygon(${darkShape.map(([x, y]) => `${((x - 1560) / 1192 * 100).toFixed(2)}% ${(y / 1536 * 100).toFixed(2)}%`).join(', ')})`;

/** The deck's dark half: unlit until the lantern bloom stands on the table, which lights the painted room. */
export default {
  name: 'DeckLight',
  inject: { view: 'roomView', playtest: 'playtest' },
  data() { return { images, gone, uid: useId(), open: false, boxes, darkBox, clipPath, point: null }; },
  computed: {
    /** Covered until the ship's papers are tidied away. */
    spot() { return [...this.view.room.interactions, ...this.view.room.covered ?? []].find(spot => spot.unlocks); },
    lit() { return this.view.used.includes(this.spot.id); },
    prism() {
      const { items, hidden, laterSearches = [] } = this.view.room;
      const [x0, y0, x1, y1] = [...items, ...hidden, ...laterSearches.flatMap(search => search.items)].find(item => item.id === this.spot.unlocks).bbox;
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
.deck-light .shutters { position: absolute; overflow: hidden; }
/* Both paintings roll up out of the mask, which stays where it is. */
.shutters.open .blind { transform: translateY(-944px); }
.shutters-lit { opacity: 0; }
.lit .shutters-lit { opacity: 1; }
.deck-light .shade { inset: 0; width: 100%; height: 100%; mix-blend-mode: multiply; }
.deck-light .lantern, .deck-light .gone { opacity: 0; }
.deck-light.lit .lantern, .deck-light .gone.on { opacity: 1; }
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
  .deck-light .gone { transition: opacity .6s ease-out; }
  .shutters .blind { transition: transform 3s ease-in-out, opacity 1.8s ease-out; }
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
