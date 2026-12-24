<template>
  <!-- The wound-up beetle sits on the transmitter and ticks the beat for the ship. A click goes on. -->
  <div class="beetle-ticks" @click.stop="skip">
    <img :src="playtest.asset('rooms/cabinet/items/clockwork-beetle/sprite.webp')" alt="" :style="place" />
    <p role="status">{{ playtest.ui.ticking }}</p>
  </div>
</template>

<script>
/** Four ticks, high and low in turn. `at` and `length` are seconds. */
const ticks = [0, .6, 1.2, 1.8].map((at, i) => ({ freq: i % 2 ? 1180 : 1570, at: at + .3, length: .11, gain: .2 }));
const duration = 2900;

/** The picture and its caption tell it without sound, too: the time never depends on the audio. Emits `done` once. */
export default {
  name: 'BeetleTicks',
  inject: ['game', 'playtest'],
  props: { place: { type: Object, required: true } },
  emits: ['done'],
  mounted() {
    this.started = performance.now();
    this.game.audio?.hold('ticking');
    if (document.visibilityState !== 'hidden') this.stop = this.game.audio?.tones(ticks);
    this.timer = setTimeout(() => this.$emit('done'), duration);
  },
  beforeUnmount() {
    clearTimeout(this.timer);
    this.stop?.();
    this.game.audio?.hold('ticking', false);
  },
  methods: {
    /** The click that wound it up may still be on its way. */
    skip() { if (performance.now() - this.started > 700) this.$emit('done'); },
  },
};
</script>

<style scoped>
.beetle-ticks { position: absolute; inset: 0; z-index: 21; cursor: pointer; }
.beetle-ticks img {
  position: absolute; width: 11%; margin: -9% 0 0 -5.5%; transform-origin: 50% 90%;
  filter: drop-shadow(0 .4em .4em #0009);
}
.beetle-ticks p {
  position: absolute; left: 50%; bottom: clamp(.75rem, 4vh, 2.4rem); transform: translateX(-50%);
  padding: .5em 1.1em; white-space: nowrap;
  font-size: clamp(16px, min(1.35vw, 2.4vh), 32px); font-weight: 700; color: #ffe8b6;
  background: #102630ed; border: 1px solid #cba674; border-radius: 2em;
}
@media (prefers-reduced-motion: no-preference) {
  .beetle-ticks img { animation: tick .6s .3s 4 cubic-bezier(.3, 1.6, .6, 1); }
}
@keyframes tick { 0%, 100% { transform: rotate(0); } 12% { transform: rotate(-7deg) translateY(-3%); } 50% { transform: rotate(0); } 62% { transform: rotate(7deg) translateY(-3%); } }
</style>
