<template>
  <main v-if="!playing" class="launch grid min-h-dvh place-items-center px-6 py-10">
    <div class="grid w-full max-w-xl gap-6 rounded-theme border border-line bg-surface p-8 shadow-xl">
      <header class="grid gap-2">
        <h1 class="font-display text-4xl font-semibold">{{ ui.title }}</h1>
        <p>{{ ui.goal }}</p>
        <p class="text-sm text-muted">{{ storageFailed ? ui.storage : ui.temporary }}</p>
        <p v-if="invalid" role="alert">{{ ui.invalid }} {{ invalid }}</p>
      </header>
      <div class="flex items-center gap-3">
        <label for="playtest-language">{{ ui.language }}</label>
        <select id="playtest-language" v-model="lang" class="min-h-11 rounded-lg border border-line bg-surface px-3">
          <option value="en" lang="en">English</option>
          <option value="de" lang="de">Deutsch</option>
        </select>
      </div>
      <div class="flex flex-wrap items-center gap-4">
        <button v-if="saved" class="btn btn-primary min-h-11" @click="resume">{{ ui.resume }}</button>
        <button type="button" class="btn btn-primary min-h-11" @click="confirmStart()">{{ ui.start }}</button>
        <p class="text-sm text-muted">{{ ui.revision }} <code>{{ revision }}</code></p>
      </div>
      <details>
        <summary class="cursor-pointer text-muted">{{ ui.checkpoints }}</summary>
        <div class="mt-2 grid grid-cols-2 gap-2">
          <button v-for="step in ['empty', 'carrying', 'inserted', 'partial', 'echo', 'memory', 'short', 'workshop', 'upper']" :key="step" class="btn btn-ghost min-h-11"
            :data-checkpoint="step" @click="confirmStart(step)">{{ ui[step === 'empty' ? 'emptyConsole' : step] }}</button>
        </div>
      </details>
    </div>
  </main>

  <main v-else @click.capture="releaseOnMiss" class="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] overflow-hidden bg-bg">
    <Game :key="runId" class="min-h-0 min-w-0" :mission-id="session.mission.id" :lang="lang" :room-session="session">
      <template #hall>
        <div class="absolute inset-0 grid grid-rows-[minmax(0,1fr)_auto]">
          <section class="hall" :aria-label="ui.hall">
            <div class="passage" :class="{ upper }">
              <button v-for="id in roomIds" :key="id" class="door" :aria-label="text.rooms[id]" :class="{ resonating: echoPending && id === session.echo.room }" type="button" @click="session.store.visit(id)">
                <span>{{ text.rooms[id] }}</span>
              </button>
              <button v-if="upper && hasPrism" type="button" class="hatch" @click="session.store.visit(session.circuit.room)">
                <Wrench aria-hidden="true" />{{ text.rooms[session.circuit.room] }}
              </button>
              <button v-if="memoryFound" class="lift" type="button" @click="takeLift()">
                <component :is="upper ? 'ChevronsDown' : 'ChevronsUp'" aria-hidden="true" />
                {{ upper ? ui.down : ui.up }}
              </button>
            </div>
          </section>
          <PanelFrame class="briefing" :title="upper ? ui.upperHall : ui.hall">
            <template #inventory>
              <ToolCase :ui="ui" :entries="inventory" :selected="session.store.state.selected" @select="session.store.select($event)" />
            </template>
          </PanelFrame>
        </div>
      </template>
      <template #settings="{ close }">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-ghost min-h-11" @click="close(); confirmStart()">{{ ui.start }}</button>
          <button type="button" class="btn btn-ghost min-h-11" @click="close(); exit()">{{ ui.exit }}</button>
        </div>
      </template>
    </Game>
  </main>

  <p v-if="playing && storageFailed" role="alert" class="pointer-events-none fixed inset-x-0 top-0 z-30 bg-black/80 text-center text-sm text-white">{{ ui.storage }}</p>
  <dialog ref="confirm" class="m-auto w-[min(90%,30rem)] rounded-theme border border-line bg-surface p-6 text-ink shadow-xl backdrop:bg-black/60"
    aria-labelledby="confirm-title">
    <form method="dialog" class="grid gap-4">
      <p id="confirm-title">{{ playing ? ui.restart : saved || invalid ? ui.replace : step === 'start' ? ui.confirm : ui[step === 'empty' ? 'emptyConsole' : step] }}</p>
      <div class="flex flex-wrap justify-end gap-2">
        <button type="submit" class="btn btn-ghost min-h-11" autofocus>{{ ui.cancel }}</button>
        <button type="button" class="btn btn-primary min-h-11" @click="start">{{ ui.start }}</button>
      </div>
    </form>
  </dialog>
</template>

<script>
import PanelFrame from './PanelFrame.vue';
import { ChevronsUp, ChevronsDown, Wrench } from 'lucide-vue-next';
import { markRaw } from 'vue';
import lens from './resonance-lens.svg';
import installedFork from './installed-fork.svg';
import AdventureBar from './AdventureBar.vue';
import ToolCase from './ToolCase.vue';
import Game from '../../src/game/Game.vue';
import { detectLanguage } from '../../src/engine/language.js';
import { interactionsAvailable } from '../../src/engine/roomVisit.js';
import { checkpoint, restore, snapshot } from './runs.js';
import { recordDialogue, recordSession } from './recordPlaythrough.js';
import { fixture, revision } from 'virtual:glimmer-playtest';

// Capture is opt-in on the existing local preview origin and keeps all state in memory.
const recording = new URLSearchParams(location.search).get('record-playthrough') === '1';
const emit = detail => document.dispatchEvent(new CustomEvent('glimmer:playthrough', { detail }));

const storageKey = `glimmer:preview:${fixture.mission.id}:${fixture.tuning.id}:${revision}`;

export default {
  name: 'Playtest',
  components: { PanelFrame, Game, ToolCase, ChevronsUp, ChevronsDown, Wrench },
  provide() { return { playtest: this }; },
  data() {
    return {
      lang: detectLanguage(navigator.languages),
      session: { ...fixture, icons: { [fixture.recipe.output]: lens }, attachments: { [fixture.goal.interaction]: installedFork, [fixture.circuit.interaction]: lens }, toolbar: markRaw(AdventureBar), store: checkpoint(fixture, 'start') },
      runId: 0, playing: false, saved: null, invalid: '', storageFailed: false, step: 'start',
      revision,
    };
  },
  created() {
    if (recording) {
      this.session.onCue = this.recordCue;
      this.session.onDialogue = (line, values, delivery) => {
        recordDialogue(fixture.dialogue.lines, emit, this.location, line, values, delivery);
      };
      return;
    }
    let raw;
    try { raw = window.localStorage.getItem(storageKey); }
    catch { this.storageFailed = true; }
    if (!raw) return;
    try {
      this.saved = restore(fixture, revision, raw);
      this.lang = this.saved.lang;
    } catch { this.invalid = revision; }
  },
  computed: {
    upper() { return this.session.store.state.upper; },
    hasPrism() { return this.session.store.found(fixture.transfer.room).includes(fixture.transfer.target); },
    roomIds() { return this.upper ? [fixture.transfer.source, fixture.transfer.room] : [fixture.echo.room, fixture.goal.room]; },
    ui() { return fixture.ui[this.lang]; },
    text() { return fixture.texts[this.lang]; },
    portrait() { return this.asset(fixture.mission.helper.image); },
    inventory() {
      return this.session.store.state.save.inventory.map(({ room, id }) => ({
        id, name: this.text.items[id],
        icon: this.session.icons[id] ?? this.asset('rooms/' + room + '/items/' + id + '/icon.webp'),
      }));
    },
    location() { return this.session.store.state.save.location; },
    memoryFound() { return this.session.store.found(fixture.echo.room).includes(fixture.echo.item); },
    echoPending() { return Boolean(this.session.store.state.save.puzzle?.result) && !this.memoryFound; },
    cue() { return this.ui[this.objective]; },
    objective() {
      const { room, interaction, needs } = fixture.goal;
      const { store } = this.session;
      const carrying = store.state.save.inventory.some((entry) => entry.id === needs);
      const ready = interactionsAvailable(fixture.rooms[room], store.found(room));
      if (this.memoryFound) {
        const { source, room: deck, needs: bloom, interaction: corner } = fixture.transfer;
        if (store.state.save.circuit?.result) return 'finished';
        if (!this.upper) return 'ascend';
        if (this.hasPrism) {
          const bench = fixture.circuit.room;
          if (this.location !== bench) return 'transferDone';
          if (store.used(bench).includes(fixture.circuit.interaction)) return 'connect';
          if (!interactionsAvailable(fixture.rooms[bench], store.found(bench))) return 'clearBench';
          return store.state.save.inventory.some(entry => entry.id === fixture.recipe.output) ? 'socket' : 'assemble';
        }
        if (store.used(deck).includes(corner)) return 'prism';
        if (store.state.save.inventory.some(entry => entry.id === bloom)) {
          return this.location === deck ? 'light' : 'bringLight';
        }
        if (this.location === source) return 'garden';
        return this.location === deck ? 'dark' : 'seekLight';
      }
      if (this.echoPending) return this.location === fixture.echo.room ? 'echoCue' : 'returnCue';
      if (store.used(room).includes(interaction)) return 'tune';
      if (!this.location) return carrying ? 'carry' : ready ? 'need' : 'intro';
      if (this.location !== room) return carrying ? 'returnWith' : 'cabinet';
      if (!ready) return store.state.save.searching ? 'search' : 'explore';
      if (carrying) return 'use';
      const seen = store.state.inspected;
      return seen?.roomId === room && seen.spotId === interaction ? 'need' : 'uncovered';
    },
  },
  watch: {
    'session.store.state.upper'() { this.persist(); },
    'session.store.state.entries': { flush: 'sync', handler() { this.persist(); } },
    'session.store.state.save': { flush: 'sync', handler() { this.persist(); } },
    'session.store.state.settings': { flush: 'sync', handler() { this.persist(); } },
    lang: {
      immediate: true,
      handler(lang) {
        document.documentElement.lang = lang;
        document.title = fixture.ui[lang].title;
      },
    },
  },
  methods: {
    recordCue(cue) {
      if (recording) emit({ type: 'cue', ...cue });
    },
    takeLift() {
      this.session.store.state.upper = !this.upper;
      this.recordCue({ action: 'lift', room: null, to: this.upper ? 'upper' : 'lower' });
    },
    asset(path) { return '/missions/' + fixture.mission.id + '/' + path; },
    releaseOnMiss(event) {
      const { store } = this.session;
      if (!store.state.selected || event.target.closest('.tool-case, .scene-inspect')) return;
      store.select(null);
      // A missed combination must not collect the item underneath the pointer.
      if (event.target.closest('.glimmer-scene') && !event.target.closest('button')) event.stopPropagation();
    },
    confirmStart(step = 'start') {
      this.step = step;
      this.$refs.confirm.showModal();
    },
    persist() {
      if (recording || !this.playing) return;
      try {
        window.localStorage.setItem(storageKey, snapshot(this.session.store, revision, this.lang));
        this.storageFailed = false;
      } catch { this.storageFailed = true; }
    },
    resume() {
      this.session.store = this.saved.store;
      this.session.rooms = this.saved.store.rooms;
      this.playing = true;
      this.persist();
    },
    start() {
      this.$refs.confirm.close();
      try {
        const store = checkpoint(fixture, this.step);
        if (recording) recordSession(store, this.recordCue);
        this.recordCue({ action: 'start', room: null, checkpoint: this.step });
        store.state.settings = this.session.store.state.settings;
        this.runId++;
        this.session.store = store;
        this.session.rooms = store.rooms;
        this.invalid = '';
        this.playing = true;
        this.persist();
      } catch (error) {
        this.invalid = [revision, this.step, error.message].join(' · ');
      }
    },
    exit() {
      this.playing = false;
      this.saved = { store: this.session.store, lang: this.lang };
    },
  },
};
</script>

<style scoped>
.launch { background: linear-gradient(#071a24a8, #071a24d9), url('./corridor.svg') center / cover; }
.hall {
  container-type: size; display: grid; place-items: center;
  background: radial-gradient(ellipse, #305359, #061218);
}
.passage {
  position: relative; width: min(100cqw, 177.777cqh); aspect-ratio: 16/9;
  background: url('./corridor.svg') center / contain no-repeat; container-type: inline-size;
}
.hatch {
  position: absolute; left: 50%; top: 21%; transform: translateX(-50%); width: 21%;
  display: grid; justify-items: center; gap: .3em; padding: 1em .45em;
  background: linear-gradient(160deg,#36575c,#102632); color: #ffe4a1;
  border: .22em double #e6bc76; border-radius: 2em 2em .6em .6em;
  box-shadow: inset 0 0 1em #091521, 0 0 1.4em #ffcf7855;
  font-size: 1.35cqw; font-weight: bold; cursor: pointer;
}
.hatch svg { width: 2em; height: 2em; }
.hatch:hover, .hatch:focus-visible { box-shadow: 0 0 1.5em #ffcf78; }
.upper { background-blend-mode: soft-light; background-color: #427976; }
.lift {
  position: absolute; top: 46%; left: 50%; transform: translateX(-50%);
  display: grid; justify-items: center; padding: .6em 1.1em; gap: .25em;
  color: #ffe2a6; font-size: 1.45cqw; font-weight: bold; cursor: pointer;
  border: .14em solid #d5a866; border-radius: .8em; background: linear-gradient(#214047,#081d29);
  box-shadow: 0 .35em .6em #08151799, inset 0 0 0 .2em #081517;
}
.lift svg { width: 2em; height: 2em; color: #96f6dd; }
.lift:hover, .lift:focus-visible { box-shadow: 0 0 1.2em #96f6dd; }
.door {
  position: absolute; top: 23.333%; left: 12%; width: 22.875%; height: 57.222%;
  border-radius: 22% 22% 4% 4%; cursor: pointer; transition: box-shadow .18s;
}
.door.resonating {
  box-shadow: inset 0 0 2.5cqw #f7bd5977, 0 0 1.4cqw #f7bd5966;
  outline: 2px solid #ffd88b;
}
.door.resonating::after {
  content: '♫'; position: absolute; top: 26%; left: 44%; color: #ffe4a3;
  font-size: 3cqw; text-shadow: 0 0 .45em #ffae48, 0 2px 3px #20150a;
}
.door + .door { left: 65.125%; }
.door:hover, .door:focus-visible { box-shadow: inset 0 0 3cqw #91ffeb99, 0 0 1.4cqw #a9fbf988; outline: 2px solid #ffdc97; }
.door span {
  position: absolute; top: 8.75%; left: 14%; width: 72%; height: 11.7%;
  display: grid; place-items: center; text-align: center; color: #fff2c0;
  font-size: 1.45cqw; font-weight: 700; line-height: 1.05; text-shadow: 0 1px 3px #000;
}
</style>
