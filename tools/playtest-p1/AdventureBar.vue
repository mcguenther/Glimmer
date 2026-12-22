<template>
  <PanelFrame v-if="!view.ready" class="glimmer-bar" :title="view.roomName" :back="view.searching && view.room.exitBox ? ui.backRoom : ui.back" @leave="leave">
    <template #help><button type="button" class="pip-help" disabled><img :src="game.helper.image" alt="" />{{ ui.help }}</button></template>
    <template #inventory>
      <ToolCase inert :ui="ui" :entries="visibleEntries" :selected="view.selectedInv" />
    </template>
  </PanelFrame>
  <PanelFrame v-else class="glimmer-bar" :listing="showList && !replay" :replay="replay" :title="view.roomName" :progress="progress" :hint="view.hintTargetText"
    :back="view.searching ? (view.room.exitBox ? ui.backRoom : ui.back) : ''" @leave="leave" @ask="view.closeBubble()"
    @companion="view.say(playtest.pipReaction())">
    <template v-if="canHint" #help>
      <button type="button" class="pip pip-help tap" :aria-label="game.ui('game.helper', { name: game.helper.name })"
        :disabled="view.charge < 1" @click="view.askHint()">
        <img :src="game.helper.image" alt="" />{{ ui.help }}
      </button>
    </template>
    <button v-if="view.room.resonance && playtest.memoryFound" type="button" class="memory-replay"
      @click="playMemory"><Music2 aria-hidden="true" />{{ ui.replay }}</button>
    <button v-else-if="inWorkshop && circuit?.result" class="memory-replay" @click="finale"><Music2 />{{ ui.replayEnd }}</button>
    <ItemList v-else-if="showList" :class="{ dense: view.listItems.length > 4 }" ref="list" class="finds" :items="view.listItems" :selected="view.selectedItem"
      :hinted="view.hintedItem" @select="view.selectedItem = $event" />
    <template #inventory>
      <ToolCase @click.capture="finishFlights" ref="case" :ui="ui" :entries="visibleEntries" :selected="view.selectedInv" @select="view.selectInventory($event)" />
    </template>
  </PanelFrame>
  <DebugSkip v-if="view.ready && canHint" search :inert="playtest.conversing || null" @skip="skipSearch" />
  <RewardFlight v-if="flying && pending.length" :key="pending[0].id" :entry="pending[0]" :caption="ui.reward"
    :source="listSlot(pending[0].id)" :target="$refs.case.slotRect()" @approach="$refs.case.receive()" @land="land" />
  <strong v-if="ending" role="status" class="prototype-end">{{ ui.end }}</strong>
  <CircuitPanel v-if="wiring" @close="closeCircuit" />
  <TuningConsole v-if="open && puzzle" :config="game.roomSession.tuning" :puzzle="puzzle"
    @change="tune('change', $event)" @assist="tune('assist')" @reset="tune('reset')" @close="closeConsole" />
</template>

<script>
import DebugSkip from './DebugSkip.vue';
import CircuitPanel from './CircuitPanel.vue';
import PanelFrame from './PanelFrame.vue';
import RewardFlight from './RewardFlight.vue';
import TuningConsole from './TuningConsole.vue';
import { Music2 } from 'lucide-vue-next';
import ItemList from '../../src/game/ui/ItemList.vue';
import ToolCase from './ToolCase.vue';

export default {
  name: 'AdventureBar',
  components: { DebugSkip, CircuitPanel, PanelFrame, Music2, RewardFlight, TuningConsole, ToolCase, ItemList },
  inject: { view: 'roomView', game: 'game', playtest: 'playtest' },
  emits: ['settings'],
  data() { return { open: false, wiring: false, ending: false, flying: false, pending: [], deferred: [] }; },
  mounted() {
    window.addEventListener('resize', this.finishFlights);
    this.game.unlockAudio();
    if (this.view.ready) this.arrive();
  },
  watch: {
    'view.ready'(ready) { if (ready) this.arrive(); },
    conversing: 'pump',
    'view.bubble': 'pump',
    'playtest.objective'(key) {
      if ((key === 'socket' || key === 'assemble') && this.foundCount === this.view.room.items.length && !this.view.store.state.entries.includes('assemble')) this.introduce(key);
    },
    'view.searching'(active) {
      if (!this.view.ready) return;
      if (active) this.introduce();
      else if (this.view.room.searchFirst && this.foundCount === this.view.room.items.length) {
        this.introduce('cleared');
      }
    },
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.finishFlights);
    clearTimeout(this.rewardTimer);
    clearTimeout(this.endTimer);
  },
  computed: {
    /** Timed lines wait until the conversation and the handover are over. */
    conversing() {
      return this.playtest.conversation?.dialogue.scene === this.view.room.id || this.playtest.handover?.room === this.view.room.id;
    },
    visibleEntries() {
      const handover = this.playtest.handover;
      return this.view.inventory.filter(entry =>
        !(handover?.itemId === entry.id && !handover.landed) && !this.pending.some(item => item.id === entry.id));
    },
    puzzle() { return this.view.store.state.save.puzzle; },
    ui() { return this.playtest.ui; },
    dialogue() { return this.game.roomSession.dialogue.refs; },
    replay() { return Boolean((this.view.room.resonance && this.playtest.memoryFound) || (this.inWorkshop && this.circuit?.result)); },
    progress() {
      return (this.showList ? ' · ' + this.foundCount + '/' + this.view.listItems.length : '');
    },
    foundCount() { return this.view.listItems.filter(item => item.found).length; },
    inWorkshop() { return this.view.room.id === this.game.roomSession.circuit.room; },
    circuit() { return this.view.store.state.save.circuit; },
    showList() {
      return this.view.searching && !this.view.lockedAreas.length &&
        (!this.inWorkshop || this.playtest.objective === 'clearBench');
    },
    canHint() { return this.showList && this.foundCount < this.view.listItems.length; },
  },
  methods: {
    /** Ordinary timed speech. Outside a conversation it behaves exactly like the room's own `say`. */
    say(...line) {
      if (!this.conversing && !this.deferred.length) return this.view.say(...line);
      this.deferred.push(line);
      this.pump();
    },
    /** Play waiting lines in order once the conversation has ended and the previous line is over. */
    pump() {
      if (this.conversing || this.view.bubble || !this.deferred.length) return;
      this.view.say(...this.deferred.shift());
      this.$nextTick(this.pump);
    },
    arrive() {
      if (this.inWorkshop && this.circuit?.result && !this.view.store.state.entries.includes('sent')) this.finale();
      else if (!this.announceResult()) this.introduce();
    },
    skipSearch() {
      if (!this.canHint) return;
      const view = this.view;
      view.closeBubble();
      view.showToast('', 0);
      view.hint = null;
      view.selectedItem = null;
      // Use the ordinary find guard and atomic rewards. Leave locked targets and later visits alone.
      const before = view.inventory.length;
      for (const item of view.listItems) {
        if (!item.found && !view.store.markFound(view.room.id, item)) return;
      }
      if (view.room.resonance) this.playMemory();
      else if (view.inventory.length > before) this.introduce();
    },
    playMemory() {
      this.say(this.dialogue.room.memory, { onEnd: () => {
        if (this.playtest.objective === 'ascend') this.introduce('ascend');
      } });
    },
    introduce(key = this.playtest.objective) {
      const { example } = this.playtest;
      if (example?.handoverId && example.scene === this.view.room.id) return;
      const state = this.view.store.state;
      const line = this.dialogue.entry[key];
      if (!line || state.entries.includes(key)) return;
      this.view.showToast('', 0);
      state.entries = [...state.entries, key];
      this.say(line);
    },
    openCircuit() {
      this.view.closeBubble();
      if (this.circuit?.result) this.finale();
      else {
        this.playtest.recordCue({ action: 'open-circuit', room: this.view.room.id, interaction: this.game.roomSession.circuit.interaction });
        this.wiring = true;
      }
    },
    closeCircuit() {
      this.wiring = false;
      this.playtest.recordCue({ action: 'close-circuit', room: this.view.room.id });
      if (this.circuit?.result) this.$nextTick(this.finale);
    },
    finale() {
      const state = this.view.store.state;
      if (!state.entries.includes('sent')) state.entries = [...state.entries, 'sent'];
      this.ending = true;
      clearTimeout(this.endTimer);
      this.endTimer = setTimeout(() => { this.ending = false; }, 4800);
      const { sent, answer, last } = this.dialogue.room;
      this.say(sent, { onEnd: () => {
        this.say(answer, { onEnd: () => this.say(last) });
      } });
    },
    openConsole(spot) {
      this.view.showToast('', 0);
      if (this.puzzle) {
        this.playtest.recordCue({ action: 'open-tuning', room: this.view.room.id, interaction: spot.id });
        this.open = true;
      }
      else if (this.view.inventory.some(item => item.id === spot.needs)) {
        this.say(this.dialogue.room.use);
      } else this.say(spot.lineWithout);
    },
    tune(action, values) {
      if (this.open) this.view.store.tune(action, values);
    },
    closeConsole() {
      this.open = false;
      this.playtest.recordCue({ action: 'close-tuning', room: this.view.room.id });
      this.$nextTick(this.announceResult);
    },
    announceResult() {
      if (!this.view.store.acknowledgeTuning()) return false;
      this.say(this.dialogue.room.tuningDone);
      return true;
    },
    caseOpening() { return this.$refs.case?.openingRect(); },
    receiveHandover(arrival) { this.$refs.case?.receive(arrival); },
    listSlot(id) { return this.$refs.list?.slotRect(id); },
    award(entries) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return this.$nextTick(() => this.introduce());
      this.pending = this.view.inventory.filter(item => entries.some(entry => entry.id === item.id));
      this.rewardTimer = setTimeout(() => {
        this.view.showToast('', 0);
        this.flying = true;
      }, 900);
    },
    land() {
      this.pending.shift();
      if (!this.pending.length) this.finishFlights();
    },
    finishFlights() {
      clearTimeout(this.rewardTimer);
      const awarded = this.flying || this.pending.length;
      this.flying = false;
      this.pending = [];
      if (awarded) this.introduce();
    },
    leave() {
      this.view.hint = null;
      this.view.selectedItem = null;
      this.view.showToast('', 0);
      this.view.store.leave();
    },
  },
};
</script>

<style scoped>

.prototype-end {
  position: fixed; top: 6%; left: 50%; transform: translateX(-50%); z-index: 25;
  border: 2px solid #e8ba74; border-radius: .65em; color: #ffdf9a;
  background: #10232ef5; padding: .8em 1.5em; font-size: 1.35em;
  box-shadow: 0 .4em 2em #04111baa; pointer-events: none; text-align: center;
}
.memory-replay {
  position: absolute; right: 0; width: 8rem; font-size: .9em; line-height: 1.2;
  display: flex; align-items: center; gap: .6em; align-self: center; padding: 1em;
  color: #ffda92; background: #10232e; border: 1px solid #bc965c; border-radius: .65em; cursor: pointer;
}
.memory-replay:hover { background: #285056; }
.finds { flex: 2; max-width: 47rem; min-height: 0; }
.finds :deep(button) {
  border-radius: .65em; color: #f9f2da; background: #10232e;
  border: 1px solid #587376; min-height: 3.2em; cursor: pointer;
}
.finds :deep(button[aria-pressed=true]), .finds :deep(button:hover) { border-color: #f6c46f; }
.finds :deep(button:disabled) { color: #b7cecc; border-color: transparent; background: #0c2129; cursor: default; }
.finds.dense {
  flex: 3; grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
  grid-template-rows: repeat(2, minmax(0, 1fr));
}
.dense :deep(button) { height: 100%; padding-inline: .25em; }
@media (max-width: 1150px) {
  .dense :deep(button:disabled img) { display: none; }
}
</style>
