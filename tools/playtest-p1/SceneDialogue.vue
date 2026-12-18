<template>
  <section v-show="!paused" ref="root" class="scene-dialogue" :aria-label="ui.replies" :data-phase="step.phase"
    @click.stop @pointerdown.stop>
    <div class="dialogue-frame">
      <svg class="speech-pointer" aria-hidden="true">
        <polygon v-if="wedge" :class="kind" :points="wedge" />
      </svg>
      <div class="speech-band" :class="'beside-' + placement.side" :style="bandStyle">
        <span v-if="kind === 'companion'" ref="symbol" class="companion-symbol"><img :src="playtest.portrait" alt="" /></span>
        <div ref="bubble" class="speech-bubble" :class="[kind, { anchored: Boolean(target) }]" :data-speaker="step.line.speaker"
          :data-voice="voiced || null">
          <p class="speaker-name">
            <Radio v-if="kind === 'intercom'" class="signal" aria-hidden="true" />
            <span>{{ name }}</span>
            <small v-if="kind === 'intercom' && !target" class="sr-only">{{ ui.intercom }}</small>
          </p>
          <p ref="line" class="spoken-line" tabindex="-1" aria-live="polite">{{ text }}</p>
        </div>
      </div>

      <div class="reply-panel" :class="'is-' + step.phase">
        <ol v-if="step.phase === 'choices'" class="choices" :aria-label="ui.replies">
          <li v-for="(choice, index) in step.choices" :key="index">
            <button type="button" :aria-keyshortcuts="String(index + 1)" @click="choose(index, $event)">
              <span class="choice-number">{{ index + 1 }}</span>
              <span>{{ choice.label[lang] }}</span>
            </button>
          </li>
        </ol>
        <template v-else>
          <p v-if="step.reply" class="spoken-choice"><strong>{{ ui.you }}</strong> <span>{{ step.reply.label[lang] }}</span></p>
          <div class="panel-actions">
            <slot v-if="step.phase === 'end'" name="end" />
            <button v-if="step.phase === 'end'" type="button" class="step-button" @click="close($event)" @keydown="holdRepeat">
              {{ ui.close }} <X aria-hidden="true" />
            </button>
            <button v-else type="button" class="step-button" @click="advance($event)" @keydown="holdRepeat">
              {{ ui.continue }} <ChevronRight aria-hidden="true" />
            </button>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>

<script>
import { ChevronRight, Radio, X } from 'lucide-vue-next';
import { advanceDialogue, bubblePlacement, chooseReply, dialogueStep, pointerWedge, startDialogue } from '../../src/engine/dialogue.js';
import { dialogueUi, speakers } from './dialogues.js';
import { speakLine } from '../../src/game/speech.js';

/**
 * In-scene conversation: the latest counterpart line in an upper bubble, numbered replies in a
 * panel low over the scene. Covers only the scene, never the instrument bar. Text only, no voice.
 */
export default {
  name: 'SceneDialogue',
  components: { ChevronRight, Radio, X },
  inject: ['playtest', 'game'],
  props: {
    dialogue: { type: Object, required: true },
    /** Named places in this scene: `{ name: { box: [left, top, width, height] in percent, aim } }`. */
    anchors: { type: Object, default: () => ({}) },
  },
  emits: ['finish', 'close'],
  data() {
    return { state: startDialogue(this.dialogue), paused: false, wedge: '', voiced: null };
  },
  computed: {
    lang() { return this.playtest.lang; },
    ui() { return dialogueUi[this.lang]; },
    step() { return dialogueStep(this.dialogue, this.state); },
    presentation() { return speakers[this.step.line.speaker] ?? { kind: 'local' }; },
    kind() { return this.presentation.kind; },
    name() {
      const cast = this.playtest.session.mission.cast?.[this.step.line.speaker];
      return (cast ?? this.presentation).name[this.lang];
    },
    text() {
      const { lineId, text } = this.step.line;
      return lineId ? this.playtest.text.lines[lineId].text : text[this.lang];
    },
    /** The scene place this line points at; a speaker without one here stays unanchored. */
    target() { return this.anchors[this.step.line.anchor] ?? null; },
    placement() { return bubblePlacement(this.target?.box); },
    bandStyle() {
      const { side, start, end } = this.placement;
      if (side === 'left') return { paddingRight: end + '%' };
      if (side === 'right') return { paddingLeft: start + '%' };
      return null;
    },
  },
  watch: {
    step: {
      handler(step, previous) {
        if (step.phase === 'end' && previous?.phase !== 'end') this.$emit('finish');
        this.speak();
        this.focusLine();
        this.$nextTick(this.measure);
      },
    },
    paused(paused) {
      if (paused) this.silence();
      else this.$nextTick(this.measure);
    },
  },
  mounted() {
    window.addEventListener('keydown', this.onKeydown);
    // The game unlocks audio on the first gesture; the browser allows playback once it is complete.
    window.addEventListener('pointerup', this.retryVoice, { capture: true });
    this.resizer = new ResizeObserver(() => this.measure());
    this.resizer.observe(this.$refs.root);
    this.resizer.observe(this.$refs.bubble);
    // Settings, Pip's help, the tool case and puzzles are modal dialogs. While one is open the
    // conversation steps aside and ignores digits; it returns unchanged when the dialog closes.
    this.modals = new MutationObserver(this.checkModals);
    this.modals.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] });
    this.checkModals();
    if (this.step.phase === 'end') this.$emit('finish');
    this.speak();
    this.focusLine();
    this.measure();
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.onKeydown);
    window.removeEventListener('pointerup', this.retryVoice, { capture: true });
    this.silence();
    this.resizer.disconnect();
    this.modals.disconnect();
  },
  methods: {
    checkModals() { this.paused = Boolean(document.querySelector('dialog[open]')); },
    focusLine() {
      this.$nextTick(() => {
        if (!this.paused && !document.querySelector('dialog[open]')) this.$refs.line?.focus({ preventScroll: true });
      });
    },
    measure() {
      const { root, bubble, symbol } = this.$refs;
      if (!root || !bubble || this.paused) return;
      const frame = root.getBoundingClientRect();
      const box = bubble.getBoundingClientRect();
      const rect = { left: box.left - frame.left, top: box.top - frame.top, width: box.width, height: box.height };
      let points = null;
      if (symbol) {
        const disc = symbol.getBoundingClientRect();
        const center = { x: disc.left - frame.left + disc.width / 2, y: disc.top - frame.top + disc.height / 2 };
        points = pointerWedge(rect, center, { gap: disc.width / 2 - 1, halfWidth: 9 });
      } else if (this.target) {
        const [left, top, width, height] = this.target.box;
        const point = { x: frame.width * (left + width / 2) / 100, y: frame.height * (top + height * (this.target.aim ?? .35)) / 100 };
        points = pointerWedge(rect, point, { gap: 6, halfWidth: 12 });
      }
      this.wedge = points ? points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ') : '';
    },
    /**
     * An existing mission line keeps its recorded voice; new lines are text only. Audio never
     * advances the conversation, and a new line, pause or exit stops the previous recording.
     */
    async speak() {
      this.silence();
      const { lineId } = this.step.line;
      const { game } = this;
      if (!lineId || this.paused || !game.audio?.unlocked || !game.mission?.voices?.includes(this.lang)) return;
      const token = this.voiceToken;
      const speech = await speakLine({
        base: game.base, lang: this.lang, lineId, text: this.text, audio: game.audio,
        isCurrent: () => token === this.voiceToken && !this.paused && document.visibilityState !== 'hidden',
      });
      if (token !== this.voiceToken) { speech.stop(); return; }
      this.speech = speech;
      if (speech.voiced) this.voiced = lineId;
    },
    silence() {
      this.voiceToken = (this.voiceToken ?? 0) + 1;
      this.speech?.stop();
      this.speech = null;
      this.voiced = null;
    },
    /** Browsers block playback before the first gesture. A tap on the scene or line then plays the current line. */
    retryVoice(event) {
      if (this.voiced || !this.step.line.lineId || event.target?.closest?.('button, a, dialog')) return;
      this.$nextTick(this.speak);
    },
    choose(index, event) {
      if (this.paused || event?.detail > 1) return;
      this.state = chooseReply(this.dialogue, this.state, index);
    },
    advance(event) {
      if (this.paused || event?.detail > 1) return;
      this.state = advanceDialogue(this.dialogue, this.state);
    },
    close(event) {
      if (this.paused || event?.detail > 1) return;
      this.$emit('close');
    },
    /** A held Enter must not run through several lines. */
    holdRepeat(event) { if (event.repeat) event.preventDefault(); },
    onKeydown(event) {
      if (this.paused || this.step.phase !== 'choices' || event.defaultPrevented || event.repeat || event.isComposing
        || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !/^[1-9]$/.test(event.key)
        || event.target?.closest?.('input, textarea, select, [contenteditable], dialog')
        || document.querySelector('dialog[open]')) return;
      const index = Number(event.key) - 1;
      if (!this.step.choices[index]) return;
      event.preventDefault();
      this.choose(index);
    },
  },
};
</script>

<style scoped>
.scene-dialogue {
  position: absolute; inset: 0; z-index: 21; container-type: size;
  color: #fff3da; text-align: left; cursor: default;
}
.dialogue-frame {
  position: absolute; inset: 0; display: grid; grid-template-rows: auto minmax(.75rem, 1fr) auto;
  padding: 3cqh 0 4cqh; font-size: clamp(14px, 1.5cqw, 19px); line-height: 1.38;
}
.speech-pointer { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.speech-pointer polygon { stroke-width: 1.5; stroke-linejoin: round; }

.speech-band {
  display: flex; align-items: flex-start; gap: 1.1em; min-height: 0;
  padding-inline: 2.5cqw; justify-content: center; position: relative;
}
.speech-band.beside-left { justify-content: flex-end; padding-left: 2.5cqw; }
.speech-band.beside-right { justify-content: flex-start; padding-right: 2.5cqw; }
.speech-bubble {
  position: relative; max-width: min(46cqw, 32em); min-width: min(14em, 40cqw); max-height: 38cqh; overflow-y: auto;
  padding: .7em 1em .8em; border: 1.5px solid; border-radius: .9em; box-shadow: 0 .5em 1.6em #030c1299;
  scrollbar-width: thin;
}
.speaker-name { display: flex; align-items: center; gap: .4em; margin-bottom: .2em; font-weight: 750; letter-spacing: .01em; }
.spoken-line { outline: none; text-wrap: pretty; }
.signal { width: 1.15em; height: 1.15em; flex: none; }

/* Ship: a named, warm intercom card. It points only at a local anchor such as the Core crystal. */
.speech-bubble.intercom { background: linear-gradient(160deg, #573a1f, #36230f); border-color: #e2ad62; }
.intercom .speaker-name { color: #ffd690; }
polygon.intercom { fill: #4a3119; stroke: #e2ad62; }
/* Pip: teal companion symbol with a bubble pointing at it. */
.speech-bubble.companion { background: linear-gradient(160deg, #0f4245, #0a2a31); border-color: #6fe0cb; }
.companion .speaker-name { color: #8ff3df; }
polygon.companion { fill: #0d3a3e; stroke: #6fe0cb; }
.companion-symbol {
  flex: none; display: grid; place-items: center; width: 3.6em; height: 3.6em; margin-top: .2em;
  border-radius: 50%; background: radial-gradient(circle at 40% 35%, #1f6d6a, #0a2c32 72%);
  border: 2px solid #6fe0cb; box-shadow: 0 0 1em #4fd6c066, 0 .3em .8em #030c1299;
}
.companion-symbol img { width: 72%; height: 72%; object-fit: contain; }
/* The small voice: quieter, cooler and unframed by a device; readable but clearly not the ship. */
.speech-bubble.muted {
  background: #262b36; border-color: #8f93a6; border-style: dashed; color: #dfe1ea; font-style: italic;
  box-shadow: 0 .4em 1.2em #030c1266;
}
.muted .speaker-name { color: #b9bdd0; font-style: normal; font-weight: 650; }
polygon.muted { fill: #262b36; stroke: #8f93a6; stroke-dasharray: 4 3; }
/* Someone standing in the scene, like Schwelle at the corridor door. */
.speech-bubble.local { background: linear-gradient(160deg, #183842, #0f2630); border-color: #cba674; }
.local .speaker-name { color: #f3cf86; }
polygon.local { fill: #13303a; stroke: #cba674; }

.speech-band { grid-row: 1; }
.reply-panel {
  grid-row: 3; align-self: end; justify-self: center; width: min(92cqw, 40em); max-height: 52cqh; overflow-y: auto;
  padding: .45em; border: 1px solid #b9925a99; border-radius: .9em;
  background: #0b1f29f2; box-shadow: 0 .6em 2em #030c12b3; scrollbar-width: thin;
}
.reply-panel.is-response { width: min(92cqw, 34em); }
.reply-panel.is-continue, .reply-panel.is-end { width: auto; max-width: min(92cqw, 34em); }
.choices { display: grid; gap: .3em; }
.choices button {
  display: grid; width: 100%; grid-template-columns: 1.7em 1fr; align-items: center; gap: .6em;
  min-height: 44px; padding: .3em .7em; text-align: left; line-height: 1.28; color: inherit;
  border: 1px solid #45696b; border-radius: .55em; background: #142e38; cursor: pointer;
}
.choices button:hover, .choices button:focus-visible { background: #254c51; border-color: #9dcac0; }
.choices button:active { background: #356369; }
.choice-number {
  display: grid; place-items: center; min-height: 1.6em; border: 1px solid #8e744d;
  border-radius: .35em; color: #ffde9e; font-weight: 750;
}
.reply-panel.is-response { display: flex; flex-wrap: wrap; align-items: center; gap: .3em .6em; }
.spoken-choice { flex: 1 1 14em; padding: .35em .6em; color: #b7d7d2; }
.spoken-choice strong { color: #8fc9c0; margin-right: .3em; }
.panel-actions { margin-left: auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: .6em; padding: 0 .2em .1em; }
.step-button {
  display: inline-flex; align-items: center; gap: .3em; min-height: 44px; padding: 0 .8em;
  border: 1px solid #b68b53; border-radius: .5em; background: #624624; color: #fff2cc; font-weight: 700; cursor: pointer;
}
.step-button svg { width: 1.1em; height: 1.1em; }
.step-button:hover { background: #795629; }
button:focus-visible { outline: 2px solid #ffe2a0; outline-offset: -2px; }
</style>
