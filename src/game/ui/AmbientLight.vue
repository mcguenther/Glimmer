<template>
  <!-- Ambient light around the picture: its edge colours glow into the mission background (REQUIREMENTS.md).
       Decorative only. It fills its parent, which centres the picture at `width` x `height`. -->
  <div class="ambient-light pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <div v-show="margin" class="absolute inset-0" :style="fade('right', margin?.x, box.w)">
      <div class="absolute inset-0" :style="fade('bottom', margin?.y, box.h)">
        <canvas ref="canvas" class="ambient-glow absolute max-w-none" :style="glowStyle"></canvas>
      </div>
    </div>
  </div>
</template>

<script>
// Owner's choice (2026-12-22): blur 70 % and dimming 65 % of the values in the reviewed mockup.
const BLUR = 0.035 * 0.7; // of the picture width
const BRIGHTNESS = 1.45 - 0.4 * 0.65;
const SATURATION = 1.7;
const EDGE = { x: 0.03, y: 0.05 }; // share of the picture whose colours feed the glow on each side
const BLEED = 0.05; // of the picture width: drawn beyond the parent, so the blur does not fade at its edges
const CELLS = 18; // canvas pixels across the picture width; the glow needs no detail
const FADE = 0.2; // shortest fade, as a share of the picture height: thin margins stay lit
const OUTER_ALPHA = 0.08;

export default {
  name: 'AmbientLight',
  props: {
    src: { type: String, required: true },
    /** Size of the picture in the middle, in px. */
    width: { type: Number, required: true },
    height: { type: Number, required: true },
  },
  data: () => ({ box: { w: 0, h: 0 } }),
  computed: {
    /** Free space beside and above the picture; null when it fills the parent. */
    margin() {
      const x = Math.max(0, (this.box.w - this.width) / 2), y = Math.max(0, (this.box.h - this.height) / 2);
      return x >= 1 || y >= 1 ? { x, y } : null;
    },
    bleed() { return this.width * BLEED; },
    glowStyle() {
      return {
        left: `${-this.bleed}px`, top: `${-this.bleed}px`,
        width: `${this.box.w + 2 * this.bleed}px`, height: `${this.box.h + 2 * this.bleed}px`,
        filter: `blur(${(this.width * BLUR).toFixed(1)}px) saturate(${SATURATION}) brightness(${BRIGHTNESS.toFixed(2)})`,
      };
    },
    geometry() { return [this.box.w, this.box.h, this.width, this.height].join(); },
  },
  watch: {
    geometry: { handler() { this.draw(); }, flush: 'post' },
    src() { this.load(); },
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
    this.image.onload = null;
  },
  methods: {
    /** Fades from the picture edge outwards along one axis. */
    fade(direction, margin, size) {
      if (!margin) return {};
      const reach = Math.max(margin, this.height * FADE);
      const outer = `rgb(0 0 0 / ${OUTER_ALPHA})`;
      const image = `linear-gradient(to ${direction}, ${outer} ${margin - reach}px, #000 ${margin}px, #000 ${size - margin}px, ${outer} ${size - margin + reach}px)`;
      return { maskImage: image, WebkitMaskImage: image };
    },
    load() {
      if (this.image) this.image.onload = null;
      this.image = new Image();
      this.image.onload = () => this.draw();
      this.image.src = this.src;
    },
    /** The picture, with its outermost strips stretched into the free space around it. */
    draw() {
      const { image, margin, bleed, box, width, height } = this;
      if (!margin || !image?.naturalWidth) return;
      const canvas = this.$refs.canvas;
      const cell = width / CELLS;
      const full = { w: box.w + 2 * bleed, h: box.h + 2 * bleed };
      canvas.width = Math.ceil(full.w / cell);
      canvas.height = Math.ceil(full.h / cell);
      const g = canvas.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.scale(canvas.width / full.w, canvas.height / full.h);
      // Per axis: [source start, source length, target start, target length]; the middle goes first.
      const spans = (natural, edge, start, length, end) => [
        [0, natural, start, length],
        [0, natural * edge, 0, start + cell / 2],
        [natural * (1 - edge), natural * edge, start + length - cell / 2, end - start - length + cell / 2],
      ];
      const xs = spans(image.naturalWidth, EDGE.x, bleed + margin.x, width, full.w);
      const ys = spans(image.naturalHeight, EDGE.y, bleed + margin.y, height, full.h);
      for (const [sy, sh, y, h] of ys) {
        for (const [sx, sw, x, w] of xs) g.drawImage(image, sx, sy, sw, sh, x, y, w, h);
      }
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
