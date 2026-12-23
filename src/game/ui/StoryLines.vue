<template>
  <!-- Covers the picture while the lines run: a click anywhere, also on the card, moves on. -->
  <div class="absolute inset-0 z-20" @click="next">
    <div class="speech-place">
      <SpeechCard v-if="current" class="is-steady" :speaker="current.speaker" :cues="cues" :active="active">
        <span class="speech-count" aria-hidden="true">{{ idx + 1 }} / {{ lines.length }}</span>
      </SpeechCard>
    </div>
  </div>
</template>

<script>
import { wordCues } from '../../engine/subtitles.js';
import { speakLine } from '../speech.js';
import SpeechCard from './SpeechCard.vue';

/**
 * Story lines over a picture, one card after another: before and after a search, intro and epilogue.
 * Voiced lines highlight word by word; unvoiced lines show in full. Each line moves on by itself after
 * its spoken length or reading time; a click, Enter or Space moves on at once, and Escape ends the scene. The card has no controls.
 */
export default {
  name: 'StoryLines',
  components: { SpeechCard },
  inject: ['game'],
  props: { lineIds: { type: Array, required: true } },
  emits: ['done'],
  data() { return { idx: 0, cues: [], active: Infinity }; },
  computed: {
    lines() { return this.lineIds.filter((id) => this.game.line(id)); },
    current() { return this.game.line(this.lines[this.idx]); },
    hasVoice() { return Boolean(this.game.mission?.voices?.includes(this.game.lang)); },
  },
  watch: {
    // The settings stop the line; afterwards it starts again from its beginning.
    'game.settingsOpen'(open) { if (open) this.stopLine(); else this.startLine(); },
  },
  mounted() {
    this.onKey = (e) => {
      if (this.game.settingsOpen) return;
      if (e.key === 'Escape') this.finish();
      // A focused button keeps its own Enter and Space; a held key moves only one line.
      else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !e.target.closest?.('button, a')) {
        e.preventDefault();
        this.next();
      }
    };
    window.addEventListener('keydown', this.onKey);
    // Story time: the background music pauses until the last line is over.
    this.game.audio?.hold('cutscene');
    if (!this.lines.length) this.finish();
    else this.startLine();
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.onKey);
    this.stopLine();
    this.game.audio?.hold('cutscene', false);
  },
  methods: {
    stopLine() {
      clearTimeout(this.timer);
      this.speech?.stop();
      this.speech = null;
      this.token = (this.token ?? 0) + 1;
    },
    async startLine() {
      this.stopLine();
      const token = this.token;
      const { text } = this.current;
      this.cues = wordCues(text, []);
      this.active = Infinity;
      const speech = await speakLine({
        base: this.game.base, lang: this.game.lang, lineId: this.lines[this.idx], text, audio: this.game.audio,
        hasVoice: this.hasVoice, isCurrent: () => token === this.token,
        onTick: (i) => { if (token === this.token) this.active = i; },
      });
      if (token !== this.token) { speech.stop(); return; }
      this.speech = speech;
      this.cues = speech.cues;
      this.timer = setTimeout(() => this.next(), speech.durationMs);
    },
    next() {
      if (this.idx + 1 >= this.lines.length) { this.finish(); return; }
      this.idx++;
      this.startLine();
    },
    finish() {
      if (this.finished) return;
      this.finished = true;
      this.stopLine();
      this.$emit('done');
    },
  },
};
</script>
