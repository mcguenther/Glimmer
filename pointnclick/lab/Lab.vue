<template>
  <!-- A workbench for the owner, not for players: in German only. -->
  <div class="lab">
    <aside>
      <h1>Animationslabor</h1>
      <fieldset v-for="(slot, i) in chosen" :key="i">
        <legend>Figur {{ i + 1 }}</legend>
        <select v-model="slot.id" :aria-label="`Figur ${i + 1}`">
          <option v-if="i" value="">keine</option>
          <option v-for="variant in variants" :key="variant.id" :value="variant.id">{{ variant.name }}</option>
        </select>
        <label v-if="variantOf(slot.id)?.figure"><input v-model="slot.stepped" type="checkbox"> Körper springt von Bild zu Bild</label>
      </fieldset>
      <fieldset>
        <legend>Bewegung</legend>
        <div class="row">
          <button type="button" :aria-pressed="!running" @click="running = false">Gehen</button>
          <button type="button" :aria-pressed="running" @click="running = true">Laufen</button>
        </div>
        <label class="wide">Tempo {{ speed }} %<input v-model.number="speed" type="range" min="5" max="150" step="5"></label>
        <div class="row">
          <button type="button" aria-label="Ein Bild zurück" @click="step(-1)">◀</button>
          <button type="button" class="play" @click="playing = !playing">{{ playing ? 'Anhalten' : 'Abspielen' }}</button>
          <button type="button" aria-label="Ein Bild weiter" @click="step(1)">▶</button>
        </div>
        <label><input v-model="left" type="checkbox"> Nach links (gespiegelt)</label>
      </fieldset>
      <fieldset>
        <legend>Ansicht</legend>
        <div class="row">
          <button v-for="(name, id) in grounds" :key="id" type="button" :aria-pressed="ground === id" @click="ground = id">{{ name }}</button>
        </div>
        <label class="wide">Größe {{ Math.round(size * 100) }} %<input v-model.number="size" type="range" min=".5" max="2" step=".1"></label>
        <label><input v-model="ghost" type="checkbox"> Voriges Bild durchscheinen</label>
        <label><input v-model="anchor" type="checkbox"> Ankerpunkt</label>
        <label><input v-model="speaking" type="checkbox"> Alle Gelenkfiguren sprechen</label>
      </fieldset>
    </aside>
    <main>
      <section class="spots">
        <article v-for="slot in slots" :key="slot.key">
          <OnTheSpot ref="spots" :variant="slot.variant" :options="slot.options" :size="size" :ground="ground" :anchor="anchor" />
          <h2>{{ slot.variant.name }}</h2>
          <p v-if="slot.facts">
            {{ slot.facts.rate }} Bilder je Sekunde · {{ slot.facts.fault }} · {{ slot.facts.memory }} MB für diese Bewegung
          </p>
          <p v-else>Bewegt sich ohne Stufen, kein Fuß rutscht.</p>
        </article>
      </section>
      <YardWalk ref="yard" :slots="slots" />
      <section v-for="worker in workers" :key="worker.id" class="work" :class="ground">
        <div class="bench"><component :is="worker.component" ref="workers" :figure="worker.figure" /></div>
        <p>Sägen mit der Japansäge: {{ worker.figure.movements.saw.side.frames.length }} gemalte Phasen, geschnitten wird beim Ziehen. Das Tempo folgt dem Regler.</p>
      </section>
      <section class="people" :class="ground">
        <figure v-for="{ key, name, figure, view } in people" :key="key">
          <div class="feet"><Puppet :figure="figure" :view="view" :talking="speaking" shadow /></div>
          <figcaption>{{ name }}</figcaption>
        </figure>
      </section>
      <section v-if="strip.length" class="strip" :class="ground">
        <figure v-for="(src, i) in strip" :key="i"><img :src="src" alt=""><figcaption>{{ i + 1 }}</figcaption></figure>
      </section>
    </main>
  </div>
</template>

<script>
import { RUN_SPEED, WALK_SPEED } from '../core/walker.js';
import Puppet from '../player/Puppet.vue';
import OnTheSpot from './OnTheSpot.vue';
import { people, variants, workers } from './variants.js';
import YardWalk from './YardWalk.vue';

const MAX_FRAME_MS = 100;
/** Pictures are shown at up to twice the density; unpacked, a pixel takes four bytes. */
const BYTES = 2 * 2 * 4;
/** What one press moves a figure without frames, in pixels. */
const SMOOTH_STEP = 16;

const german = (value, digits = 0) => value.toLocaleString('de', { maximumFractionDigits: digits, minimumFractionDigits: digits });

export default {
  name: 'AnimationLab',
  components: { OnTheSpot, Puppet, YardWalk },
  data: () => ({
    variants, workers, people, speaking: true,
    chosen: [{ id: 'mika-joints', stepped: false }, { id: 'traveller-joints', stepped: false }, { id: 'traveller-sheet-16', stepped: false }],
    /** Counts up whenever all figures have to set off anew, together. */
    start: 0,
    running: false, playing: true, left: false, speed: 100, size: 1, ground: 'light', ghost: false, anchor: false,
    grounds: { light: 'Hell', dark: 'Dunkel', colour: 'Farbig' },
  }),
  computed: {
    slots() {
      return this.chosen.flatMap(({ id, stepped }, i) => {
        const variant = this.variantOf(id);
        if (!variant) return [];
        const { figure } = variant;
        return [{
          key: `${this.start}-${i}-${id}`, variant, facts: figure && this.factsOf(this.movementOf(figure), stepped),
          options: figure ? { figure, stepped, ghost: this.ghost } : variant.puppet ? { figure: variant.puppet } : {},
        }];
      });
    },
    strip() {
      const first = this.slots.find(({ variant }) => variant.figure);
      return first ? this.movementOf(first.variant.figure).frames : [];
    },
    cast() { return JSON.stringify([this.chosen.map(({ id }) => id), this.running]); },
    pixelsPerSecond() { return (this.running ? RUN_SPEED : WALK_SPEED) * this.speed / 100; },
  },
  watch: {
    playing: 'animate',
    cast: 'restart',
    $data: { deep: true, handler() { this.$nextTick(this.draw); } },
  },
  created() {
    this.travelled = 0;
    this.worked = 0;
    this.last = null;
    this.frameId = 0;
  },
  mounted() {
    this.draw();
    this.animate();
  },
  beforeUnmount() { cancelAnimationFrame(this.frameId); },
  methods: {
    /** Figures compare only in step, so a change to one of them starts all of them over. */
    restart() {
      this.start += 1;
      this.travelled = 0;
      this.$nextTick(this.animate);
    },
    variantOf: (id) => variants.find((variant) => variant.id === id),
    movementOf(figure) { return ((this.running && figure.movements.run) || figure.movements.walk).side; },
    factsOf({ stride, frames, box, slide }, stepped) {
      const way = stride / frames.length;
      return {
        rate: german(this.pixelsPerSecond / way, 1), fault: stepped ? `Körper springt um ${german(way)} px` : `Fuß rutscht bis ${german(slide?.[frames.length] ?? way)} px`, memory: german(box[2] * box[3] * BYTES * frames.length / 1e6),
      };
    },
    /** To the next or the previous frame of the first figure that has frames. */
    step(direction) {
      this.playing = false;
      const first = this.slots.find(({ variant }) => variant.figure);
      const movement = first && this.movementOf(first.variant.figure);
      const way = movement ? movement.stride / movement.frames.length : SMOOTH_STEP;
      this.seek(Math.max(0, (Math.round(this.travelled / way) + direction) * way));
    },
    /** Shows the moment after so many pixels of walking. */
    seek(travelled, worked = this.worked) {
      this.travelled = travelled;
      this.worked = worked;
      this.draw();
    },
    animate() {
      cancelAnimationFrame(this.frameId);
      this.last = null;
      this.frameId = requestAnimationFrame(this.frame);
    },
    frame(now) {
      const ms = this.last === null ? 0 : Math.min(now - this.last, MAX_FRAME_MS);
      this.last = now;
      // Nobody sets off before the live mannequin has faded from standing into its first step.
      const waiting = this.travelled === 0 && this.draw();
      if (this.playing && !waiting) this.travelled += this.pixelsPerSecond * ms / 1000;
      if (this.playing) this.worked += ms * this.speed / 100;
      const fading = this.draw();
      if (this.playing || fading) this.frameId = requestAnimationFrame(this.frame);
    },
    draw() {
      const state = { facing: this.left ? 'left' : 'right', travelled: this.travelled, walking: true, running: this.running };
      this.$refs.workers?.forEach((worker) => worker.work('saw', this.worked));
      const fading = (this.$refs.spots ?? []).map((spot) => spot.pose(state)).some(Boolean);
      return Boolean(this.$refs.yard?.pose(state)) || fading;
    },
  },
};
</script>

<style scoped>
.lab { display: flex; min-height: 100vh; }
aside { position: sticky; top: 0; box-sizing: border-box; width: 270px; height: 100vh; flex: none; overflow: auto; padding: 16px; background: #14161a; }
h1 { margin: 0 0 12px; font-size: 19px; }
fieldset { display: grid; gap: 8px; margin: 0 0 14px; padding: 0; border: 0; }
legend { padding: 0 0 6px; color: #a9b0bd; font-size: 13px; }
label { display: flex; align-items: center; gap: 8px; min-height: 28px; font-size: 14px; }
.wide { flex-direction: column; align-items: stretch; gap: 2px; }
.row { display: flex; gap: 6px; }
button, select { flex: 1; min-width: 0; min-height: 40px; padding: 0 8px; border: 1px solid #4a515e; border-radius: 8px; background: #23272f; color: inherit; font: inherit; font-size: 14px; cursor: pointer; }
button[aria-pressed='true'], .play { border-color: #f0a94b; }
.play { flex: 2; }
input { accent-color: #f0a94b; }
input[type='checkbox'] { width: 18px; height: 18px; }
main { flex: 1; min-width: 0; }
.spots { display: flex; gap: 2px; }
article { flex: 1; min-width: 0; }
h2 { margin: 10px 12px 2px; font-size: 16px; }
p { margin: 0 12px 14px; color: #a9b0bd; font-size: 14px; }
.work { position: relative; height: 480px; overflow: hidden; color: #a9b0bd; }
.work.light { background: #e9e4da; color: #5b5347; }
.work.dark { background: #272b33; }
.work.colour { background: linear-gradient(#f0a878, #c78295); color: #fff; }
.work p { position: absolute; right: 0; bottom: 12px; width: 34%; color: inherit; }
.bench { position: absolute; left: 38%; bottom: 24px; width: 0; height: 0; }
.people { display: flex; flex-wrap: wrap; }
.people.light { background: #e9e4da; color: #3b352c; }
.people.dark { background: #272b33; }
.people.colour { background: #c78295; }
.people figure { flex: none; width: 300px; }
.feet { position: relative; left: 50%; width: 0; height: 0; margin: 470px 0 24px; }
.strip { display: flex; overflow-x: auto; }
.strip.light { background: #e9e4da; color: #3b352c; }
.strip.dark { background: #272b33; }
.strip.colour { background: #c78295; }
figure { flex: 1; min-width: 90px; margin: 0; padding: 8px 0; text-align: center; font-size: 13px; }
figure img { width: 100%; }
@media (max-width: 800px) {
  .lab { flex-direction: column; }
  aside { position: static; width: auto; height: auto; }
}
</style>
