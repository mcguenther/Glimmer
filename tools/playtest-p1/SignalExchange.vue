<template>
  <!-- The greeting travels to the planet in the big window, and a reply comes back. A click goes on. -->
  <div class="signal-exchange" :data-phase="phase" @click.stop="skip">
    <svg viewBox="0 0 1376 768" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath :id="uid + 'panes'"><path v-for="pane in panes" :key="pane" :d="pane" /></clipPath>
        <filter :id="uid + 'glow'" x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <g :clip-path="`url(#${uid}panes)`"><g :filter="`url(#${uid}glow)`">
        <template v-if="phase === 'song'">
          <path class="song" pathLength="100" :d="songWave" />
          <circle v-for="(note, i) in song" :key="i" class="note" r="7" :cx="note.x" :cy="note.y" :style="{ '--at': note.at + 's' }" />
        </template>
        <!-- Three voices, one of them a little off. -->
        <g v-else-if="phase === 'reply'" class="reply">
          <g v-for="(ring, i) in rings" :key="i" class="ring" :style="{ '--at': chord[i].at + 's' }">
            <ellipse cx="672" cy="196" :rx="ring.r" :ry="ring.r * .92" :transform="`rotate(${ring.tilt} 672 196) translate(${ring.off} 0)`" />
          </g>
        </g>
      </g></g>
    </svg>
    <p v-if="caption" role="status"><Music2 aria-hidden="true" />{{ caption }}</p>
  </div>
</template>

<script>
import { useId } from 'vue';
import { Music2 } from 'lucide-vue-next';

/** Panes of the big window, in pixels of the 1376 × 768 picture. */
const panes = ['M120 260C128 130 220 58 345 52L355 418L300 432L124 372Z', 'M373 50C530 50 660 85 747 158L748 326L380 412Z', 'M761 178C790 205 803 250 804 318L762 326Z'];
/** The ship's song: clean, with its small wobble. `at` and `length` are seconds. */
const melody = [[392, 0, .7], [494, .6, .6], [587, 1.1, .9], [523, 1.9, .5], [494, 2.35, .5], [440, 2.8, .8], [494, 3.5, 1.7]];
const song = melody.map(([freq, at, length], i) => ({ freq, at, length, wobble: 5, x: 150 + i * 72, y: 330 - (freq - 392) * .55 - i * 9 }));
/** The reply: one chord. The voices start one after the other, and the middle one is slightly flat. */
const chord = [{ freq: 294, at: 0 }, { freq: 362, at: .16 }, { freq: 440, at: .27 }].map(note => ({ ...note, length: 2.9, gain: .13, wobble: 7 }));
const rings = [{ r: 122, tilt: 0, off: 0 }, { r: 158, tilt: -9, off: 13 }, { r: 194, tilt: 2, off: 0 }];
const steps = [['song', 5400], ['pause', 1700], ['reply', 3400], ['quiet', 2000]];

/**
 * Song, silence and reply, then a moment in which nobody explains anything. Pictures and captions tell it without
 * sound, too: the time never depends on the audio. Emits `done` once.
 */
export default {
  name: 'SignalExchange',
  components: { Music2 },
  inject: ['game', 'playtest'],
  emits: ['done'],
  data: () => ({ uid: useId(), panes, song, chord, rings, step: 0 }),
  computed: {
    phase() { return steps[this.step][0]; },
    caption() { return { song: this.playtest.ui.shipSong, reply: this.playtest.ui.reply }[this.phase]; },
    /** The tuned wave with its wobble, from the ship's side of the window to the planet. */
    songWave() {
      const points = Array.from({ length: 121 }, (_, i) => {
        const t = i / 120;
        const x = 110 + t * 520, wobble = 1 + .22 * Math.sin(t * 31);
        return `${x.toFixed(1)} ${(352 - t * 140 + Math.sin(t * 50) * 17 * wobble).toFixed(1)}`;
      });
      return 'M' + points.join('L');
    },
  },
  mounted() {
    this.started = performance.now();
    this.game.audio?.hold('signal');
    document.addEventListener('visibilitychange', this.hush);
    this.play();
  },
  beforeUnmount() {
    clearTimeout(this.timer);
    this.stop?.();
    this.game.audio?.hold('signal', false);
    document.removeEventListener('visibilitychange', this.hush);
  },
  methods: {
    play() {
      const [phase, duration] = steps[this.step];
      const notes = { song, reply: chord }[phase];
      if (notes && document.visibilityState !== 'hidden') this.stop = this.game.audio?.tones(notes);
      this.timer = setTimeout(() => {
        if (this.step === steps.length - 1) return this.$emit('done');
        this.step++;
        this.play();
      }, duration);
    },
    hush() { if (document.visibilityState === 'hidden') this.stop?.(); },
    /** The second click of a double click on the line before must not skip the song. */
    skip() { if (performance.now() - this.started > 700) this.$emit('done'); },
  },
};
</script>

<style scoped>
.signal-exchange { position: absolute; inset: 0; z-index: 21; cursor: pointer; }
.signal-exchange svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.song { fill: none; stroke: #ffe1a0; stroke-width: 5; stroke-linecap: round; }
.note { fill: #fff6dc; }
.ring ellipse { fill: none; stroke: #9ff3e4; stroke-width: 6; }
.ring:nth-child(2) ellipse { stroke: #ffc1a1; stroke-dasharray: 26 9; }
.signal-exchange p {
  position: absolute; left: 50%; bottom: clamp(.75rem, 4vh, 2.4rem); transform: translateX(-50%);
  display: flex; align-items: center; gap: .55em; padding: .5em 1.1em; white-space: nowrap;
  font-size: clamp(16px, min(1.35vw, 2.4vh), 32px); font-weight: 700; color: #ffe8b6;
  background: #102630ed; border: 1px solid #cba674; border-radius: 2em;
}
.signal-exchange p svg { position: static; width: 1.2em; height: 1.2em; }
@media (prefers-reduced-motion: no-preference) {
  .song { stroke-dasharray: 100; animation: travel 4.6s linear both; }
  .note { animation: sound .5s ease-out var(--at) both; }
  .ring { transform-origin: 672px 196px; animation: arrive 2.8s ease-out var(--at) both; }
  .reply { animation: tremble .16s linear infinite alternate; }
}
@keyframes travel { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
@keyframes sound { from { opacity: 0; } 40% { opacity: 1; r: 13px; } }
@keyframes arrive { from { opacity: 0; transform: scale(.75); } 25% { opacity: 1; } to { opacity: .55; transform: scale(1.12); } }
@keyframes tremble { from { transform: translate(-1.2px, .8px); } to { transform: translate(1.2px, -.8px); } }
</style>
