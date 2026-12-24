<template>
  <!-- The crystal's light in one colour. Only opacity and transform move, so nothing is painted again (crystal.js). -->
  <div class="crystal-glow" :style="{ '--light': tones[tone].light }">
    <div class="light"><div class="halo" :style="halo"></div></div>
    <div class="glass" :style="place">
      <canvas ref="rest"></canvas>
      <div class="light"><canvas v-for="n in GROUPS" :key="n" ref="lit" class="facets" :style="{ '--time': 2.3 + n * 2 % 5 * .45 + 's', '--delay': -n * 1.37 + 's' }"></canvas></div>
      <div class="light panes"><div class="rise"></div></div>
      <div class="light">
        <div v-for="(style, i) in edges" :key="'e' + i" class="edge" :style="style"><div class="glint" :style="{ '--delay': -i * 1.13 + 's' }"></div></div>
        <svg v-for="(style, i) in stars" :key="'s' + i" class="star" viewBox="-1 -1.5 2 3" :style="{ ...style, '--delay': -i * 1.61 % 4.2 + 's' }"><path d="M0-1.5Q.08-.08 1 0Q.08.08 0 1.5Q-.08.08-1 0Q-.08-.08 0-1.5Z" /></svg>
      </div>
    </div>
  </div>
</template>

<script>
import { loadImage } from '../../../src/game/ui/ambientPixels.js';
import { boxStyle, edgeStyles, glass, GROUPS, paintCrystal, starStyles, tones } from './crystal.js';

export default {
  name: 'CrystalGlow',
  props: {
    picture: { type: String, required: true },
    /** A key of `tones`. */
    tone: { type: String, required: true },
  },
  data: () => ({
    GROUPS, tones, place: boxStyle(glass), halo: boxStyle({ x: 288, y: -120, width: 800, height: 860 }), edges: edgeStyles, stars: starStyles,
  }),
  watch: { picture() { this.paint(); } },
  mounted() { this.paint(); },
  methods: {
    async paint() {
      const { picture, tone } = this;
      const image = await loadImage(picture);
      if (image && picture === this.picture && this.$refs.rest) paintCrystal(image, tones[tone], this.$refs.rest, this.$refs.lit);
    },
  },
};
</script>

<style scoped>
.crystal-glow, .light, canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.halo, .glass, .edge, .star { position: absolute; }
.light { opacity: .38; }
.talking .light { opacity: 1; }
.whisper.talking .light { opacity: .72; }
.halo { background: radial-gradient(closest-side, color-mix(in srgb, var(--light) 80%, transparent), color-mix(in srgb, var(--light) 34%, transparent) 35%, transparent); }
.facets { opacity: .5; }
/* The three panes of the glass, joined by lines without width, so that the bars between them stay dark. */
.panes {
  clip-path: polygon(7.4% 8.8%, 15.9% 7.7%, 25% 6.5%, 25% 50%, 30.7% 50%, 30.7% 5.8%, 70.5% 5.8%, 70.5% 50%, 76.1% 50%, 76.1% 6.5%, 85.2% 7.7%, 92.6% 8.8%,
    92.6% 95%, 76.1% 96.5%, 76.1% 50%, 70.5% 50%, 70.5% 97.7%, 30.7% 97.7%, 30.7% 50%, 25% 50%, 25% 96.2%, 7.4% 95%);
}
.rise { display: none; height: 58%; background: linear-gradient(transparent, rgb(255 255 255 / .42) 35%, transparent); }
.edge { transform-origin: 0 50%; }
.glint { display: none; width: 25%; height: 100%; border-radius: 9em; background: #fffdf2; }
.star { fill: #fffef6; transform: scale(0); }

@media (prefers-reduced-motion: no-preference) {
  .light { transition: opacity .7s; }
  .rise, .glint { display: block; }
  .halo { animation: halo 2.4s ease-in-out infinite; }
  .facets { animation: facets var(--time) ease-in-out var(--delay) infinite; }
  .rise { animation: rise 2.4s cubic-bezier(.4, 0, .5, 1) infinite; }
  .glint { animation: glint 3.6s ease-in-out var(--delay) infinite; }
  .star { animation: star 4.2s ease-in-out var(--delay) infinite; }
  /* Nobody sees the crystal while someone else speaks. */
  .listening :is(.halo, .facets, .rise, .glint, .star) { animation-play-state: paused; }
}
@keyframes halo { 0%, 100% { opacity: .25; transform: scale(.86); } 45% { opacity: 1; transform: scale(1.06); } }
@keyframes facets { 0%, 30%, 100% { opacity: 0; } 62% { opacity: 1; } }
@keyframes rise { from { transform: translateY(180%); } to { transform: translateY(-100%); } }
@keyframes glint { 0%, 20% { opacity: 0; transform: none; } 35%, 65% { opacity: 1; } 80%, 100% { opacity: 0; transform: translateX(300%); } }
@keyframes star { 0%, 70%, 100% { transform: scale(0) rotate(-20deg); } 84% { transform: scale(1) rotate(12deg); } }
</style>
