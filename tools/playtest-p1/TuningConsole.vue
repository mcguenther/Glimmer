<template>
  <dialog ref="dialog" class="tuning-console" :aria-labelledby="titleId" :aria-describedby="instructionsId"
    @close="$emit('close')">
    <DebugSkip v-if="!puzzle.result" @skip="$emit('assist')" />
    <header class="console-header">
      <AudioLines class="console-mark" aria-hidden="true" />
      <h2 :id="titleId" tabindex="-1" autofocus class="font-display">{{ ui.title }}</h2>
      <span class="console-status" :class="{ 'is-tuned': puzzle.result }" role="status">
        {{ puzzle.result ? ui[puzzle.result] : ui.ready }}
      </span>
    </header>

    <div :id="instructionsId" class="console-instructions">
      <Subtitles v-if="view.bubble?.inline" v-bind="view.bubble" size="text-base" />
      <template v-else>{{ puzzle.result ? ui.done : ui.instructions }}</template>
    </div>

    <div class="console-instrument">
      <ul class="signal-key" :aria-label="ui.signals">
        <li class="target-key">{{ ui.target }}</li>
        <li class="current-key">{{ ui.current }}</li>
      </ul>
      <TuningGame class="console-tuning" :config="config" :current="puzzle.values" :solved="Boolean(puzzle.result)"
        @change="$emit('change', $event)" />
    </div>

    <footer class="console-actions">
      <PipHelp v-if="!puzzle.result" compact @ask="view.closeBubble()" />
      <button v-if="!puzzle.result" type="button" class="tuning-assist" @click="$emit('assist')">
        <img :src="game.helper.image" alt="" />
        {{ ui.assist }}
      </button>
      <button v-if="!puzzle.result" type="button" class="tuning-reset" @click="$emit('reset')">
        <RotateCcw aria-hidden="true" />{{ ui.reset }}
      </button>
      <button ref="close" type="button" class="tuning-close" :class="{ 'is-continue': puzzle.result }"
        @click="$refs.dialog.close()">
        {{ puzzle.result ? ui.continue : ui.close }}
        <ArrowRight v-if="puzzle.result" aria-hidden="true" />
      </button>
    </footer>
  </dialog>
</template>

<script>
import DebugSkip from './DebugSkip.vue';
import PipHelp from './PipHelp.vue';
import Subtitles from '../../src/game/ui/Subtitles.vue';
import { useId } from 'vue';
import { ArrowRight, AudioLines, RotateCcw } from 'lucide-vue-next';
import TuningGame from '../../src/game/minigames/tuning/TuningGame.vue';

const text = {
  en: {
    title: 'Song console',
    ready: 'Fork in place',
    solved: 'Tuned',
    assisted: 'Tuned by Pip',
    instructions: 'Adjust the ship’s song until it follows the dotted reference wave. A close match is enough.',
    done: 'The ship has its pitch back.',
    signals: 'Waveform legend',
    target: 'Reference tone',
    current: 'Ship’s song',
    assist: 'Let Pip tune it',
    reset: 'Reset sliders',
    close: 'Close',
    continue: 'Continue',
  },
  de: {
    title: 'Liedkonsole',
    ready: 'Stimmgabel eingesetzt',
    solved: 'Gestimmt',
    assisted: 'Von Pip gestimmt',
    instructions: 'Stell das Lied des Schiffs so ein, dass es der gepunkteten Welle folgt. Eine ungefähre Übereinstimmung reicht.',
    done: 'Das Schiff hat seinen Ton wieder.',
    signals: 'Legende zu den Wellenformen',
    target: 'Referenzton',
    current: 'Lied des Schiffs',
    assist: 'Pip stimmen lassen',
    reset: 'Regler zurücksetzen',
    close: 'Schließen',
    continue: 'Weiter',
  },
};

export default {
  name: 'TuningConsole',
  components: { DebugSkip, PipHelp, Subtitles, ArrowRight, AudioLines, RotateCcw, TuningGame },
  inject: { game: 'game', view: 'roomView' },
  props: {
    config: { type: Object, required: true },
    puzzle: { type: Object, required: true },
  },
  emits: ['change', 'reset', 'assist', 'close'],
  data() {
    return { titleId: useId(), instructionsId: useId() };
  },
  computed: {
    ui() { return text[this.game.lang] ?? text.en; },
  },
  watch: {
    'puzzle.result'(result) {
      if (!result) return;
      this.view.closeBubble();
      this.$nextTick(() => this.$refs.close?.focus());
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduced) {
        this.$refs.dialog.animate([
          { opacity: 1, transform: 'scale(1)', offset: .8 },
          { opacity: 0, transform: 'scale(.98)' },
        ], { duration: 1400, easing: 'ease-out' });
      }
      this.finishTimer = setTimeout(() => this.$refs.dialog.close(), reduced ? 850 : 1400);
    },
  },
  mounted() {
    this.$refs.dialog.showModal();
    if (!this.puzzle.result) this.view.say(this.game.roomSession.dialogue.refs.room.tuningStart, { inline: true });
  },
  beforeUnmount() {
    if (this.view.bubble?.inline) this.view.closeBubble();
    clearTimeout(this.finishTimer);
    this.$refs.dialog.close();
  },
};
</script>

<style scoped>
.tuning-console {
  --c-surface: #071d22;
  --c-line: #527877;
  --c-muted: #e7bd77;
  --c-accent: #8af3d9;
  --c-glow: #b7ffe9;
  --theme-radius: .55rem;
  color-scheme: dark;
  box-sizing: border-box;
  width: min(calc(100% - 1.5rem), 48rem);
  max-height: calc(100dvh - 1.5rem);
  margin: auto;
  padding: clamp(.85rem, 3vw, 1.5rem);
  overflow: auto;
  border: 1px solid #d5ab73;
  border-radius: 1rem;
  background: radial-gradient(ellipse at top left, #2b5354, transparent 70%), linear-gradient(155deg, #1d383d, #0b1c25);
  box-shadow: inset 0 0 0 3px #12262c, inset 0 0 0 4px #9f7a4c55, 0 1.4rem 5rem #000b;
  color: #fff3da;
}
.tuning-console::backdrop { background: #041316c9; }
.console-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .55rem .8rem;
  padding-bottom: .65rem;
  border-bottom: 1px solid #ac8b605c;
}
.console-mark {
  box-sizing: content-box;
  width: 1.4rem;
  height: 1.4rem;
  padding: .5rem;
  border: 1px solid #ac8b60;
  border-radius: .55rem;
  background: #172f36;
  color: #ffda92;
}
.console-header h2 {
  flex: 1 1 auto;
  color: #fff0c8;
  font-size: clamp(1.35rem, 4vw, 2.1rem);
  font-weight: 650;
  line-height: 1.1;
}
.console-status {
  display: inline-flex;
  align-items: center;
  gap: .45rem;
  min-height: 1.85rem;
  padding: .2rem .55rem;
  border: 1px solid #94794d;
  border-radius: 2rem;
  background: #232e2e;
  color: #ffda92;
  font-size: .82rem;
  font-weight: 700;
}
.console-status::before {
  width: .44rem;
  height: .44rem;
  flex: none;
  border-radius: 50%;
  background: currentColor;
  content: '';
}
.console-status.is-tuned {
  border-color: #609f8e;
  background: #12392f;
  color: #afffe5;
}
.console-instructions :deep(.grid) { display: block; }
.console-instructions :deep(p) { display: inline; margin-right: .5em; }
.console-instructions {
  padding-block: .6rem;
  line-height: 1.3;
  text-wrap: pretty;
}
.console-instrument {
  padding: clamp(.6rem, 2vw, .95rem);
  border: 1px solid #5b807d;
  border-radius: .75rem;
  background: linear-gradient(155deg, #142f35, #0d242d);
  box-shadow: inset 0 2px 6px #0414189c;
}
.signal-key {
  display: flex;
  flex-wrap: wrap;
  gap: .25rem 1rem;
  margin-bottom: .4rem;
  color: #f7e9ca;
  font-size: .86rem;
}
.signal-key li { display: flex; align-items: center; gap: .45rem; }
.signal-key li::before { width: 1.5rem; border-top: 3px solid var(--c-accent); content: ''; }
.signal-key .target-key::before { border-top: 3px dotted var(--c-muted); }
.console-tuning { width: 100%; gap: .45rem; }
.console-tuning :deep(svg) { height: clamp(5.5rem, 24dvh, 12rem); background: #071d22; }
.console-tuning :deep(.tabular-nums) { color: #d3efe9; font-size: .9rem; }
.console-tuning :deep(.grid-cols-3) { gap: clamp(.45rem, 2vw, 1rem); }
.console-tuning :deep(label) {
  min-width: 0;
  gap: .1rem;
  padding: .42rem .55rem 0;
  border: 1px solid #3c6062;
  border-radius: .45rem;
  background: #162f36;
}
.console-tuning :deep(label span) { font-family: inherit; font-size: .92rem; overflow-wrap: anywhere; }
.console-tuning :deep(input) {
  width: 100%;
  min-height: 44px;
  min-width: 0;
  accent-color: var(--c-accent);
  cursor: pointer;
}
.console-tuning :deep(input:disabled) { cursor: default; }
.console-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .45rem;
  margin-top: .65rem;
}
.console-actions button {
  display: inline-flex;
  align-items: center;
  gap: .4rem;
  min-height: 44px;
  padding: .25rem .7rem;
  border: 1px solid #678a89;
  border-radius: .5rem;
  background: #19333a;
  color: inherit;
  font-weight: 700;
  cursor: pointer;
}
.console-actions button:hover { background: #2a5055; }
.console-actions svg { width: 1.05rem; height: 1.05rem; flex: none; }
.console-actions .tuning-assist { color: #b8ffed; }
.tuning-assist img { width: 1.85rem; height: 1.85rem; object-fit: contain; }
.tuning-close { margin-inline-start: auto; }
.console-actions .is-continue { border-color: #ffda92; background: #ffda92; color: #302316; }
.console-actions .is-continue:hover { background: #fff0bd; }
.console-actions button:focus-visible, .console-tuning :deep(input:focus-visible) {
  outline: 2px solid #ffdc97;
  outline-offset: 2px;
}
@media (max-width: 28rem) {
  .console-tuning :deep(.grid-cols-3) { grid-template-columns: minmax(0, 1fr); }
  .console-tuning :deep(label) { grid-template-columns: minmax(5.3rem, 28%) minmax(0, 1fr); align-items: center; padding: 0 .55rem; }
}
@media (min-width: 39rem) and (max-height: 31rem) {
  .tuning-console[open] { display: grid; grid-template-columns: minmax(0, 1fr) auto; padding: .8rem; }
  .console-header, .console-instructions, .console-instrument { grid-column: 1 / -1; }
  .console-header { padding-bottom: .45rem; }
  .console-instructions { padding-block: .45rem; }
  .console-instrument { padding: .55rem; }
  .console-tuning { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); column-gap: .85rem; }
  .console-tuning :deep(svg) { height: 7rem; }
  .console-tuning :deep(.tabular-nums) { grid-column: 1; }
  .console-tuning :deep(.grid-cols-3) { grid-area: 1 / 2 / span 2; grid-template-columns: minmax(0, 1fr); gap: .25rem; }
  .console-tuning :deep(label) { grid-template-columns: minmax(5.4rem, 31%) minmax(0, 1fr); align-items: center; padding: 0 .55rem; }
  .console-actions { grid-column: 1 / -1; }
}
</style>
