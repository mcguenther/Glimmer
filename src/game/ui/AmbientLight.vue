<template>
  <!-- Ambient light around the picture: its edge colours glow into the mission background (REQUIREMENTS.md).
       Decorative only. It fills its parent, in whose middle the picture sits (rooms, corridor) or would sit (map). -->
  <div class="ambient-light pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <canvas v-show="margin" ref="canvas" class="ambient-glow absolute inset-0 h-full w-full"></canvas>
  </div>
</template>

<script>
import { SCENE_RATIO } from '../../engine/layout.js';
import { bakeLight, loadImage, shaded } from './ambientPixels.js';

// Owner's choice (2026-12-22): blur 70 % and dimming 65 % of the values in the reviewed mockup.
const BLUR = 0.035 * 0.7; // of the picture width
const BRIGHTNESS = 1.45 - 0.4 * 0.65;
const SATURATION = 1.7;
const EDGE = { x: 0.03, y: 0.05 }; // share of the picture whose colours feed the glow on each side
const CELLS = 18; // samples across the picture width; the glow needs no detail
const RADIUS = 4; // box blur radius in canvas pixels
const SIGMA = Math.sqrt(((2 * RADIUS + 1) ** 2 - 1) / 4); // the blur that three such passes make
const FADE = 0.2; // shortest fade, as a share of the picture height: thin margins stay lit
const OUTER_ALPHA = 0.08;

export default {
  name: 'AmbientLight',
  props: {
    src: { type: String, required: true },
    /** Size of the picture in px. Without it: a 16:9 picture as large as the parent holds. */
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    /** For a screen without one picture: the light starts at this share of the parent, in both directions. */
    share: { type: Number, default: 0 },
    /** Full-frame layers the picture is multiplied with on screen, such as painted darkness. */
    shades: { type: Array, default: () => [] },
  },
  data: () => ({ box: { w: 0, h: 0 } }),
  computed: {
    picture() {
      const { box, share, width, height } = this;
      if (share) return { w: box.w * share, h: box.h * share };
      if (width && height) return { w: width, h: height };
      const w = Math.min(box.w, box.h * SCENE_RATIO);
      return { w, h: w / SCENE_RATIO };
    },
    /** Free space beside and above the picture; null when it fills the parent. */
    margin() {
      const x = Math.max(0, (this.box.w - this.picture.w) / 2), y = Math.max(0, (this.box.h - this.picture.h) / 2);
      return x >= 1 || y >= 1 ? { x, y } : null;
    },
    geometry() { return [this.box.w, this.box.h, this.picture.w, this.picture.h].join(); },
    sources() { return [this.src, ...this.shades].join(); },
  },
  watch: {
    geometry: { handler() { this.draw(); }, flush: 'post' },
    sources() { this.load(); },
  },
  mounted() {
    this.observer = new ResizeObserver(() => {
      this.box = { w: this.$el.clientWidth, h: this.$el.clientHeight };
    });
    this.observer.observe(this.$el);
    this.load();
  },
  beforeUnmount() {
    this.observer.disconnect();
    this.pending = null;
  },
  methods: {
    async load() {
      const pending = (this.pending = Promise.all([this.src, ...this.shades].map(loadImage)));
      const [picture, ...shades] = await pending;
      if (this.pending !== pending || !picture) return;
      this.image = shaded(picture, shades.filter(Boolean));
      this.draw();
    },
    /** How much light stays at `position` along one axis: all of it at the picture, fading outwards. */
    fade(position, margin, size) {
      if (!margin) return 1;
      const outside = Math.max(margin - position, position - (size - margin), 0);
      const reach = Math.max(margin, this.picture.h * FADE);
      return 1 - (1 - OUTER_ALPHA) * Math.min(1, outside / reach);
    },
    /** The picture, with its outermost strips stretched into the free space around it. */
    stretched() {
      const { image, margin, box } = this;
      const { w: width, h: height } = this.picture;
      const natural = { w: image.naturalWidth ?? image.width, h: image.naturalHeight ?? image.height };
      const cell = width / CELLS;
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(box.w / cell);
      canvas.height = Math.ceil(box.h / cell);
      const g = canvas.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.scale(canvas.width / box.w, canvas.height / box.h);
      // Per axis: [source start, source length, target start, target length]; the middle goes first.
      const spans = (natural, edge, start, length, end) => [
        [0, natural, start, length],
        [0, natural * edge, 0, start + cell / 2],
        [natural * (1 - edge), natural * edge, start + length - cell / 2, end - start - length + cell / 2],
      ];
      const xs = spans(natural.w, EDGE.x, margin.x, width, box.w);
      const ys = spans(natural.h, EDGE.y, margin.y, height, box.h);
      for (const [sy, sh, y, h] of ys) {
        for (const [sx, sw, x, w] of xs) g.drawImage(image, sx, sy, sw, sh, x, y, w, h);
      }
      return canvas;
    },
    draw() {
      const { image, margin, box } = this;
      if (!margin || !image) return;
      const canvas = this.$refs.canvas;
      const scale = (this.picture.w * BLUR) / SIGMA; // CSS px per canvas px
      const w = (canvas.width = Math.ceil(box.w / scale));
      const h = (canvas.height = Math.ceil(box.h / scale));
      const g = canvas.getContext('2d', { willReadFrequently: true });
      g.drawImage(this.stretched(), 0, 0, w, h);
      const pixels = g.getImageData(0, 0, w, h);
      const across = Array.from({ length: w }, (_, x) => this.fade((x + 0.5) * box.w / w, margin.x, box.w));
      const down = Array.from({ length: h }, (_, y) => this.fade((y + 0.5) * box.h / h, margin.y, box.h));
      bakeLight(pixels.data, w, h, { radius: RADIUS, saturation: SATURATION, brightness: BRIGHTNESS, alpha: (x, y) => across[x] * down[y] });
      g.putImageData(pixels, 0, 0);
    },
  },
};
</script>

<style>
/* The light breathes very slightly. */
.ambient-glow { animation: ambient-breathe 3.8s ease-in-out infinite alternate; will-change: opacity; }
@keyframes ambient-breathe { from { opacity: .78; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .ambient-glow { animation: none; }
}
</style>
