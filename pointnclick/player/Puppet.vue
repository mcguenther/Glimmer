<template>
  <!-- Origin between the feet. Same contract as the mannequin: `pose()` and the event `step`. -->
  <div class="puppet">
    <div ref="body" class="body">
      <div v-if="shadow" class="shadow" />
      <img
        v-for="{ part, picture } in pieces" :key="`${shown}-${part.id}`" :ref="part.id" :src="picture.file" :style="shape(picture, part)"
        alt="" draggable="false"
      >
    </div>
  </div>
</template>

<script>
import { gaitsOf, gestureAt, posePuppet, shownOf } from '../core/puppet.js';

const BLEND_MS = 150;
/** Standing about needs fewer pictures than walking. */
/** Pixels of the figure in a millisecond. */
const ASIDE_SPEED = .17;
const IDLE_MS = 32;
const mix = (a, b, share) => a + (b - a) * share;

/** Breathing, blinking and swaying: not for people whom motion disturbs, nor for automatic runs. */
const LIVELY = !matchMedia('(prefers-reduced-motion: reduce)').matches && !new URLSearchParams(window.location.search).has('instant');

export default {
  name: 'PointClickPuppet',
  props: {
    figure: { type: Object, required: true },
    /** A view of its own, such as sitting. Without one the view follows where the figure faces. */
    view: { type: String, default: null },
    talking: Boolean,
    gesture: { type: String, default: null },
    shadow: Boolean,
  },
  emits: ['step'],
  data() { return { facing: 'right' }; },
  computed: {
    sideways() { return this.facing === 'left' || this.facing === 'right'; },
    shown() { return this.view ?? (!this.sideways && this.figure.views[this.facing] ? this.facing : 'side'); },
    parts() { return this.figure.views[this.shown]; },
    pieces() { return this.parts.parts.map((part) => ({ part, picture: this.figure.joints[part.picture] })); },
  },
  watch: {
    shown: { flush: 'post', handler() { this.draw(); } },
    talking() { this.draw(); },
    gesture() { this.draw(); },
  },
  created() {
    /** Shares of walking against standing and of running against walking. */
    Object.assign(this, { weight: 0, haste: 0, phase: 0, travelled: 0, before: null, angles: {}, drawn: 0, aside: [0, 0], hop: 0, mirrored: false, frameId: 0 });
    /** So that two figures never blink together. */
    this.seed = [...this.figure.id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 997, 0) % 17;
  },
  mounted() {
    this.draw();
    if (LIVELY) this.frameId = requestAnimationFrame(this.live);
  },
  beforeUnmount() { cancelAnimationFrame(this.frameId); },
  methods: {
    shape: ({ size: [width, height], pivot: [x, y] }, { shade }) => ({
      width: `${width}px`, height: `${height}px`, left: `${-x}px`, top: `${-y}px`, transformOrigin: `${x}px ${y}px`, filter: shade ? `brightness(${shade})` : null,
    }),
    live(now) {
      this.frameId = requestAnimationFrame(this.live);
      if (now - this.drawn >= IDLE_MS) this.draw(now);
    },
    /** Draws the walking figure. True while it is still blending between standing, walking and running. */
    pose({ facing, travelled, walking, running }) {
      this.facing = facing;
      if (facing === 'left' || facing === 'right') this.mirrored = facing === 'left';
      const gaits = gaitsOf(this.parts);
      if (!gaits) { this.draw(); return false; }
      const start = gaits.walk.planted / 2;
      // Setting off, one foot passes the other, so the planted foot starts where it stood.
      if (!this.weight) this.phase = start;
      const last = this.phase;
      this.phase += (travelled - this.travelled) / mix(gaits.walk.stride, gaits.run.stride, this.haste);
      this.travelled = travelled;
      if (walking && Math.floor(this.phase * 2) > Math.floor(last * 2)) this.$emit('step', { running });
      const now = performance.now();
      const step = this.before === null ? 0 : Math.min(now - this.before, 100) / BLEND_MS;
      const towards = (value, goal) => (value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step));
      const [weight, haste] = [walking ? 1 : 0, walking && running ? 1 : 0];
      this.weight = towards(this.weight, weight);
      this.haste = towards(this.haste, haste);
      const blending = this.weight !== weight || this.haste !== haste;
      this.before = blending || walking ? now : null;
      this.draw(now);
      return blending;
    },
    /** Pieces glide from one gesture to the next instead of jumping. */
    glide(gesture, ms) {
      const share = LIVELY ? 1 - Math.exp(-ms / 110) : 1;
      for (const { id } of this.parts.parts) {
        const goal = typeof gesture[id] === 'number' ? gesture[id] : 0;
        const value = mix(this.angles[id] ?? 0, goal, share);
        this.angles[id] = Math.abs(value - goal) < .05 ? goal : value;
      }
      // Whoever goes aside does so at a walk, with small steps up and down.
      const [x, y] = gesture.move ?? [0, 0];
      const far = Math.hypot(x - this.aside[0], y - this.aside[1]);
      this.aside = this.aside.map((value, i) => mix(value, [x, y][i], LIVELY ? Math.min(1, ms * ASIDE_SPEED / (far || 1)) : 1));
      this.hop = far > 1 && LIVELY ? 5 * Math.abs(Math.sin(Math.hypot(...this.aside) / 15)) : 0;
    },
    draw(now = performance.now()) {
      const { parts, seed, talking } = this;
      const time = LIVELY ? now : 0;
      const gesture = gestureAt(parts, { time, talking, seed, pose: this.gesture });
      this.glide(gesture, Math.min(100, now - this.drawn));
      this.drawn = now;
      const kind = this.shown === 'toward' || this.shown === 'away' ? this.shown : 'side';
      const placed = posePuppet(parts, { kind, phase: this.phase, weight: this.weight, haste: this.haste, angles: this.angles, time, talking, seed });
      const shows = shownOf(parts.parts, gesture, { time, talking, seed });
      const [aside, up] = [this.aside[0], this.aside[1] - this.hop].map((value) => value.toFixed(1));
      this.$refs.body.style.transform = `translate(${aside}px, ${up}px)${this.mirrored && kind === 'side' && !this.view ? ' scaleX(-1)' : ''}`;
      for (const { id, show } of parts.parts) {
        const element = this.$refs[id]?.[0];
        if (!element) continue;
        const { at: [x, y], angle, stretch } = placed[id];
        element.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${angle.toFixed(2)}deg)${stretch === 1 ? '' : ` scaleY(${stretch.toFixed(3)})`}`;
        const [group, state] = show?.split(':') ?? [];
        element.style.visibility = group && shows[group] !== state ? 'hidden' : '';
      }
    },
  },
};
</script>

<style scoped>
.puppet { position: absolute; left: 0; top: 0; pointer-events: none; }
.body { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.shadow { position: absolute; left: -62px; top: -12px; width: 124px; height: 24px; border-radius: 50%; background: #0000004d; }
img { position: absolute; max-width: none; }
</style>
