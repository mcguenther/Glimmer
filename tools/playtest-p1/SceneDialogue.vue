<template>
  <section v-show="!paused" ref="root" class="scene-dialogue" :aria-label="name" :data-phase="choosing ? 'choices' : 'speaking'"
    :data-line="line.lineId"
    @click.stop="skip" @pointerdown.stop="downs++">
    <div class="dialogue-frame">
      <svg class="speech-pointer" aria-hidden="true">
        <polygon v-if="wedge" :class="kind" :points="wedge" />
      </svg>
      <div class="speech-band" :class="'beside-' + placement.side" :style="bandStyle">
        <span v-if="kind === 'companion'" ref="symbol" class="companion-symbol"><img :src="playtest.portrait" alt="" /></span>
        <div ref="bubble" class="speech-card speech-bubble" :class="[kind, { anchored: Boolean(target) }]" :data-speaker="line.speaker"
          :data-voice="voiced || null">
          <Subtitles :speaker="name" :cues="cues" :active="active" size="text-[1em]" />
          <span v-if="kind === 'intercom' && !target" class="sr-only">{{ ui.intercom }}</span>
        </div>
      </div>

      <div class="reply-panel" :class="choosing ? 'is-choices' : 'is-speaking'">
        <ol v-if="choosing" class="choices" :aria-label="ui.replies">
          <li v-for="(entry, position) in offered" :key="entry.index ?? 'farewell'">
            <button type="button" :class="{ farewell: entry.farewell }" :aria-keyshortcuts="String(position + 1)" @click.stop="pick(position, $event)">
              <span class="choice-number">{{ position + 1 }}</span>
              <span>{{ entry.text }}</span>
            </button>
          </li>
        </ol>
        <p v-else-if="step.reply" class="spoken-choice"><strong>{{ game.speakerName('visitor') }}</strong> {{ game.line(step.reply.labelId).text }}</p>
        <button v-else-if="lineId" type="button" class="continue-line" @click.stop="skip">{{ ui.next }}</button>
      </div>
    </div>
  </section>
</template>

<script>
import {
  bubblePlacement, chooseReply, closesAfterLine, continuesAfterLine, dialogueStep, finishLine, greetingStep, openChoices, pointerWedge, savedDialogue,
  startDialogue,
} from '../../src/engine/dialogue.js';
import { wordCues } from '../../src/engine/subtitles.js';
import Subtitles from '../../src/game/ui/Subtitles.vue';
import { speakLine } from '../../src/game/speech.js';
import { dialogueUi, speakers } from './dialogues.js';

/**
 * In-scene conversation: the latest counterpart line in an upper bubble that reveals word by word
 * like every other spoken line, and the remaining replies in a list low over the scene. Once a line
 * has been spoken the next replies appear by themselves; the last reply always leaves.
 * Timing follows the words or the reading time, never audio events, so muted or missing audio works.
 */
export default {
  name: 'SceneDialogue',
  components: { Subtitles },
  inject: ['playtest', 'game'],
  props: {
    dialogue: Object,
    lineId: String,
    record: Boolean,
    /** Where an earlier visit left off: `{ node, used }`. */
    saved: { type: Object, default: null },
    /** Named places in this scene: `{ name: { box: [left, top, width, height] in percent, aim } }`. */
    anchors: { type: Object, default: () => ({}) },
  },
  emits: ['progress', 'close', 'reply', 'handover'],
  data() {
    return {
      state: this.dialogue ? startDialogue(this.dialogue, this.saved) : null,
      // Coming back to a conversation that has run before: a short greeting, then the remaining replies.
      greeting: this.dialogue ? greetingStep(this.dialogue, this.saved) : null,
      said: null,
      // Pointer presses so far, and how many there had been when the replies appeared.
      downs: 0, downsAtChoices: 0, pickClicked: false, paused: false, wedge: '', voiced: null, cues: [], active: Infinity, choosing: false };
  },
  computed: {
    lang() { return this.playtest.lang; },
    ui() { return dialogueUi[this.lang]; },
    step() {
      if (this.lineId) return { line: { lineId: this.lineId, speaker: this.game.line(this.lineId).speaker } };
      return this.greeting ?? dialogueStep(this.dialogue, this.state);
    },
    /** The line on screen: the one last spoken, which can outlast the step that produced it. */
    line() { return this.said ?? this.step.line; },
    presentation() { return speakers[this.line.speaker] ?? { kind: 'local' }; },
    kind() { return this.presentation.kind; },
    name() {
      const cast = this.playtest.session.mission.cast?.[this.line.speaker];
      return (cast ?? this.presentation).name[this.lang];
    },
    spoken() { return this.game.line(this.step.line.lineId); },
    /** Remaining replies, then the way out. */
    offered() {
      const offered = openChoices(this.dialogue, this.state)
        .map(({ index, choice }) => ({ index, choice, text: this.game.line(choice.labelId).text }));
      if (this.dialogue.farewellId) offered.push({ farewell: true, text: this.game.line(this.dialogue.farewellId).text });
      return offered;
    },
    /** The scene place this line points at; a speaker without one here stays unanchored. */
    target() { return this.anchors[this.line.anchor] ?? null; },
    placement() { return bubblePlacement(this.target?.box); },
    bandStyle() {
      const { side, start, end } = this.placement;
      if (side === 'left') return { paddingRight: end + '%' };
      if (side === 'right') return { paddingLeft: start + '%' };
      return null;
    },
  },
  watch: {
    paused(paused) {
      // A dialog on top stops the line; afterwards the line starts again from its beginning.
      if (paused) this.silence();
      else {
        if (!this.choosing) this.speak();
        this.$nextTick(this.measure);
      }
    },
  },
  mounted() {
    window.addEventListener('keydown', this.onKeydown);
    this.resizer = new ResizeObserver(() => this.measure());
    this.resizer.observe(this.$refs.root);
    this.resizer.observe(this.$refs.bubble);
    // Settings and fullscreen stay usable. While a modal dialog is open the conversation steps
    // aside and ignores digits; it returns unchanged when the dialog closes.
    this.modals = new MutationObserver(this.checkModals);
    this.modals.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] });
    this.checkModals();
    this.speak();
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.onKeydown);
    this.silence();
    this.resizer.disconnect();
    this.modals.disconnect();
  },
  methods: {
    checkModals() { this.paused = Boolean(document.querySelector('dialog[open]')); },
    /** Speak the current line: recorded voice for existing lines, word-by-word reading time otherwise. */
    async speak() {
      this.silence();
      this.choosing = false;
      this.said = this.step.line;
      const { id: lineId, text, voiced } = this.spoken;
      this.cues = wordCues(text, []);
      this.active = Infinity;
      this.$nextTick(this.measure);
      if (this.paused) return;
      const token = this.token;
      const { game } = this;
      if (this.record && !this.recordedStep) {
        game.roomSession.onDialogue?.(this.spoken);
        this.recordedStep = true;
      }
      const speech = await speakLine({
        base: game.base, lang: this.lang, lineId, text, audio: game.audio, hasVoice: voiced,
        isCurrent: () => token === this.token && !this.paused && document.visibilityState !== 'hidden',
        onTick: (index) => { if (token === this.token) this.active = index; },
      });
      if (token !== this.token) { speech.stop(); return; }
      this.speech = speech;
      this.cues = speech.cues;
      if (speech.voiced) this.voiced = lineId;
      // A line followed by replies hands over as soon as it is complete: the recorded words have been
      // spoken, or every word is revealed. A line followed by another line keeps its reading time.
      const choicesNext = this.leadsToChoices();
      let doneMs = speech.durationMs;
      if (speech.voiced) {
        if (choicesNext) doneMs = Math.round(Math.max(0, ...speech.cues.map((cue) => cue.end)) * 1000);
      } else if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && speech.cues.length > 1) {
        // The same reveal as an ordinary unrecorded line.
        const stepMs = Math.min(190, speech.durationMs * .65 / speech.cues.length);
        this.active = 0;
        this.readTimer = setInterval(() => {
          if (++this.active >= speech.cues.length - 1) clearInterval(this.readTimer);
        }, stepMs);
        if (choicesNext) doneMs = Math.ceil(stepMs * (speech.cues.length - 1));
      } else if (choicesNext) doneMs = 0;
      this.lineTimer = setTimeout(() => { if (token === this.token) this.lineDone(true); }, doneMs);
    },
    /** True when the replies come right after the current line. */
    leadsToChoices() {
      if (this.lineId || closesAfterLine(this.dialogue, this.state)) return false;
      if (this.greeting) return true;
      const { dialogue, state } = this;
      if (!continuesAfterLine(dialogue, state)) return true;
      const next = finishLine(dialogue, state);
      return state.reply !== null && next.node === state.node && !continuesAfterLine(dialogue, next);
    },
    /** Stop the line's timers; the recording too, unless its last word has simply been spoken. */
    silence(keepVoice = false) {
      this.token = (this.token ?? 0) + 1;
      clearInterval(this.readTimer);
      clearTimeout(this.lineTimer);
      if (keepVoice) this.lingering = this.speech;
      else {
        this.speech?.stop();
        this.lingering?.stop();
        this.lingering = null;
      }
      this.speech = null;
      this.voiced = null;
    },
    /** A spoken (or skipped) line is over: follow on by itself, or offer the remaining replies. */
    lineDone(keepVoice = false) {
      if (this.paused || document.querySelector('dialog[open]')) return;
      const { handoverId, line } = this.step;
      const handover = handoverId ? { eventId: handoverId, lineId: line.lineId } : null;
      // A recording may trail a little after its last word; it fades out under the replies.
      this.silence(keepVoice);
      this.active = Infinity;
      if (this.lineId || (!this.greeting && closesAfterLine(this.dialogue, this.state))) {
        if (handover) this.setState(finishLine(this.dialogue, this.state), handover);
        this.$emit('close');
        return;
      }
      this.recordedStep = false;
      if (this.greeting) {
        this.greeting = null;
        this.showChoices();
      } else if (continuesAfterLine(this.dialogue, this.state)) {
        const before = this.state;
        this.setState(finishLine(this.dialogue, before), handover);
        // A reply that loops back to the same question keeps the response on screen and offers the
        // remaining replies at once instead of repeating the question.
        const looped = before.reply !== null && this.state.node === before.node && !continuesAfterLine(this.dialogue, this.state);
        if (looped) this.showChoices();
        else this.speak();
      } else this.showChoices(handover);
    },
    showChoices(handover) {
      this.choosing = true;
      this.downsAtChoices = this.downs;
      // The conversation has now been heard: the next visit starts with a short greeting.
      this.saveProgress(this.state, handover);
      this.focusReplies();
    },
    /** A click or tap on the conversation ends the line on screen; one line per click. */
    skip(event) {
      // The second click of a double click on a reply leaves its answer alone.
      const afterPick = this.pickClicked && event?.detail > 1;
      this.pickClicked = false;
      if (this.paused || this.choosing || afterPick) return;
      this.lineDone();
    },
    setState(state, handover) {
      this.state = state;
      this.saveProgress(state, handover);
    },
    saveProgress(state, handover) {
      const saved = savedDialogue(this.dialogue, state);
      if (handover) {
        const { symbol, bubble } = this.$refs;
        const source = (symbol ?? bubble)?.getBoundingClientRect();
        this.$emit('handover', { ...handover, saved, source });
      } else this.$emit('progress', saved);
    },
    focusReplies() {
      this.$nextTick(() => {
        if (!this.paused) this.$refs.root?.querySelector('.choices button')?.focus({ preventScroll: true });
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
    /** One reply per press: replies vanish while the answer is spoken, so repeats find nothing. */
    pick(position, event) {
      if (this.paused || !this.choosing || event?.detail > 1) return;
      // A click that was pressed before the replies appeared (one that skipped the line) chooses none.
      if (event?.detail > 0 && this.downs === this.downsAtChoices) return;
      const entry = this.offered[position];
      if (!entry) return;
      this.choosing = false;
      this.pickClicked = event?.detail > 0;
      if (entry.farewell) {
        this.silence();
        this.$emit('close');
        return;
      }
      this.$emit('reply', entry.choice);
      this.recordedStep = false;
      this.setState(chooseReply(this.dialogue, this.state, entry.index));
      this.speak();
    },
    onKeydown(event) {
      // A held Enter that skipped a line must not go on to activate the reply focused afterwards.
      if (event.key === 'Enter' && event.repeat && event.target?.closest?.('.scene-dialogue')) {
        event.preventDefault();
        return;
      }
      if (this.paused || event.defaultPrevented || event.repeat || event.isComposing
        || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
        || event.target?.closest?.('input, textarea, select, [contenteditable], dialog')
        || document.querySelector('dialog[open]')) return;
      // Enter skips the line on screen, like a click; it never activates a reply that appears afterwards.
      if (event.key === 'Enter' && !this.choosing && !event.target?.closest?.('button, a')) {
        event.preventDefault();
        this.skip();
        return;
      }
      if (!this.choosing || !/^[1-9]$/.test(event.key)) return;
      const position = Number(event.key) - 1;
      if (!this.offered[position]) return;
      event.preventDefault();
      this.pick(position);
    },
  },
};
</script>

<style scoped>
.scene-dialogue {
  position: absolute; inset: 0; z-index: 21; container-type: size;
  color: #fff0d6; text-align: left; cursor: default;
}
.dialogue-frame {
  position: absolute; inset: 0; display: grid; grid-template-rows: auto minmax(.75rem, 1fr) auto;
  padding: 4cqh 0 5cqh; font-size: clamp(14px, 1.5cqw, 19px); line-height: 1.38;
}
.speech-pointer { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.speech-pointer polygon { stroke-width: 1.2; stroke-linejoin: round; }

.speech-band {
  grid-row: 1; display: flex; align-items: flex-start; gap: 1.1em; min-height: 0;
  padding-inline: 2.5cqw; justify-content: center; position: relative;
}
.speech-band.beside-left { justify-content: flex-end; padding-left: 2.5cqw; }
.speech-band.beside-right { justify-content: flex-start; padding-right: 2.5cqw; }
.speech-bubble { position: relative; max-width: min(44cqw, 32em); min-width: min(14em, 40cqw); max-height: 38cqh; overflow-y: auto; scrollbar-width: thin; }
.companion-symbol {
  flex: none; display: grid; place-items: center; width: 3.6em; height: 3.6em; margin-top: .2em;
  border-radius: 50%; background: radial-gradient(circle at 40% 35%, #1f6d6a, #0a2c32 72%);
  border: 2px solid #6fe0cb; box-shadow: 0 0 1em #4fd6c066, 0 .3em .8em #030c1299;
}
.companion-symbol img { width: 72%; height: 72%; object-fit: contain; }
polygon.intercom { fill: #3a302d; stroke: #b98d5f; }
polygon.companion { fill: #183f44; stroke: #6fd2bf; }
polygon.muted { fill: #302d46; stroke: #a59cbd; }
polygon.local { fill: #1b2f37; stroke: #a9c9c0; }

/* Variant B: an unboxed, numbered list low and centred over the scene. */
.reply-panel {
  grid-row: 3; align-self: end; justify-self: center; width: min(62cqw, 46em); max-height: 52cqh; overflow-y: auto;
  scrollbar-width: thin;
}
.reply-panel.is-choices, .reply-panel:has(.spoken-choice) {
  padding: .55em .9em .65em; border-left: 2px solid #d3a66eb4; border-radius: 3px 1.2em 1.2em 3px;
  background: linear-gradient(90deg, #091923f6 8%, #0c2027ea 64%, #13252beb); box-shadow: 0 .8em 2.2em #070e15a6;
}
.choices { display: grid; gap: .1em; font-family: var(--font-display, Georgia, serif); font-size: 1.04em; font-weight: 540; }
.choices button {
  position: relative; display: grid; width: 100%; grid-template-columns: 1.1em minmax(0, 1fr); align-items: baseline; gap: .56em;
  min-height: 44px; padding: .2em .3em; text-align: left; line-height: 1.23; color: #fff0d6;
  border: 0; border-radius: .4em; background: none; cursor: pointer; text-wrap: pretty;
}
.choices button:hover, .choices button:focus-visible { color: #ffda93; background: #ffffff0d; outline: none; }
.choices button:hover .choice-number::after, .choices button:focus-visible .choice-number::after {
  content: ''; position: absolute; left: -.5em; top: 50%; width: .28em; aspect-ratio: 1;
  background: #ffe1a0; box-shadow: 0 0 .55em #ffe1a0; transform: translateY(-50%) rotate(45deg);
}
.choice-number { color: #e4b46e; font-size: .79em; font-weight: 740; font-variant-numeric: tabular-nums; }
.continue-line {
  display: block; margin-inline: auto; min-height: 44px; padding: .3em .85em;
  color: #ffda93; background: #102832; border: 1px solid #aa865c; border-radius: .55em;
}
.continue-line:hover, .continue-line:focus-visible { background: #285056; outline-offset: -2px; }
.choices .farewell { color: #cfe3de; font-style: italic; }
.spoken-choice { color: #b7d7d2; font-family: var(--font-display, Georgia, serif); font-size: 1.05em; }
.spoken-choice strong { color: #8fc9c0; margin-right: .3em; font-family: Figtree, system-ui, sans-serif; font-size: .85em; }
</style>
