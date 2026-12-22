<template>
  <section class="closeup" :aria-label="ui.inspectLift">
    <div class="closeup-view">
      <!-- Temporary drawing until the painted close-up exists. The hit areas below use the same coordinates. -->
      <svg viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="lift-wall" x2="1" y2="1"><stop stop-color="#1c464b" /><stop offset=".6" stop-color="#28585a" /><stop offset="1" stop-color="#173439" /></linearGradient>
          <linearGradient id="lift-brass" x2="0" y2="1"><stop stop-color="#d9ab69" /><stop offset="1" stop-color="#835728" /></linearGradient>
          <radialGradient id="lift-lamp"><stop stop-color="#ffd68a" stop-opacity=".5" /><stop offset="1" stop-color="#ffd68a" stop-opacity="0" /></radialGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#lift-wall)" />
        <path d="M640 0q-40 450 0 900M1370 0q50 450 0 900" stroke="#0f2c32" stroke-width="14" fill="none" />
        <circle cx="1450" cy="90" r="620" fill="url(#lift-lamp)" />
        <!-- The cage: dark while out of service. -->
        <path d="M0 40h470q70 0 70 90v770H0Z" fill="#7d5a33" />
        <path d="M0 90h430q60 0 60 70v740H0Z" :fill="ready ? '#c98f45' : '#0a1c21'" />
        <g stroke="url(#lift-brass)" stroke-width="16" fill="none">
          <path v-for="x in ready ? [30, 60, 90] : [40, 130, 220, 310, 400, 480]" :key="x" :d="`M${x} 90V900`" />
          <path v-if="!ready" d="M40 170 480 430M40 430 480 690M40 690l400 210M480 170 40 430M480 430 40 690M480 690 80 900" stroke-width="9" />
        </g>
        <!-- Control panel -->
        <rect x="800" y="110" width="430" height="350" rx="34" fill="#4b3420" stroke="url(#lift-brass)" stroke-width="16" />
        <g fill="#c4955a"><circle v-for="[x, y] in [[840, 150], [1190, 150], [840, 420], [1190, 420]]" :key="x + '-' + y" :cx="x" :cy="y" r="9" /></g>
        <circle cx="940" cy="200" r="32" :fill="ready ? '#93f3c9' : '#e2583c'" stroke="#e3bd7e" stroke-width="8" />
        <circle cx="940" cy="335" r="66" fill="url(#lift-brass)" stroke="#5a3b1b" stroke-width="6" />
        <path v-if="!ready" d="M940 306a17 17 0 0 0-10 31l-7 34h34l-7-34a17 17 0 0 0-10-31Z" fill="#160e08" />
        <g v-else fill="none" stroke="#c9d3d1" stroke-width="12"><circle cx="940" cy="335" r="27" /><path d="M940 308v-6" /></g>
        <rect x="1085" y="200" width="40" height="200" rx="20" fill="#23170d" />
        <g :transform="ready ? 'translate(0 -110)' : null"><path d="M1105 330v-20" stroke="#d6c3a0" stroke-width="16" /><circle cx="1105" cy="350" r="34" fill="#b5503a" stroke="#6d2a1d" stroke-width="6" /></g>
        <!-- Slot through which the key slipped down -->
        <path d="M900 472h130l-12 46h-106Z" fill="#0b181b" />
        <!-- Maintenance opening with its grille -->
        <rect x="770" y="530" width="490" height="270" rx="20" fill="#08161a" stroke="#8d6a40" stroke-width="16" />
        <path d="M790 745q230-34 450 0v36H790Z" fill="#25363a" />
        <g v-if="keyVisible" transform="translate(1000 728) rotate(-9)" stroke="#e6eae6" stroke-width="13" fill="none" class="shine">
          <circle cx="-52" r="25" /><path d="M-26 0H78M50 0v23M74 0v25" />
        </g>
        <g stroke="#b48a55" stroke-width="15"><path v-for="x in [850, 932, 1014, 1096, 1178]" :key="x" :d="`M${x} 538V792`" /><path d="M778 622h474" /></g>
        <g fill="#6b4a5a"><path d="M1330 900q-10-170 90-190t180 40v150Z" /></g>
        <path d="M0 900q180-60 380-46l70 46Z" fill="#8a4a3c" />
      </svg>
      <template v-if="!playtest.conversing">
        <button type="button" class="lift-spot" :style="place([780, 90, 1250, 480])" data-spot="lift-panel" @click="$emit('inspect', 'lift-panel')">
          <span>{{ ready ? ui.keyInstalled : ui.panel }}</span>
        </button>
        <button v-if="!ready" type="button" class="lift-spot low" :style="place([760, 520, 1270, 810])" data-spot="lift-grille" @click="$emit('inspect', 'lift-grille')">
          <span>{{ ui.grille }}</span><span v-if="keyVisible" class="sr-only">{{ ui.keyVisible }}</span>
        </button>
        <button v-else type="button" class="lift-spot" :style="place([20, 90, 500, 880])" data-spot="lift-gate" @click="$emit('ride')">
          <span><ChevronsUp aria-hidden="true" />{{ playtest.ui.up }}</span>
        </button>
      </template>
      <p class="lift-status" :class="{ ready }" role="status">{{ ready ? ui.ready : ui.maintenance }}</p>
      <button v-if="!playtest.conversing" type="button" class="step-back" @click="$emit('back')"><ArrowLeft aria-hidden="true" />{{ ui.stepBack }}</button>
      <slot />
    </div>
  </section>
</template>

<script>
import { ArrowLeft, ChevronsUp } from 'lucide-vue-next';

/** Close-up of the lift in the lower corridor: its control panel and the grille with the lost key. */
export default {
  name: 'LiftCloseup',
  components: { ArrowLeft, ChevronsUp },
  inject: ['playtest'],
  props: { ready: Boolean, keyVisible: Boolean },
  emits: ['inspect', 'ride', 'back'],
  computed: { ui() { return this.playtest.deckUi; } },
  methods: {
    /** Pixels of the 1600×900 drawing. */
    place([x0, y0, x1, y1]) {
      return { left: x0 / 16 + '%', top: y0 / 9 + '%', width: (x1 - x0) / 16 + '%', height: (y1 - y0) / 9 + '%' };
    },
  },
};
</script>

<style scoped>
.closeup { container-type: size; display: grid; place-items: center; overflow: hidden; background: radial-gradient(ellipse, #24494d, #0a191d); }
.closeup-view { position: relative; width: min(100cqw, 177.777cqh); aspect-ratio: 16/9; container-type: inline-size; }
.closeup-view > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.lift-spot { position: absolute; display: flex; align-items: start; justify-content: center; border: 2px solid transparent; border-radius: 1em; cursor: pointer; }
.lift-spot.low { align-items: end; }
.lift-spot:hover, .lift-spot:focus-visible { border-color: #ffdc97; background: #ffe2a014; outline: none; }
.lift-spot > span:not(.sr-only), .lift-status, .step-back {
  display: flex; align-items: center; gap: .4em; padding: .3em .65em; color: #ffe2a6; background: #112833f2;
  border: 1px solid #ccac7a; border-radius: .55em; font-size: clamp(.78rem, 1.4cqw, 1.1rem); font-weight: 700; line-height: 1.15;
}
.lift-spot > span:not(.sr-only) { transform: translateY(-50%); }
.lift-spot.low > span:not(.sr-only) { transform: translateY(50%); }
.lift-spot svg, .step-back svg { width: 1.2em; height: 1.2em; }
.lift-status { position: absolute; right: 3%; top: 4%; color: #f0a07f; border-color: #8d7a63; }
.lift-status.ready { color: #a4f6d0; }
.step-back { position: absolute; left: 3%; bottom: 3%; min-height: 44px; color: #cfe7df; border-color: #54777b; font-weight: 400; cursor: pointer; }
.step-back:hover, .step-back:focus-visible { background: #31555a; outline: 2px solid #ffdc97; }
@media (prefers-reduced-motion: no-preference) {
  .shine { animation: key-shine 2.6s ease-in-out infinite; }
}
@keyframes key-shine { 50% { stroke: #ffdf9a; } }
</style>
