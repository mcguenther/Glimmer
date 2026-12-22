<template>
  <section class="vestibule" :aria-label="playtest.text.rooms[room]">
    <div class="vestibule-view">
      <div class="tool-shelf" aria-hidden="true"></div>
      <div v-if="found.length && !remaining.length" class="cell-recess" aria-hidden="true">
        <img v-if="phase === 'found'" :src="cellIcon" alt="" />
      </div>
      <button v-for="tool in remaining" :key="tool.id" type="button" class="arrival-tool"
        :class="{ hinted: hinted === tool.id }" :style="position(tool.box)" :data-tool="tool.id"
        :aria-label="playtest.text.items[tool.id]" :disabled="phase !== 'search'" :inert="playtest.conversing || null"
        @click="$emit('find', tool.id)">
        <img v-if="tool.sprite" :src="playtest.asset('rooms/' + tool.sprite)" alt="" />
        <svg v-else-if="tool.id === 'tutorial-screwdriver'" viewBox="0 0 74 42" aria-hidden="true">
          <g transform="rotate(-15 37 21)" stroke="#162b30" stroke-width="1.5">
            <path d="M19 18h47l5 3-5 3H19" fill="#9ba9a4"/>
            <path d="M31 19h35" stroke="#c6d1bc"/>
            <rect x="4" y="13" width="27" height="16" rx="6" fill="#c48154"/>
            <path d="M10 18h15m-15 5h15" stroke="#6b4c39" stroke-linecap="round"/>
          </g>
        </svg>
        <svg v-else viewBox="0 0 57 53" aria-hidden="true">
          <g transform="rotate(32 28 26)" stroke="#272d2c" stroke-width="1.5">
            <path d="M24 24h8l-1 25q-3 5-6 0Z" fill="#a96c47"/>
            <path d="M20 17 21 4l15 1 1 12Z" fill="#e1af77"/>
            <path d="m24 7-1 10m5-9v9m4-8 1 8" stroke="#946c4e"/>
            <path d="M20 17h17l-3 9H23Z" fill="#9dacaa"/>
          </g>
        </svg>
      </button>

      <button class="inner-hatch" type="button" :disabled="!unlocked" :inert="playtest.conversing || null"
        :aria-label="unlocked ? playtest.text.rooms[corridor] : ui.lockedHatch" @click="$emit('enter')">
        <span class="hatch-indicator" :class="{ unlocked }" aria-hidden="true"></span>
        <span>{{ unlocked ? playtest.text.rooms[corridor] : ui.lockedHatch }}</span>
        <DoorOpen v-if="unlocked" aria-hidden="true" />
        <LockKeyhole v-else aria-hidden="true" />
      </button>

      <slot />
    </div>
  </section>
</template>

<script>
import { DoorOpen, LockKeyhole } from 'lucide-vue-next';
import { corridor, vestibule } from './arrival.js';
import cellIcon from './scanner-cell.svg';

export default {
  name: 'ArrivalScene',
  components: { DoorOpen, LockKeyhole },
  inject: ['playtest'],
  props: { phase: String, found: Array, hinted: String },
  emits: ['find', 'enter'],
  data: () => ({ room: vestibule, corridor, cellIcon }),
  computed: {
    ui() { return this.playtest.arrivalUi; },
    unlocked() { return this.playtest.registered; },
    remaining() { return this.playtest.session.arrival.tools.filter(tool => !this.found.includes(tool.id)); },
  },
  methods: {
    position([left, top, width, height]) {
      return { left: left + '%', top: top + '%', width: width + '%', height: height + '%' };
    },
  },
};
</script>

<style scoped>
.vestibule {
  container-type: size; display: grid; place-items: center; overflow: hidden;
  background: radial-gradient(ellipse at 60% 70%, #323c3d, #07141c 77%);
}
.vestibule-view {
  position: relative; width: min(100cqw, 190cqh); aspect-ratio: 1.9; container-type: size;
  overflow: hidden;
  background:
    linear-gradient(90deg, #10232bd9, #162e36b8 24%, #172e3955 51%, #07151b 100%),
    url('./corridor.svg') 53% 55% / 165% auto;
  box-shadow: inset 0 0 4cqw 1cqw #071721;
}
.tool-shelf {
  position: absolute; inset: 45% 16% -18% 18%;
  transform: perspective(860px) rotateX(29deg) rotateZ(-2deg);
  border: .45cqw solid #a47752; border-radius: 2cqw;
  box-shadow: inset 0 0 0 .45cqw #263a38, inset 0 0 3cqw #101c20, 0 1.1cqw #482f29, 0 1.45cqw #856044;
  background:
    repeating-linear-gradient(27deg, #9fb3a30e 0 1px, transparent 1px 5px),
    radial-gradient(ellipse at 54% 3%, #987d5f55, transparent 64%),
    linear-gradient(#43534b, #394946 33%, #26393b);
}
.cell-recess {
  display: grid; place-items: center; position: absolute; left: 52%; top: 72%; width: 10%; height: 13%;
  border-radius: 22%; background: #192323; border: 1px solid #7e7559; box-shadow: inset 0 .4cqw .65cqw #111b1d;
}
.cell-recess img { width: 80%; max-height: 100%; }
.arrival-tool {
  position: absolute; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); place-items: center;
  min-width: 44px; min-height: 44px;
  border-radius: .6rem; color: #ffe5b4;
}
.arrival-tool img, .arrival-tool svg {
  min-width: 0; min-height: 0; width: 100%; height: 100%; object-fit: contain;
  filter: drop-shadow(.2cqw .45cqw .25cqw #161a1bdc);
}
.arrival-tool:not(:disabled):hover :is(img, svg), .arrival-tool.hinted :is(img, svg) {
  filter: drop-shadow(0 0 .7cqw #fbe0a4) drop-shadow(0 0 .25cqw #fbe0a4);
}
.arrival-tool:focus-visible, .inner-hatch:focus-visible { outline: 2px solid #ffe4a5; }
.inner-hatch {
  display: grid; place-content: center; justify-items: center; gap: .55em;
  position: absolute; right: 3%; top: 15%; width: 20%; height: 45%;
  padding: .5em; border: .27cqw double #aa815f; border-radius: 22% 22% .8em .8em;
  background: linear-gradient(90deg, #182f38, #315055 49%, #122830 51%, #263f46);
  color: #f5dabd; box-shadow: inset 0 0 1.4cqw #111b1f, 0 .35cqw .6cqw #071119;
  font-size: clamp(.72rem, 1.4cqw, 1.08rem); line-height: 1.2; text-wrap: balance;
}
.inner-hatch:enabled {
  background: radial-gradient(ellipse at 50% 91%, #5f8c7c, #23474f 49%, #142e39 72%);
  border-color: #cee3ad; color: #ffebbf;
}
.inner-hatch:enabled:hover { box-shadow: inset 0 0 1.4cqw #729e8c, 0 0 1.1cqw #9bd6ab91; }
.inner-hatch svg { width: 1.4em; height: 1.4em; }
.hatch-indicator {
  width: 1em; height: .3em; border-radius: 2em; background: #e69471; box-shadow: 0 0 .55em #ed9c65;
}
.hatch-indicator.unlocked { background: #b0f3ae; box-shadow: 0 0 .65em #aff0af; }
</style>
