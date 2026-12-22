<template>
  <section class="hall" :class="{ painted: !upper }" :aria-label="label">
    <!-- Space beside the picture glows in its edge colours, like the rooms do. -->
    <AmbientLight v-if="!upper" :src="painting" />
    <div class="passage" :class="{ upper }">
      <span v-if="!upper" class="lift-state" :class="liftOpen ? 'is-open' : 'is-off'" aria-hidden="true"></span>
      <slot />
    </div>
  </section>
</template>

<script>
import AmbientLight from '../../src/game/ui/AmbientLight.vue';
import painting from './corridor/lower.webp';

/** The lower corridor is painted (`corridor/`, see its `places.js`); the upper one is still the drawing. */
export default {
  name: 'CorridorScene',
  components: { AmbientLight },
  data: () => ({ painting }),
  props: { label: { type: String, required: true }, upper: Boolean, liftOpen: Boolean },
};
</script>

<style scoped>
.hall {
  container-type: size; display: grid; place-items: center;
  background: radial-gradient(ellipse, #305359, #061218);
}
.passage {
  position: relative; width: min(100cqw, 177.777cqh); aspect-ratio: 16/9;
  background: url('./corridor.svg') center / contain no-repeat; container-type: inline-size;
}
.upper { background-blend-mode: soft-light; background-color: #427976; }

.painted { position: relative; overflow: hidden; background: var(--c-background); }
.painted .passage { background: url('./corridor/lower.webp') center / 100% 100% no-repeat; }

/* Box of `lift-open.webp`. Out of service the cabin is dark, otherwise its gate stands open. */
.lift-state { position: absolute; left: 41.627%; top: 23.273%; width: 9.151%; height: 27.63%; pointer-events: none; }
.lift-state.is-open { background: url('./corridor/lift-open.webp') center / 100% 100%; }
.lift-state.is-off::before {
  content: ''; position: absolute; inset: 0; background: #06151acc; filter: blur(.25cqw);
  clip-path: polygon(11% 27%, 25% 16%, 48% 7%, 71% 16%, 89% 27%, 89% 93%, 11% 93%);
}
.lift-state::after {
  content: ''; position: absolute; left: 48%; top: 20%; width: .75cqw; aspect-ratio: 1; transform: translateX(-50%);
  border-radius: 50%; background: #e2583c; box-shadow: 0 0 .7cqw #e2583c;
}
.lift-state.is-open::after { background: #93f3c9; box-shadow: 0 0 .7cqw #93f3c9; }

/* Drawn upper corridor: doors are plain boxes. */
.upper :deep(.door) {
  position: absolute; top: 23.333%; left: 12%; width: 22.875%; height: 57.222%;
  border-radius: 22% 22% 4% 4%; cursor: pointer; transition: box-shadow .18s;
}
.upper :deep(.door + .door) { left: 65.125%; }
.upper :deep(.door:hover), .upper :deep(.door:focus-visible) { box-shadow: inset 0 0 3cqw #91ffeb99, 0 0 1.4cqw #a9fbf988; outline: 2px solid #ffdc97; }
.upper :deep(.door > .door-sign) {
  position: absolute; top: 8.75%; left: 14%; width: 72%; height: 11.7%;
  display: grid; place-items: center; text-align: center; color: #fff2c0;
  font-size: 1.45cqw; font-weight: 700; line-height: 1.05; text-shadow: 0 1px 3px #000;
}

/* Painted lower corridor: only the painted outline of a door and its name plate react. */
.painted :deep(.door) { position: absolute; pointer-events: none; outline: none; }
.painted :deep(.door-sign) {
  position: absolute; transform: translateY(-50%); padding: .35em .5em; pointer-events: auto;
  text-align: center; text-wrap: balance; color: #fff0c8; font-size: clamp(.72rem, 1.4cqw, 1.5rem); font-weight: 700; line-height: 1.1;
  background: linear-gradient(170deg, #6b4526, #3f2716); border: .16em solid #c8924c; border-radius: .4em;
  box-shadow: 0 .25em .5em #0a0f10b8; text-shadow: 0 1px 2px #1b0e06;
}
.painted :deep(button.door .door-sign) { cursor: pointer; }
.painted :deep(.door.resonating)::after {
  content: '♫'; position: absolute; top: 26%; left: 58%; transform: translate(-50%, -50%); color: #ffe4a3;
  font-size: 4.5cqw; line-height: 1; text-shadow: 0 0 .35em #ffae48, 0 2px 4px #20150a;
}
</style>
