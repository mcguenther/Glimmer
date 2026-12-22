<template>
  <section class="hall" :class="{ upstairs: upper }" :aria-label="label">
    <!-- Space beside the picture glows in its edge colours, like the rooms do. -->
    <AmbientLight :src="upper ? upperPainting : lowerPainting" />
    <div class="view">
      <!-- The camera moves the picture with everything in it; the conversation stays in front. -->
      <div class="passage" :class="{ upper, 'close-up': camera !== 'none' }" :style="{ transform: camera }">
        <span v-if="!upper" class="lift-state" :class="liftOpen ? 'is-open' : 'is-off'" aria-hidden="true"></span>
        <slot />
      </div>
      <slot name="dialogue" />
    </div>
  </section>
</template>

<script>
import AmbientLight from '../../src/game/ui/AmbientLight.vue';
import lowerPainting from './corridor/lower.webp';
import upperPainting from './corridor/upper.webp';

/** The two painted corridors (`corridor/`); its `places.js` says where doors and name plates are. */
export default {
  name: 'CorridorScene',
  components: { AmbientLight },
  data: () => ({ lowerPainting, upperPainting }),
  props: { label: { type: String, required: true }, upper: Boolean, liftOpen: Boolean, camera: { type: String, default: 'none' } },
};
</script>

<style scoped>
.hall {
  --painting: url('./corridor/lower.webp');
  position: relative; overflow: hidden; container-type: size; display: grid; place-items: center; background: var(--c-background);
}
.hall.upstairs { --painting: url('./corridor/upper.webp'); }
.view { position: relative; width: min(100cqw, 177.777cqh); aspect-ratio: 16/9; overflow: hidden; }
.passage {
  position: absolute; inset: 0; transform-origin: 0 0;
  background: var(--painting) center / 100% 100% no-repeat; container-type: inline-size;
}
@media (prefers-reduced-motion: no-preference) {
  .passage { transition: transform 1s cubic-bezier(.3, .1, .2, 1); }
}

/* Box of `lift-open.webp`. Out of service the cabin is dark, otherwise its gate stands open. */
.lift-state { position: absolute; left: 41.627%; top: 23.273%; width: 9.151%; height: 27.63%; pointer-events: none; }
.lift-state.is-open { background: url('./corridor/lift-open.webp') center / 100% 100%; }
.lift-state.is-off::before {
  content: ''; position: absolute; inset: 7% 12% 8%; background: #06151a; border-radius: 50% 50% 6% 6% / 24% 24% 3% 3%;
  opacity: .8; filter: blur(.3cqw);
}
.lift-state::after {
  content: ''; position: absolute; left: 48%; top: 20%; width: .75cqw; aspect-ratio: 1; transform: translateX(-50%);
  border-radius: 50%; background: #e2583c; box-shadow: 0 0 .7cqw #e2583c;
}
.lift-state.is-open::after { background: #93f3c9; box-shadow: 0 0 .7cqw #93f3c9; }

/* Labels of controls would grow with a close-up; the painted door plates belong to the picture. */
.passage :deep(:is(.lift span, .lift-locked)) { transition: opacity .3s; }
.close-up :deep(:is(.lift span, .lift-locked)) { opacity: 0; }

/* Only the painted outline of a door and its name plate react. */
.passage :deep(:is(.door, .hatch)) { position: absolute; pointer-events: none; outline: none; }
.passage :deep(.door-sign) {
  position: absolute; display: grid; align-content: center; transform: translateY(-50%); padding: .35em .5em; pointer-events: auto;
  text-align: center; text-wrap: balance; color: #fff0c8; font-size: clamp(.72rem, 1.4cqw, 1.5rem); font-weight: 700; line-height: 1.1;
  background: linear-gradient(170deg, #6b4526, #3f2716); border: .16em solid #c8924c; border-radius: .4em;
  box-shadow: 0 .25em .5em #0a0f10b8; text-shadow: 0 1px 2px #1b0e06;
}
.passage :deep(button .door-sign) { cursor: pointer; }
/* Until the prism is found the workshop is only part of the picture: its painted light is out. */
.passage :deep(.hatch.is-off .door-shape) { mix-blend-mode: multiply; filter: blur(.35cqw); }
.passage :deep(.hatch.is-off .shape) { fill: #5d668f; stroke: #5d668f; }
.passage :deep(.door.resonating)::after {
  content: '♫'; position: absolute; top: 26%; left: 58%; transform: translate(-50%, -50%); color: #ffe4a3;
  font-size: 4.5cqw; line-height: 1; text-shadow: 0 0 .35em #ffae48, 0 2px 4px #20150a;
}
</style>
