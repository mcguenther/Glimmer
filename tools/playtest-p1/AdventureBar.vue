<template>
  <PanelFrame v-if="!view.ready" free class="glimmer-bar" :title="view.roomName" :back="view.searching && view.room.exitBox ? ui.backRoom : ui.back" @leave="leave">
    <template #help><button type="button" class="pip-help" disabled><img :src="game.helper.image" alt="" />{{ ui.help }}</button></template>
    <template #inventory>
      <ToolCase inert :ui="ui" :entries="visibleEntries" :selected="view.selectedInv" />
    </template>
  </PanelFrame>
  <PanelFrame v-else class="glimmer-bar" :listing="showList && !replay" :replay="replay || canOpenList" :title="view.roomName" :progress="progress" :hint="view.hintTargetText"
    :back="view.searching && view.room.exitBox ? ui.backRoom : view.searching || !view.room.exitBox ? ui.back : ''" @leave="leave" @ask="view.closeBubble()"
    @companion="playtest.remarkIn(view, playtest.pipReaction())">
    <template v-if="canHint" #help>
      <button type="button" class="pip pip-help tap" :aria-label="game.ui('game.helper', { name: game.helper.name })"
        :disabled="view.charge < 1" @click="view.askHint()">
        <img :src="game.helper.image" alt="" />{{ ui.help }}
      </button>
    </template>
    <button v-if="canOpenList" type="button" class="memory-replay" @click="view.beginSearch()">
      <ClipboardList aria-hidden="true" />{{ playtest.deckUi.openList }}</button>
    <button v-else-if="canReplayMemory" type="button" class="memory-replay"
      @click="playMemory"><Music2 aria-hidden="true" />{{ ui.replay }}</button>
    <button v-else-if="inWorkshop && circuit?.result" class="memory-replay" @click="finale"><Music2 />{{ ui.replayEnd }}</button>
    <ItemList v-else-if="showList" :class="{ dense: orders.length > 4, trio: orders.length === 3 }" ref="list" class="finds" :items="orders" :selected="view.selectedItem"
      :hinted="view.hintedItem" @select="view.selectedItem = $event" />
    <template #inventory>
      <ToolCase ref="case" :ui="ui" :entries="visibleEntries" :selected="view.selectedInv" @select="view.selectInventory($event)" />
    </template>
  </PanelFrame>
  <DebugSkip v-if="view.ready && canHint" search :inert="playtest.conversing || null" @skip="skipSearch" />
  <strong v-if="ending" role="status" class="prototype-end">{{ ui.end }}</strong>
  <CircuitPanel v-if="wiring" @close="closeCircuit" />
  <TuningConsole v-if="open && puzzle" :config="game.roomSession.tuning" :puzzle="puzzle"
    @change="tune('change', $event)" @assist="tune('assist')" @reset="tune('reset')" @close="closeConsole" />
</template>

<script>
import DebugSkip from './DebugSkip.vue';
import CircuitPanel from './CircuitPanel.vue';
import PanelFrame from './PanelFrame.vue';
import TuningConsole from './TuningConsole.vue';
import { ClipboardList, Music2 } from 'lucide-vue-next';
import ItemList from '../../src/game/ui/ItemList.vue';
import ToolCase from './ToolCase.vue';
import { openOrders } from '../../src/engine/progress.js';
import { OPEN_ORDERS } from './objective.js';

export default {
  name: 'AdventureBar',
  components: { DebugSkip, CircuitPanel, PanelFrame, ClipboardList, Music2, TuningConsole, ToolCase, ItemList },
  inject: { view: 'roomView', game: 'game', playtest: 'playtest' },
  emits: ['settings'],
  data() { return { open: false, wiring: false, ending: false, deferred: [] }; },
  mounted() {
    this.game.unlockAudio();
    if (this.view.ready) this.arrive();
  },
  watch: {
    'view.ready'(ready) { if (ready) this.arrive(); },
    conversing: 'pump',
    'view.bubble': 'pump',
    'view.found.length'() {
      // The cleared bench shows the empty mount, with or without the parts for the lens.
      if (this.inWorkshop && !this.circuit && !this.view.room.covered?.length && !this.view.store.state.entries.includes('assemble')) this.introduce('socket');
    },
    /** The console opens by itself once the fork is in place and the ship has asked for help. */
    'playtest.beat'(now, before) {
      const { lowerDeck, goal } = this.game.roomSession;
      if (!now && before?.id === lowerDeck.beats.insert && this.view.room.id === goal.room && this.view.ready && this.puzzle && !this.puzzle.result) {
        this.openConsole(this.view.room.interactions.find(spot => spot.id === goal.interaction));
      }
    },
    'view.searching'(active) {
      if (!this.view.ready) return;
      if (active) this.introduce();
    },
  },
  beforeUnmount() {
    clearTimeout(this.endTimer);
  },
  computed: {
    /** Timed lines wait until the conversation and the case flights are over. */
    conversing() {
      const room = this.view.room.id;
      return this.playtest.beat || this.playtest.conversation?.dialogue.scene === room || this.playtest.caseFlight?.room === room;
    },
    visibleEntries() {
      return this.view.inventory.filter(entry =>
        !this.playtest.caseFlights.some(flight => flight.itemId === entry.id && !flight.landed));
    },
    puzzle() { return this.view.store.state.save.puzzle; },
    ui() { return this.playtest.ui; },
    dialogue() { return this.game.roomSession.dialogue.refs; },
    replay() { return Boolean(this.canReplayMemory || (this.inWorkshop && this.circuit?.result)); },
    canReplayMemory() { return this.view.room.id === this.game.roomSession.echo.room && this.playtest.memoryHeard && !this.view.searching; },
    progress() {
      return (this.showList ? ' · ' + this.foundCount + '/' + this.view.listItems.length : '');
    },
    foundCount() { return this.view.listItems.filter(item => item.found).length; },
    /** Register's list waits in the bar until the player opens it. */
    canOpenList() { return Boolean(this.view.room.searchOnRequest) && !this.view.searching && this.foundCount < this.view.listItems.length; },
    orders() {
      const items = new Map(this.view.listItems.map((item, index) => [item.id, { ...item, next: index >= OPEN_ORDERS }]));
      return openOrders([...items.keys()], this.view.found, OPEN_ORDERS).map(id => items.get(id));
    },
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
      if (view.inventory.length > before) this.introduce();
    },
    /** The ship's story about the winding key ends the second search; later it can be heard again. */
    playMemory() { this.view.store.playBeat(this.game.roomSession.lowerDeck.beats.echo, true); },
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
        this.say(this.dialogue.story.haveFork);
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
    /** The store starts the ship's reaction in the same step. */
    announceResult() { return this.view.store.acknowledgeTuning(); },
    caseOpening() { return this.$refs.case?.openingRect(); },
    receiveFlight(arrival) { this.$refs.case?.receive(arrival); },
    listSlot(id) { return this.$refs.list?.slotRect(id); },
    award(entries) {
      // The store has already saved every award. Keep the case display in sync with each landing.
      this.playtest.caseFlights.push(...entries.map(({ id, room }, index) => ({
        itemId: id, room, source: this.listSlot(id), delay: index === 0 ? 900 : 0,
        shown: false, landed: false,
      })));
    },
    leave() {
      this.view.hint = null;
      this.view.selectedItem = null;
      this.view.showToast('', 0);
      const { ready, searching, room } = this.view;
      const go = () => (ready ? this.view.store.leave() : this.view.store.turnBack());
      // Out of a search inside a room the place stays the same, so nothing changes over.
      if (ready && searching && room.exitBox) go();
      else this.playtest.travel(go);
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
  position: absolute; right: 0; width: 10rem; font-size: .9em; line-height: 1.2;
  display: flex; align-items: center; gap: .6em; align-self: center; padding: 1em;
  color: #ffda92; background: #10232e; border: 1px solid #bc965c; border-radius: .65em; cursor: pointer;
}
.memory-replay:hover { background: #285056; }
.finds { flex: 2; max-width: 47rem; min-height: 0; }
/* Each order is a paper slip with its name in the middle. A find sinks back into the panel. */
.finds :deep(button) {
  justify-content: center; text-align: center; gap: .45em; padding: .2em .8em;
  font-size: .95em; font-weight: 700; line-height: 1.18;
  min-height: max(3.2em, 44px); border: 1px solid var(--slip-edge); border-radius: .65em; cursor: pointer;
  color: var(--slip-ink); background: var(--slip-paper); box-shadow: var(--slip-shadow);
}
.finds :deep(button span) { text-wrap: balance; }
.finds :deep(.spark) { color: #8a5a12; }
.finds :deep(button:enabled:hover) { background: linear-gradient(#fff8e6, #f1dfb6); border-color: #ffdf9a; }
.finds :deep(button[aria-pressed=true]) {
  background: linear-gradient(#ffe39a, #f2bd57); border-color: #fff2b0; box-shadow: 0 0 0 2px #ffcf6b, 0 0 .8em #ffcf6b99;
}
.finds :deep(button.glimmer-hinted) { border-color: #fff2b0; box-shadow: 0 0 0 2px #ffcf6b, 0 0 1em #ffcf6b; }
.finds :deep(button:focus-visible) { outline: 2px solid #9af4e1; outline-offset: 2px; }
.finds :deep(button:disabled) {
  color: #b7cecc; border-color: transparent; background: #0c2129; box-shadow: none; font-weight: 500; cursor: default;
}
.finds.dense {
  flex: 3; grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  grid-template-rows: repeat(2, minmax(0, 1fr));
}
.memory-replay svg { flex: none; }
.dense :deep(button) { height: 100%; }
/* Three orders share one line; the third would otherwise sit alone below. */
.finds.trio { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
.trio :deep(button) { min-height: 3.6em; }
/* A new order appears once the found object has landed in its slot. */
.finds :deep(.next-order) { animation: next-order .35s .85s ease-out both; }
@keyframes next-order { from { opacity: 0; transform: translateY(.4em); } }
@media (prefers-reduced-motion: reduce) {
  .finds :deep(.next-order) { animation: none; }
}
</style>
