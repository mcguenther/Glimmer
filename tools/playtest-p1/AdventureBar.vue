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
    <button v-else-if="canReplayReply" type="button" class="memory-replay" @click="playtest.travel(() => view.store.playBeat(beats.reply, true))"><Music2 />{{ ui.replayEnd }}</button>
    <ItemList v-else-if="showList" :class="{ dense: orders.length > 4,}" ref="list" class="finds" :items="orders" :selected="view.selectedItem"
      :hinted="view.hintedItem" @select="view.selectedItem = $event" />
    <template #inventory>
      <ToolCase ref="case" :ui="ui" :entries="visibleEntries" :selected="view.selectedInv" @select="view.selectInventory($event)" />
    </template>
  </PanelFrame>
  <DebugSkip v-if="view.ready && canHint" search :inert="playtest.conversing || null" @skip="skipSearch" />
  <p v-if="ending" role="status" class="mission-end"><strong>{{ ui.end }}</strong>{{ ui.finished }}</p>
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
  data() { return { open: false, wiring: false, ending: false }; },
  mounted() {
    this.game.unlockAudio();
    if (this.view.ready) this.announceResult();
  },
  watch: {
    'view.ready'(ready) { if (ready) this.announceResult(); },
    /** What a story beat leads to: the console opens, the ship waits for an answer, the mission is over. */
    'playtest.beat'(now, before) {
      if (now || !before || !this.view.ready) return;
      const { lowerDeck: { beats }, goal } = this.game.roomSession;
      if (before.id === beats.insert && this.view.room.id === goal.room && this.puzzle && !this.puzzle.result) {
        this.openConsole(this.view.room.interactions.find(spot => spot.id === goal.interaction));
      } else if (before.id === beats.confession) this.playtest.address();
      else if (before.id === beats.farewell) {
        this.ending = true;
        this.endTimer = setTimeout(() => { this.ending = false; }, 9000);
      }
    },
  },
  beforeUnmount() {
    clearTimeout(this.endTimer);
  },
  computed: {
    visibleEntries() {
      return this.view.inventory.filter(entry =>
        !this.playtest.caseFlights.some(flight => flight.itemId === entry.id && !flight.landed));
    },
    puzzle() { return this.view.store.state.save.puzzle; },
    ui() { return this.playtest.ui; },
    dialogue() { return this.game.roomSession.dialogue.refs; },
    beats() { return this.game.roomSession.lowerDeck.beats; },
    replay() { return Boolean(this.canReplayMemory || this.canReplayReply); },
    canReplayReply() { return this.inWorkshop && this.playtest.facts.complete; },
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
      return this.view.searching && !this.view.lockedAreas.length && this.playtest.beat?.id !== this.beats.reply &&
        (!this.inWorkshop || this.playtest.objective === 'clearBench');
    },
    unfinished() { return this.showList && this.foundCount < this.view.listItems.length; },
    /** With the can in hand Pip helps with the plant; the rest of the list is optional. */
    canHint() { return this.unfinished && this.playtest.objective !== 'water'; },
  },
  methods: {
    skipSearch() {
      if (!this.canHint) return;
      const view = this.view;
      view.closeBubble();
      view.showToast('', 0);
      view.hint = null;
      view.selectedItem = null;
      // Use the ordinary find guard and rewards. Someone comments on a find for the case, so that one comes last.
      const kept = view.room.items.filter(item => item.inventory && !item.inventorySource).map(({ id }) => id);
      const open = view.listItems.filter(item => !item.found);
      for (const item of [...open.filter(({ id }) => !kept.includes(id)), ...open.filter(({ id }) => kept.includes(id))]) {
        if (!view.store.markFound(view.room.id, item)) return;
      }
    },
    /** The ship's story about the winding key ends the second search; later it can be heard again. */
    playMemory() { this.view.store.playBeat(this.game.roomSession.lowerDeck.beats.echo, true); },
    openCircuit() {
      this.view.closeBubble();
      if (this.circuit?.result) this.playtest.address();
      else {
        this.playtest.recordCue({ action: 'open-circuit', room: this.view.room.id, interaction: this.game.roomSession.circuit.interaction });
        this.wiring = true;
      }
    },
    closeCircuit() {
      this.wiring = false;
      this.playtest.recordCue({ action: 'close-circuit', room: this.view.room.id });
    },
    openConsole(spot) {
      this.view.showToast('', 0);
      if (this.puzzle) {
        this.playtest.recordCue({ action: 'open-tuning', room: this.view.room.id, interaction: spot.id });
        this.open = true;
      }
      else if (this.view.inventory.some(item => item.id === spot.needs)) {
        this.view.say(this.dialogue.story.haveFork);
      } else this.view.say(spot.lineWithout);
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

.mission-end {
  position: fixed; top: 6%; left: 50%; transform: translateX(-50%); z-index: 25; display: grid; gap: .1em;
  border: 2px solid #e8ba74; border-radius: .65em; color: #ffdf9a;
  background: #10232ef5; padding: .8em 1.8em; font-size: 1.1em;
  box-shadow: 0 .4em 2em #04111baa; pointer-events: none; text-align: center;
}
.mission-end strong { font-size: 1.35em; }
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
/* A new order appears once the found object has landed in its slot. */
.finds :deep(.next-order) { animation: next-order .35s .85s ease-out both; }
@keyframes next-order { from { opacity: 0; transform: translateY(.4em); } }
@media (prefers-reduced-motion: reduce) {
  .finds :deep(.next-order) { animation: none; }
}
</style>
