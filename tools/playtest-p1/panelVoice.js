import { wordCues } from '../../src/engine/subtitles.js';
import { speakLine } from '../../src/game/speech.js';

/**
 * Plays the recording of a line which a panel shows. The whole text is readable from the start and nothing waits for the
 * sound; `panelCues` and `panelActive` let a card light up the words. A line without a recording stays silent.
 */
export const panelVoice = {
  data() { return { panelCues: null, panelActive: Infinity }; },
  beforeUnmount() { this.hush(); },
  methods: {
    async voice(lineId) {
      this.hush();
      const { game } = this;
      const line = game.line(lineId);
      const token = this.voiceToken;
      this.panelCues = wordCues(line.text, []);
      if (!line.voiced) return;
      game.audio?.hold('panel');
      const speech = await speakLine({
        base: game.base, lang: game.lang, lineId, text: line.text, audio: game.audio,
        isCurrent: () => token === this.voiceToken && document.visibilityState !== 'hidden',
        onTick: (index) => {
          if (token !== this.voiceToken) return;
          this.panelActive = index;
          if (index === Infinity || index >= this.panelCues.length) game.audio?.hold('panel', false);
        },
      });
      if (token !== this.voiceToken) { speech.stop(); return; }
      this.panelSpeech = speech;
      this.panelCues = speech.cues;
    },
    /** End the recording, e.g. when the panel closes or shows another line. */
    hush() {
      this.voiceToken = (this.voiceToken ?? 0) + 1;
      this.panelSpeech?.stop();
      this.panelSpeech = null;
      this.panelActive = Infinity;
      this.game.audio?.hold('panel', false);
    },
  },
};
