<template>
  <dialog ref="dialog" class="closing-screen" :class="{ fresh }" tabindex="-1" autofocus aria-labelledby="closing-title" @close="$emit('close')">
    <h2 id="closing-title">{{ page === 'log' ? ui.log : ui.credits }}</h2>
    <component :is="page === 'log' ? 'ClosingLog' : 'ClosingCredits'" class="page" :data-page="page" />
    <footer>
      <template v-if="page === 'log'">
        <button type="button" @click="$refs.dialog.close()"><DoorOpen aria-hidden="true" />{{ ui.stay }}</button>
        <button type="button" class="main" @click="turn('credits')">{{ ui.toCredits }}<ArrowRight aria-hidden="true" /></button>
      </template>
      <template v-else>
        <button type="button" @click="turn('log')"><ArrowLeft aria-hidden="true" />{{ ui.toLog }}</button>
        <button type="button" @click="replay"><Music2 aria-hidden="true" />{{ ui.replay }}</button>
        <component :is="playtest.released ? 'a' : 'button'" class="home" v-bind="playtest.released ? { href: home } : { type: 'button' }"
          @click="playtest.released || playtest.exit()"><House aria-hidden="true" />{{ ui.home }}</component>
        <button type="button" class="main" @click="$refs.dialog.close()"><DoorOpen aria-hidden="true" />{{ ui.stay }}</button>
      </template>
    </footer>
  </dialog>
</template>

<script>
import { ArrowLeft, ArrowRight, DoorOpen, House, Music2 } from 'lucide-vue-next';
import { localizedPath } from '../../../src/i18n/index.js';
import { duet, duetMs } from '../song.js';
import ClosingCredits from './ClosingCredits.vue';
import ClosingLog from './ClosingLog.vue';
import closing from './closing.json';

/** A double click on the last line, or one more to skip it, must not press a button here. */
const FRESH_MS = 700;

/** The end of the act: what the player has met and found, then the credits. The game stays behind it as it is. */
export default {
  name: 'ClosingScreen',
  components: { ArrowLeft, ArrowRight, ClosingCredits, ClosingLog, DoorOpen, House, Music2 },
  inject: ['game', 'playtest'],
  props: {
    /** Song and reply sound together once, when the act has just ended. */
    music: Boolean,
  },
  emits: ['close', 'replay'],
  data: () => ({ page: 'log', fresh: true }),
  computed: {
    ui() { return closing.ui[this.playtest.lang]; },
    home() { return localizedPath(this.playtest.lang, '/'); },
  },
  mounted() {
    this.$refs.dialog.showModal();
    this.freshTimer = setTimeout(() => { this.fresh = false; }, FRESH_MS);
    if (!this.music || document.visibilityState === 'hidden') return;
    this.game.audio?.hold('closing');
    this.stop = this.game.audio?.tones(duet);
    this.musicTimer = setTimeout(this.hush, duetMs);
    document.addEventListener('visibilitychange', this.hush);
  },
  beforeUnmount() {
    clearTimeout(this.freshTimer);
    this.hush();
  },
  methods: {
    hush() {
      clearTimeout(this.musicTimer);
      document.removeEventListener('visibilitychange', this.hush);
      this.stop?.();
      this.game.audio?.hold('closing', false);
    },
    /** The button that was pressed is gone, so the focus returns to the screen itself. */
    turn(page) {
      this.page = page;
      this.$refs.dialog.focus();
    },
    replay() {
      this.$refs.dialog.close();
      this.$emit('replay');
    },
  },
};
</script>

<style scoped>
.closing-screen {
  box-sizing: border-box; margin: auto; padding: 1em 1.4em 1.1em; overflow: hidden; outline: none;
  width: min(100vw - 2.4rem, 84rem); max-width: none; height: min(100dvh - 1.6rem, 58rem); max-height: none;
  font-size: clamp(10.5px, min(1.4vw, 2.25dvh), 22px); line-height: 1.3;
  color: #fff5df; background: linear-gradient(145deg, #21434b, #0c212d);
  border: 1px solid #b99762; border-radius: 1rem; box-shadow: 0 1rem 4rem #01090c88;
}
.closing-screen[open] { display: flex; flex-direction: column; gap: .8em; }
.closing-screen::backdrop { background: #04121bb5; }
.fresh { pointer-events: none; }
h2 { flex: none; text-align: center; color: #ffda92; font-family: var(--theme-font-display); font-size: 1.75em; font-weight: 600; line-height: 1.25; }
.page { flex: 1; min-height: 0; }
footer { flex: none; display: flex; justify-content: space-between; gap: .7em; }
footer > * {
  display: flex; align-items: center; justify-content: center; gap: .5em; min-height: 44px; padding: .35em 1em; text-align: center; line-height: 1.15;
  border: 1px solid #759c99; border-radius: .6rem; background: #10232e; font-weight: 700; cursor: pointer;
}
footer > :hover { background: #30595f; }
footer .main { color: #ffdf9a; border-color: #e8ba74; background: linear-gradient(150deg, #63472d, #34291f); }
footer .main:hover { background: #714825; }
footer :focus-visible { outline: 3px solid #ffdc97; outline-offset: 2px; }
footer svg { flex: none; width: 1.25em; height: 1.25em; }
@media (prefers-reduced-motion: no-preference) {
  .closing-screen { animation: arrive .5s ease-out; }
  .closing-screen::backdrop { animation: dim .5s ease-out; }
}
@keyframes arrive { from { opacity: 0; transform: translateY(1.2em); } }
@keyframes dim { from { opacity: 0; } }
</style>
