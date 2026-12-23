<template>
  <section class="vestibule" :aria-label="playtest.text.rooms[room]">
    <AmbientLight :src="painting" />
    <div class="vestibule-view">
      <img class="painting" :src="painting" alt="" draggable="false" />
      <!-- Painted states (`arrival/`); lamp, sign and the glow of the cell come from here. -->
      <img v-for="id in found" :key="id" class="part" :src="places[id].gone" :style="places[id].patch" alt="" :data-gone="id" draggable="false" />
      <template v-if="phase === 'found'">
        <img class="part cell" :src="cell" :style="parts.cell" alt="" data-part="cell" draggable="false" />
        <span class="part cell-glow" :style="parts.cell" aria-hidden="true"></span>
      </template>
      <img v-if="unlocked" class="part" :src="hatchOpen" :style="parts.hatchOpen" alt="" data-part="hatch-open" draggable="false" />
      <span class="part lamp" :class="{ ready: unlocked }" :style="parts.lamp" aria-hidden="true"></span>
      <span class="part sign" :style="parts.sign" aria-hidden="true">{{ playtest.text.rooms[corridor] }}</span>

      <!-- The outlines show neither cursor nor glow, so the pointer does not give away what belongs to the search. -->
      <button v-for="tool in remaining" :key="tool.id" type="button" class="arrival-tool"
        :class="{ hinted: hinted === tool.id }" :style="places[tool.id].style" :data-tool="tool.id"
        :aria-label="playtest.text.items[tool.id]" :disabled="phase !== 'search'" :inert="playtest.conversing || null"
        @click="$emit('find', tool.id)">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path class="reach" :d="places[tool.id].shape" /><path class="glow" :d="places[tool.id].shape" />
        </svg>
      </button>

      <button class="inner-hatch" type="button" :style="hatch.style" :disabled="!unlocked" :inert="playtest.conversing || null"
        :aria-label="unlocked ? playtest.text.rooms[corridor] : ui.lockedHatch" @click="$emit('enter')">
        <DoorShape v-if="unlocked" :place="hatch" />
        <span v-else class="hatch-note"><LockKeyhole aria-hidden="true" /><span v-for="part in ui.lockedHatch.split(' · ')" :key="part">{{ part }}</span></span>
      </button>

      <slot />
    </div>
  </section>
</template>

<script>
import { LockKeyhole } from 'lucide-vue-next';
import AmbientLight from '../../src/game/ui/AmbientLight.vue';
import DoorShape from './DoorShape.vue';
import { corridor, vestibule } from './arrival.js';
import { hatch, parts, tools } from './arrival/places.js';
import cell from './arrival/cell.webp';
import hatchOpen from './arrival/hatch-open.webp';
import painting from './arrival/room.webp';

/** The painted arrival airlock. Only Pip's own things can be taken; everything else just lies around. */
export default {
  name: 'ArrivalScene',
  components: { AmbientLight, DoorShape, LockKeyhole },
  inject: ['playtest'],
  props: { phase: String, found: Array, hinted: String },
  emits: ['find', 'enter'],
  data: () => ({ room: vestibule, corridor, painting, cell, hatchOpen, hatch, parts, places: tools }),
  computed: {
    ui() { return this.playtest.arrivalUi; },
    unlocked() { return this.playtest.registered; },
    remaining() { return this.playtest.session.arrival.tools.filter(tool => !this.found.includes(tool.id)); },
  },
};
</script>

<style scoped>
.vestibule { position: relative; container-type: size; display: grid; place-items: center; overflow: hidden; background: var(--c-background); }
.vestibule-view { position: relative; width: min(100cqw, 177.777cqh); aspect-ratio: 16/9; overflow: hidden; container-type: inline-size; }
.painting { position: absolute; inset: 0; width: 100%; height: 100%; }
.part { position: absolute; pointer-events: none; }
.arrival-tool, .inner-hatch { position: absolute; pointer-events: none; outline: none; }
.arrival-tool svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.arrival-tool path { vector-effect: non-scaling-stroke; stroke-linejoin: round; }
/* A click just beside the outline still counts. */
.reach { fill: transparent; stroke: transparent; stroke-width: 14px; pointer-events: all; }
.arrival-tool:disabled .reach { pointer-events: none; }
.glow { fill: transparent; stroke: transparent; stroke-width: 3px; pointer-events: none; }
.arrival-tool:is(.hinted, :focus-visible) .glow { fill: #ffe2a040; stroke: #ffe4a5; filter: drop-shadow(0 0 .6cqw #ffd27a); }
.sign {
  display: grid; place-items: center; transform: rotate(-6deg); text-align: center; text-wrap: balance;
  font-family: var(--font-display); font-size: 1.5cqw; font-weight: 700; line-height: 1.05; color: #4b3424;
}
.hatch-note {
  position: absolute; left: 50%; top: 54%; transform: translate(-50%, -50%); width: 66%; display: grid; justify-items: center; gap: .15em;
  padding: .5em .6em; color: #ffe2a6; background: #112833e8; border: 1px solid #ccac7a; border-radius: .55em;
  font-size: clamp(.75rem, 1.3cqw, 1.05rem); font-weight: 700; line-height: 1.2; text-wrap: balance;
}
.hatch-note svg { width: 1.3em; height: 1.3em; }
.lamp {
  --lamp: #f5381a; border-radius: 50%; opacity: .85;
  background: radial-gradient(circle at 40% 32%, #ffffff90, transparent 26%), radial-gradient(circle, var(--lamp) 25%, color-mix(in srgb, var(--lamp) 55%, transparent) 95%);
  box-shadow: 0 0 1.8cqw color-mix(in srgb, var(--lamp) 70%, transparent);
}
.lamp.ready { --lamp: #38dc8c; }
.cell-glow { background: radial-gradient(closest-side, #ffe9b0, transparent); mix-blend-mode: soft-light; }
@media (prefers-reduced-motion: no-preference) {
  .part[data-gone], .cell { animation: appear .25s ease-out; }
  .cell-glow { animation: cell-glow 2s ease-in-out infinite alternate; }
}
@keyframes appear { from { opacity: 0; } }
@keyframes cell-glow { from { opacity: .3; } }
</style>
