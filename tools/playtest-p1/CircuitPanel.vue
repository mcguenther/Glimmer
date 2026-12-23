<template>
  <dialog ref="panel" class="circuit-panel" :aria-label="ui.circuitTitle" @close="$emit('close')">
    <DebugSkip v-if="!result" @skip="view.store.wire('assist')" />
    <h2>{{ ui.circuitTitle }}</h2>
    <div role="status" class="brief">
      <strong v-if="result">{{ ui.powered }}</strong>
      <SpeechCard v-else-if="view.bubble?.inline" v-bind="view.bubble" />
      <SpeechCard v-else inline :speaker="game.line(lineStart).speaker" :text="game.line(lineStart).text" />
    </div>
    <ConduitsGame :key="result || 'board'" class="circuit-board" :config="config.grid"
      :initial-tiles="save.circuit?.tiles" :solved="Boolean(result)" @turn="view.store.wire('turn', $event)" />
    <footer>
      <PipHelp v-if="!result" compact circuit @ask="view.closeBubble()" />
      <button v-if="!result" type="button" class="wire-assist" @click="view.store.wire('assist')">{{ ui.circuitHelp }}</button>
      <button type="button" class="close-board" autofocus @click="$refs.panel.close()">{{ ui.close }}</button>
    </footer>
  </dialog>
</template>

<script>
import DebugSkip from './DebugSkip.vue';
import ConduitsGame from '../../src/game/minigames/conduits/ConduitsGame.vue';
import SpeechCard from '../../src/game/ui/SpeechCard.vue';
import PipHelp from './PipHelp.vue';

export default {
  name: 'CircuitPanel',
  components: { DebugSkip, ConduitsGame, SpeechCard, PipHelp },
  inject: { game: 'game', view: 'roomView', playtest: 'playtest' },
  emits: ['close'],
  computed: {
    ui() { return this.playtest.ui; },
    config() { return this.game.roomSession.circuit; },
    lineStart() { return this.game.roomSession.dialogue.refs.story.circuitStart; },
    save() { return this.view.store.state.save; },
    result() { return this.save.circuit?.result; },
  },
  mounted() {
    this.$refs.panel.showModal();
    this.view.say(this.lineStart, { inline: true });
  },
  watch: {
    result(value) {
      if (!value) return;
      this.view.closeBubble();
      this.game.audio?.sfx('use');
      this.timer = setTimeout(() => this.$refs.panel.close(), 1300);
    },
  },
  beforeUnmount() {
    clearTimeout(this.timer);
    if (this.view.bubble?.inline) this.view.closeBubble();
  },
};
</script>

<style scoped>
.circuit-panel {
  margin: auto; width: min(94vw, 43rem); max-height: 96dvh; padding: clamp(.85rem, 3vh, 1.65rem);
  background: linear-gradient(145deg,#20434b,#0d202b); color: #fff3d6;
  border: 2px solid #ba965c; border-radius: 1.25rem; box-shadow: 0 1rem 5rem #0009;
}
.circuit-panel::backdrop { background: #04111be0; }
h2 { color: #ffdd96; font-size: 1.45rem; font-weight: bold; }
.brief { margin-block: .6rem; min-height: 5em; }
.brief strong { display: block; color: #a7fbea; font-size: 1.3em; padding-top: 1em; text-align: center; }
.circuit-board { justify-content: center; font-size: clamp(8px, min(2vw, 2.1vh), 15px); }
.circuit-board :deep(button) { cursor: pointer; border: 1px solid #618285; }
.circuit-board :deep(button:hover) { background: #43666b; }
.circuit-board :deep(.glimmer-pipe.on) { color: #69ffe5; stroke: currentColor; fill: currentColor; }
footer { margin-top: 1rem; display: flex; gap: .6rem; flex-wrap: wrap; }
footer button { cursor: pointer; min-height: 44px; padding: .5em .9em; border-radius: .6em; border: 1px solid #78a5a3; }
footer button:hover { background: #34545a; }
.close-board { margin-left: auto; color: #ffda92; }
</style>
