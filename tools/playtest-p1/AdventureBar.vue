<template>
  <div class="glimmer-bar instrument-panel" :style="view.barStyle">
    <div class="switches">
      <button type="button" :aria-label="game.ui('game.settings')" @click="$emit('settings')"><Settings /></button>
      <button v-if="game.fullscreenAvailable" type="button" :aria-label="game.ui(game.fullscreen ? 'game.fullscreenExit' : 'game.fullscreen')" @click="game.toggleFullscreen()">
        <component :is="game.fullscreen ? 'Minimize' : 'Maximize'" />
      </button>
    </div>
    <div class="guide">
      <button v-if="canHint" type="button" class="pip tap" :aria-label="game.ui('game.helper', { name: game.helper.name })"
        :disabled="view.charge < 1" @click="view.askHint()">
        <img :src="game.helper.image" alt="" />{{ ui.help }}
      </button>
      <PipHelp v-else-if="playtest.objective !== 'finished'" @ask="view.closeBubble()" />
      <img v-else :src="game.helper.image" class="mascot" alt="" />
      <div role="status">
        <strong>{{ view.roomName }} <span v-if="showList"> · {{ foundCount }}/{{ view.listItems.length }}</span></strong>
        <p class="objective">{{ view.hintTargetText || playtest.cue }}</p>
        <p v-if="view.selectedInv" class="held">{{ ui.held }} · {{ game.itemName(view.selectedInv) }}</p>
      </div>
    </div>
    <button v-if="view.room.resonance && playtest.memoryFound" type="button" class="memory-replay"
      @click="playMemory"><Music2 aria-hidden="true" />{{ ui.replay }}</button>
    <button v-else-if="inWorkshop && circuit?.result" class="memory-replay" @click="finale"><Music2 />{{ ui.replayEnd }}</button>
    <ItemList v-else-if="showList" :class="{ dense: view.listItems.length > 4 }" ref="list" class="finds" :items="view.listItems" :selected="view.selectedItem"
      :hinted="view.hintedItem" @select="view.selectedItem = $event" />
    <ToolCase @click.capture="finishFlights" ref="case" :ui="ui" :entries="visibleEntries" :selected="view.selectedInv" @select="view.selectInventory($event)" />
    <button v-if="view.searching" type="button" class="leave-area" @click="leave">
      <DoorOpen aria-hidden="true" />
      <span>{{ view.room.exitBox ? ui.backRoom : ui.back }}</span>
    </button>
    <RewardFlight v-if="flying && pending.length" :key="pending[0].id" :entry="pending[0]" :caption="ui.reward"
      :source="listSlot(pending[0].id)" :target="$refs.case.slotRect()" @approach="$refs.case.receive()" @land="land" />
    <strong v-if="ending" role="status" class="prototype-end">{{ ui.end }}</strong>
    <CircuitPanel v-if="wiring" @close="closeCircuit" />
    <TuningConsole v-if="open && puzzle" :config="game.roomSession.tuning" :puzzle="puzzle"
      @change="tune('change', $event)" @assist="tune('assist')" @reset="tune('reset')" @close="closeConsole" />
  </div>
</template>

<script>
import CircuitPanel from './CircuitPanel.vue';
import PipHelp from './PipHelp.vue';
import RewardFlight from './RewardFlight.vue';
import TuningConsole from './TuningConsole.vue';
import { Music2, DoorOpen, Settings, Maximize, Minimize } from 'lucide-vue-next';
import ItemList from '../../src/game/ui/ItemList.vue';
import ToolCase from './ToolCase.vue';

export default {
  name: 'AdventureBar',
  components: { CircuitPanel, PipHelp, Music2, RewardFlight, TuningConsole, ToolCase, ItemList, DoorOpen, Settings, Maximize, Minimize },
  inject: { view: 'roomView', game: 'game', playtest: 'playtest' },
  emits: ['settings'],
  data() { return { open: false, wiring: false, ending: false, flying: false, pending: [] }; },
  mounted() {
    window.addEventListener('resize', this.finishFlights);
    this.game.unlockAudio();
    if (this.inWorkshop && this.circuit?.result && !this.view.store.state.entries.includes('sent')) this.finale();
    else if (!this.announceResult()) this.introduce();
  },
  watch: {
    'playtest.objective'(key) {
      if (key === 'socket') this.introduce(key);
    },
    'view.searching'(active) {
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
    visibleEntries() { return this.view.inventory.filter(entry => !this.pending.some(item => item.id === entry.id)); },
    puzzle() { return this.view.store.state.save.puzzle; },
    ui() { return this.playtest.ui; },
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
    playMemory() {
      this.view.say(this.game.roomSession.echo.memory, null, false, () => {
        if (this.playtest.objective === 'ascend') this.introduce('ascend');
      });
    },
    introduce(key = this.playtest.objective) {
      const state = this.view.store.state;
      const line = this.game.roomSession.entryLines[key];
      const text = this.ui.entryText[key];
      if ((!line && !text) || state.entries.includes(key)) return;
      this.view.showToast('', 0);
      state.entries = [...state.entries, key];
      if (line) this.view.say(line);
      else this.view.say(null, { speaker: 'pip', text });
    },
    openCircuit() {
      this.view.closeBubble();
      if (this.circuit?.result) this.finale();
      else this.wiring = true;
    },
    closeCircuit() {
      this.wiring = false;
      if (this.circuit?.result) this.$nextTick(this.finale);
    },
    finale() {
      const state = this.view.store.state;
      if (!state.entries.includes('sent')) state.entries = [...state.entries, 'sent'];
      this.ending = true;
      clearTimeout(this.endTimer);
      this.endTimer = setTimeout(() => { this.ending = false; }, 4800);
      this.view.say(null, { speaker: 'pip', text: this.ui.entryText.sent }, false, () => {
        this.view.say(this.game.roomSession.circuit.answer, null, false, () => {
          this.view.say(null, { speaker: 'pip', text: this.ui.lastNote });
        });
      });
    },
    openConsole(spot) {
      this.view.showToast('', 0);
      if (this.puzzle) this.open = true;
      else if (this.view.inventory.some(item => item.id === spot.needs)) {
        this.view.say(null, { speaker: 'pip', text: this.ui.entryText.use });
      } else this.view.say(spot.lineWithout);
    },
    tune(action, values) {
      if (this.open) this.view.store.tune(action, values);
    },
    closeConsole() {
      this.open = false;
      this.$nextTick(this.announceResult);
    },
    announceResult() {
      if (!this.view.store.acknowledgeTuning()) return false;
      this.view.say(this.game.roomSession.tuning.lineDone);
      return true;
    },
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
.instrument-panel { flex: none; }
.prototype-end {
  position: fixed; top: 6%; left: 50%; transform: translateX(-50%); z-index: 25;
  border: 2px solid #e8ba74; border-radius: .65em; color: #ffdf9a;
  background: #10232ef5; padding: .8em 1.5em; font-size: 1.35em;
  box-shadow: 0 .4em 2em #04111baa; pointer-events: none; text-align: center;
}
.memory-replay {
  display: flex; align-items: center; gap: .6em; align-self: center; padding: 1em;
  color: #ffda92; background: #10232e; border: 1px solid #bc965c; border-radius: .65em; cursor: pointer;
}
.memory-replay:hover { background: #285056; }
.switches { display: grid; align-content: center; gap: .25em; }
.switches button {
  display: grid; place-items: center; width: 44px; height: 44px; color: #b6d9d4;
  border-radius: .55em; cursor: pointer; background: #06182299;
}
.switches button:hover { color: #fff; background: #376269; }
.guide { flex: 1; display: flex; align-items: center; gap: .65em; min-width: 0; }
.guide strong { color: #ffda92; font-size: .93em; }
.guide p { margin-top: .22em; font-size: .87em; line-height: 1.24; text-wrap: pretty; }
.guide .held { color: #91e6da; font-weight: 700; }
.pip { flex: none; padding: .3em; font-size: .8em; font-weight: bold; color: #97eddb; cursor: pointer; }
.pip:disabled { opacity: .65; }
img.mascot, .pip img { width: 3.8rem; flex: none; }
.pip img { margin: auto; }
.pip:hover img { filter: drop-shadow(0 0 .45rem #8af8df); }
.finds { flex: 1; min-height: 0; }
.finds :deep(button) {
  border-radius: .65em; color: #f9f2da; background: #10232e;
  border: 1px solid #587376; min-height: 3.2em; cursor: pointer;
}
.finds :deep(button[aria-pressed=true]), .finds :deep(button:hover) { border-color: #f6c46f; }
.finds :deep(button:disabled) { color: #b7cecc; border-color: transparent; background: #0c2129; cursor: default; }
.leave-area {
  flex: none; display: flex; flex-direction: column; justify-content: center; align-items: center;
  height: 100%; gap: .32em; width: 6.35em; border-radius: .65em; border: 1px solid #e8ba74;
  background: linear-gradient(150deg,#63472d,#34291f); color: #ffdf9a; cursor: pointer;
}
.leave-area:hover { background: #714825; color: white; }
.leave-area svg { width: 3.1em; height: 3.1em; stroke-width: 1.55; }
.leave-area span { font-size: .85em; font-weight: 750; }
@media (max-width: 1050px) {
  .guide p { font-size: .82em; }
  img.mascot, .pip img { width: 2.85rem; }
  .finds { flex: .9; }
}
.finds.dense {
  flex: 3; grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
  grid-template-rows: repeat(2, minmax(0, 1fr));
}
.dense :deep(button) { height: 100%; padding-inline: .25em; }
@media (max-width: 1150px) {
  .guide:has(+ .dense) { flex-direction: column; justify-content: center; gap: .15em; text-align: center; }
  .guide:has(+ .dense) .pip { display: flex; align-items: center; gap: .4em; }
  .guide:has(+ .dense) img { width: 2rem; }
  .dense :deep(button:disabled img) { display: none; }
}
</style>
