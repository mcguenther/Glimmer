<template>
  <section class="hall" :class="{ painted: !upper }" :aria-label="label">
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
/** The lower corridor is painted (`corridor/`, see its `places.js`); the upper one is still the drawing. */
export default {
  name: 'CorridorScene',
  props: { label: { type: String, required: true }, upper: Boolean, liftOpen: Boolean, camera: { type: String, default: 'none' } },
};
</script>

<style scoped>
.hall {
  container-type: size; display: grid; place-items: center;
  background: radial-gradient(ellipse, #305359, #061218);
}
.view { position: relative; width: min(100cqw, 177.777cqh); aspect-ratio: 16/9; overflow: hidden; }
.passage {
  position: absolute; inset: 0; transform-origin: 0 0;
  background: url('./corridor.svg') center / contain no-repeat; container-type: inline-size;
}
@media (prefers-reduced-motion: no-preference) {
  .passage { transition: transform 1s cubic-bezier(.3, .1, .2, 1); }
}
.upper { background-blend-mode: soft-light; background-color: #427976; }

/* Space beside the picture continues it out of focus, like the rooms do. */
.painted { position: relative; overflow: hidden; background: #0d1f24; }
.painted::before {
  content: ''; position: absolute; inset: -4%;
  background: url('./corridor/lower.webp') center / cover; filter: blur(22px) brightness(.55);
}
.painted .passage { background: url('./corridor/lower.webp') center / 100% 100% no-repeat; }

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
