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
      <img v-else :src="game.helper.image" class="mascot" alt="" />
      <div role="status">
        <strong>{{ view.roomName }} <span v-if="view.searching"> · {{ view.found.length }}/{{ view.listItems.length }}</span></strong>
        <p v-if="!view.bubble || view.litSpots.length">{{ view.hintTargetText || playtest.cue }}</p>
        <p v-if="view.selectedInv" class="held">{{ ui.held }} · {{ game.itemName(view.selectedInv) }}</p>
      </div>
    </div>
    <ItemList v-if="view.searching" ref="list" class="finds" :items="view.listItems" :selected="view.selectedItem"
      :hinted="view.hintedItem" @select="view.selectedItem = $event" />
    <ToolCase ref="case" :ui="ui" :entries="view.inventory" :selected="view.selectedInv" @select="view.selectInventory($event)" />
    <button v-if="view.searching" type="button" class="leave-area" @click="leave">
      <DoorOpen aria-hidden="true" />
      <span>{{ view.room.exitBox ? ui.backRoom : ui.back }}</span>
    </button>
    <dialog ref="socket" class="socket" :aria-label="ui.look">
      <AudioLines aria-hidden="true" />
      <h2 class="font-display">{{ ui.slot }}</h2>
      <p v-if="spot">{{ game.line(spot.lineWithout).text }}</p>
      <div class="mt-5 flex flex-wrap justify-center gap-3">
        <button v-if="spot && view.inventory.some(item => item.id === spot.needs)" class="btn btn-primary min-h-11"
          @click="insert">{{ ui.insert }}</button>
        <button class="btn btn-ghost min-h-11" @click="$refs.socket.close()">{{ ui.close }}</button>
      </div>
    </dialog>
    <TuningConsole v-if="open && puzzle" :config="game.roomSession.tuning" :puzzle="puzzle"
      @change="tune('change', $event)" @assist="tune('assist')" @reset="tune('reset')" @close="open = false" />
  </div>
</template>

<script>
import TuningConsole from './TuningConsole.vue';
import { AudioLines, DoorOpen, Settings, Maximize, Minimize } from 'lucide-vue-next';
import ItemList from '../../src/game/ui/ItemList.vue';
import ToolCase from './ToolCase.vue';

export default {
  name: 'AdventureBar',
  components: { AudioLines, TuningConsole, ToolCase, ItemList, DoorOpen, Settings, Maximize, Minimize },
  inject: { view: 'roomView', game: 'game', playtest: 'playtest' },
  emits: ['settings'],
  data() { return { open: false, spot: null }; },
  computed: {
    puzzle() { return this.view.store.state.save.puzzle; },
    ui() { return this.playtest.ui; },
    canHint() { return this.view.searching && this.view.found.length < this.view.listItems.length; },
  },
  methods: {
    openConsole(spot) {
      this.view.showToast('', 0);
      if (this.puzzle) this.open = true;
      else {
        this.spot = spot;
        this.$refs.socket.showModal();
        this.view.say(spot.lineWithout);
      }
    },
    insert() {
      this.$refs.socket.close();
      this.view.selectedInv = this.spot.needs;
      this.view.interact(this.spot);
    },
    tune(action, values) {
      if (!this.open || !this.view.store.tune(action, values)) return;
      if (this.puzzle.result) this.view.say(this.game.roomSession.tuning.lineDone);
    },
    receiveItem(id, kept) {
      if (!kept) return this.$refs.list?.slotRect(id);
      const target = this.$refs.case.slotRect();
      this.$refs.case.receive();
      return target;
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
.socket {
  margin: auto; width: min(90vw, 29rem); text-align: center; padding: 2rem;
  background: linear-gradient(155deg,#1b3943,#0d212b); border: 1px solid #bc965c;
  border-radius: 1rem; color: #fff6df; font-size: 1.1rem;
}
.socket::backdrop { background: #041019b8; }
.socket svg { margin: auto; width: 4rem; height: 4rem; color: #85ecde; }
.socket h2 { font-size: 1.5rem; color: #ffda92; margin-block: .65rem; }
.instrument-panel { flex: none; max-height: max(124px, 8em); }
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
.mascot, .pip img { width: 3.8rem; flex: none; }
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
  .mascot, .pip img { width: 2.85rem; }
  .finds { flex: .9; }
}
</style>
