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
      <nav class="grid gap-2" :aria-labelledby="'examples-title'">
        <p id="examples-title" class="text-sm text-muted">{{ talkUi.examples }}</p>
        <div class="flex flex-wrap gap-2">
          <a v-for="(example, id) in dialogues" :key="id" class="btn btn-ghost min-h-11" :data-example="id"
            :href="`?encounter=${id}&lang=${lang}`">{{ example.title[lang] }}</a>
        </div>
      </nav>
      <details>
        <summary class="cursor-pointer text-muted">{{ ui.checkpoints }}</summary>
        <div class="mt-2 grid grid-cols-2 gap-2">
          <button v-for="step in ['empty', 'carrying', 'inserted', 'partial', 'echo', 'memory', 'short', 'workshop', 'upper']" :key="step" class="btn btn-ghost min-h-11"
            :data-checkpoint="step" @click="confirmStart(step)">{{ ui[step === 'empty' ? 'emptyConsole' : step] }}</button>
        </div>
      </details>
    </div>
  </main>

  <main v-else @click.capture="releaseOnMiss" class="grid h-dvh grid-cols-[minmax(0,1fr)] overflow-hidden bg-bg"
    :class="encounter ? 'grid-rows-[auto_minmax(0,1fr)]' : 'grid-rows-[minmax(0,1fr)_auto]'">
    <header v-if="encounter" class="encounter-bar">
      <a href="./" class="encounter-action"><ArrowLeft aria-hidden="true" />{{ talkUi.back }}</a>
      <div class="encounter-title">
        <h1>{{ example.title[lang] }}</h1>
        <p>{{ example.handoverId ? talkUi.handoverExample : talkUi.unvoiced }}</p>
      </div>
      <button type="button" class="encounter-action" :disabled="example.handoverId && (!canReplayHandover || Boolean(caseFlight))" @click="restart">
        <RotateCcw aria-hidden="true" />{{ talkUi.replay }}
      </button>
    </header>
    <Game :key="runId" class="min-h-0 min-w-0" :mission-id="session.mission.id" :lang="lang" :room-session="session">
      <template #hall>
        <div class="absolute inset-0 grid grid-rows-[minmax(0,1fr)_auto]">
          <ArrivalScene v-if="inVestibule" :phase="arrival.phase" :found="arrival.found" :hinted="hintedTool"
            @find="findTool" @enter="enterCorridor">
            <SceneDialogue v-if="hallLine" :key="hallLine" :line-id="hallLine" record @close="finishHallLine" />
          </ArrivalScene>
          <CorridorScene v-else :label="upper ? ui.upperHall : ui.hall" :upper="upper" :lift-open="memoryFound" :camera="hallStage.transform">
            <template v-for="id in roomIds" :key="id">
              <div v-if="speakingDoor(id)" class="door speaking-door" :class="{ 'is-open': doorOpen }" :style="paintedDoor(id).style">
                <span class="open-passage" aria-hidden="true"></span>
                <DoorShape :place="paintedDoor(id)" />
                <span class="door-sign" :style="paintedDoor(id).sign">{{ text.rooms[id] }}</span>
                <template v-if="!hallConversation">
                  <button v-if="doorOpen" type="button" class="door-target" :aria-label="text.rooms[id]" @click="session.store.visit(id)"></button>
                  <button type="button" class="talk" :aria-label="talkUi.talkTo(speakerName(example.speaker))" @click="converse()">
                    <MessageCircle aria-hidden="true" />{{ talkUi.talk }}
                  </button>
                </template>
              </div>
              <button v-else class="door" :aria-label="text.rooms[id]" :class="{ resonating: echoPending && id === session.echo.room }" type="button"
                :style="paintedDoor(id)?.style" :inert="conversing || null" @click="session.store.visit(id)">
                <DoorShape v-if="paintedDoor(id)" :place="paintedDoor(id)" :resonating="echoPending && id === session.echo.room" />
                <span class="door-sign" :style="paintedDoor(id)?.sign">{{ text.rooms[id] }}</span>
              </button>
            </template>
            <SceneFigures />
            <button v-if="upper && hasPrism" type="button" class="hatch" :inert="conversing || null" @click="session.store.visit(session.circuit.room)">
              <Wrench aria-hidden="true" />{{ text.rooms[session.circuit.room] }}
            </button>
            <button v-if="memoryFound" class="lift" :class="{ painted: !upper }" type="button" :inert="conversing || null" @click="takeLift()">
              <component :is="upper ? 'ChevronsDown' : 'ChevronsUp'" aria-hidden="true" />
              <span>{{ upper ? ui.down : ui.up }}</span>
            </button>
            <div v-else-if="story" class="lift-locked"><LockKeyhole aria-hidden="true" />{{ arrivalUi.lockedLift }}</div>
            <div v-if="story && !upper && !conversing" class="ship-station">
              <button type="button" class="ship-talk" @click="askShip"><span><MessageCircle aria-hidden="true" />{{ arrivalUi.talkShip }}</span></button>
              <ul :aria-label="ui.objective" class="ship-objectives">
                <li><span :class="{ complete: soundDone }" aria-hidden="true"></span>{{ arrivalUi.sound }}</li>
                <li><span :class="{ complete: senderDone }" aria-hidden="true"></span>{{ arrivalUi.transmitter }}</li>
              </ul>
            </div>
            <button v-if="story && !upper && !conversing" type="button" class="vestibule-return" @click="returnToVestibule">
              <ArrowLeft aria-hidden="true" />{{ arrivalUi.back }}
            </button>
            <template #dialogue>
              <SceneDialogue v-if="hallConversation" :key="conversation.key" :dialogue="conversation.dialogue" :tail="hallStage.tail"
                :saved="conversations[conversation.id]" :record="conversation.id === 'arrival-questions'"
                @progress="progress(conversation.id, $event)" @close="endConversation" @reply="recordReply" />
              <SceneDialogue v-else-if="hallLine" :key="hallLine" :line-id="hallLine" :tail="hallStage.tail" record @close="finishHallLine" />
            </template>
          </CorridorScene>
          <PanelFrame class="briefing" :title="hallTitle"
            :listing="showTools" :progress="showTools ? ' · ' + arrival.found.length + '/' + session.arrival.tools.length : ''"
            @companion="talkToPip">
            <template v-if="inVestibule" #help>
              <button v-if="showTools" type="button" class="arrival-hint" :aria-label="arrivalUi.searchHint"
                @click="hintTool">{{ ui.help }}</button>
            </template>
            <ul v-if="showTools" class="list-tools" :aria-label="arrivalUi.search">
              <li v-for="tool in session.arrival.tools" :key="tool.id" :class="{ sorted: arrival.found.includes(tool.id) }">
                {{ text.items[tool.id] }}
              </li>
            </ul>
            <template #inventory>
              <ToolCase :ui="ui" :entries="inventory" :selected="session.store.state.selected" @select="session.store.select($event)" />
            </template>
          </PanelFrame>
        </div>
      </template>
      <template #settings="{ close }">
        <div v-if="encounter" class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-ghost min-h-11" :disabled="Boolean(caseFlight)" @click="close(); restart()">{{ talkUi.replay }}</button>
          <a class="btn btn-ghost min-h-11" href="./">{{ talkUi.back }}</a>
        </div>
        <div v-else class="flex flex-wrap gap-2">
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
import CorridorScene from './CorridorScene.vue';
import DoorShape from './DoorShape.vue';
import { doors } from './corridor/places.js';
import ArrivalScene from './ArrivalScene.vue';
import { cell, corridor, scanner, vestibule } from './arrival.js';
import { dialogueUi } from './dialogues.js';
import PanelFrame from './PanelFrame.vue';
import RoomDialogue from './RoomDialogue.vue';
import SceneDialogue from './SceneDialogue.vue';
import SceneFigures from './figures/SceneFigures.vue';
import { guests, places, residents, shot, transformOf } from './figures/stage.js';
import { ArrowLeft, ChevronsUp, ChevronsDown, LockKeyhole, MessageCircle, RotateCcw, Wrench } from 'lucide-vue-next';
import { markRaw } from 'vue';
import lens from './resonance-lens.svg';
import installedFork from './installed-fork.svg';
import scannerCell from './scanner-cell.svg';
import AdventureBar from './AdventureBar.vue';
import ToolCase from './ToolCase.vue';
import Game from '../../src/game/Game.vue';
import { detectLanguage, resolveLanguage } from '../../src/engine/language.js';
import { interactionsAvailable } from '../../src/engine/roomVisit.js';
import { checkpoint, restore, snapshot } from './runs.js';
import { recordDialogue, recordSession } from './recordPlaythrough.js';
import { fixture, revision } from 'virtual:glimmer-playtest';

// Capture is opt-in on the existing local preview origin and keeps all state in memory.
const recording = new URLSearchParams(location.search).get('record-playthrough') === '1';
const emit = detail => document.dispatchEvent(new CustomEvent('glimmer:playthrough', { detail }));

const storageKey = `glimmer:preview:${fixture.mission.id}:${fixture.tuning.id}:${revision}`;
const dialogues = fixture.dialogue.examples;
const params = new URLSearchParams(location.search);
// A speaker example starts at a legal checkpoint. Its run and conversation progress live under its
// own preview key, apart from the playtest run and from every normal save.
const encounter = Object.hasOwn(dialogues, params.get('encounter') ?? '') ? params.get('encounter') : null;
const encounterKey = encounter && `${storageKey}:encounter:${encounter}`;

/** Only well-formed `{ node, used }` entries for known conversations survive a reload. */
function savedConversations(value) {
  return Object.fromEntries(Object.entries(value ?? {}).filter(([id, entry]) => (Object.hasOwn(dialogues, id) || id === 'arrival-questions')
    && typeof entry?.node === 'string' && Array.isArray(entry.used)));
}

export default {
  name: 'Playtest',
  components: { ArrowLeft, ArrivalScene, CorridorScene, DoorShape, LockKeyhole, MessageCircle, PanelFrame, Game, RotateCcw, SceneDialogue, SceneFigures, ToolCase, ChevronsUp, ChevronsDown, Wrench },
  provide() { return { playtest: this }; },
  data() {
    return {
      lang: encounter ? resolveLanguage(params.get('lang'), navigator.languages) : detectLanguage(navigator.languages),
      session: { ...fixture, icons: { [fixture.recipe.output]: lens, [cell]: scannerCell }, attachments: { [fixture.goal.interaction]: installedFork, [fixture.circuit.interaction]: lens }, toolbar: markRaw(AdventureBar), overlay: markRaw(RoomDialogue), store: checkpoint(fixture, 'start') },
      runId: 0, playing: false, saved: null, invalid: '', storageFailed: false, step: 'start',
      revision, dialogues, encounter, conversation: null, conversationKey: 0, conversations: {}, caseFlights: [],
      hintedTool: null, pipLine: null,
      // Who has the word in the conversation on screen: `{ speaker, talking }`. The figures and the camera follow it.
      voice: null,
    };
  },
  created() {
    if (encounter) {
      // The player opens the first conversation: the click also unlocks the recorded voices.
      if (!this.resumeEncounter()) this.startEncounter(false);
      return;
    }
    if (recording) {
      this.session.onCue = this.recordCue;
      this.session.onDialogue = (line, values, delivery) => {
        recordDialogue(fixture.dialogue.lines, emit, this.storyRoom, line, values, delivery);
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
    arrival() { return this.session.store.state.save.arrival; },
    arrivalUi() { return fixture.arrival.ui[this.lang]; },
    story() { return Boolean(this.arrival); },
    inVestibule() { return Boolean(this.arrival?.inside); },
    storyRoom() { return this.location ?? (this.story && !this.upper ? (this.inVestibule ? vestibule : corridor) : null); },
    hallTitle() {
      if (this.inVestibule) return this.arrivalUi.vestibule;
      if (this.upper) return this.ui.upperHall;
      return this.story ? this.text.rooms[corridor] : this.ui.hall;
    },
    registered() { return Boolean(this.arrival && !['intro', 'search', 'found', 'carry'].includes(this.arrival.phase)); },
    arrivalLine() { return fixture.arrival.sequences[this.arrival?.phase]?.[this.arrival.line] ?? null; },
    hallLine() { return this.arrivalLine ?? this.pipLine; },
    showTools() { return this.inVestibule && this.arrival.phase === 'search'; },
    soundDone() { return Boolean(this.session.store.state.save.puzzle?.result); },
    senderDone() { return Boolean(this.session.store.state.save.circuit?.result); },
    upper() { return this.session.store.state.upper; },
    hasPrism() { return this.session.store.found(fixture.transfer.room).includes(fixture.transfer.target); },
    roomIds() { return this.upper ? [fixture.transfer.source, fixture.transfer.room] : [fixture.echo.room, fixture.goal.room]; },
    ui() { return fixture.ui[this.lang]; },
    talkUi() { return dialogueUi[this.lang]; },
    example() { return dialogues[this.encounter]; },
    canReplayHandover() { return this.session.store.canOfferHandover(this.example?.handoverId); },
    waitingForHandover() {
      if (!this.canReplayHandover) return false;
      const { itemId } = fixture.dialogue.handovers[this.example.handoverId];
      const { inventory, consumed } = this.session.store.state.save;
      return ![...inventory, ...consumed].some(entry => entry.id === itemId);
    },
    caseFlight() { return this.caseFlights[0] ?? null; },
    /** The tool case, navigation and hints wait until dialogue and case flights are over. */
    conversing() { return Boolean(this.conversation || this.hallLine || this.caseFlight); },
    /** The door opens once the conversation has reached its open state, and stays open. */
    doorOpen() { return this.encounter === 'door' && this.conversations.door?.node === 'open'; },
    /** Speakers with a figure of their own in the scene on screen. */
    residents() { return residents[this.location ?? (this.inVestibule || this.upper ? null : 'hall')] ?? {}; },
    speakingFigure() { return this.residents[this.voice?.speaker] ?? null; },
    quietVoice() { return Boolean(fixture.mission.cast[this.voice?.speaker]?.look?.quiet); },
    /** The figure a conversation is about. The camera stays with it while others join in. */
    cameraFigure() {
      if (!this.voice) return null;
      const subject = this.conversation ? this.conversation.dialogue.speaker : this.arrivalLine ? 'ship' : this.voice.speaker;
      return this.residents[subject ?? 'ship'] ?? null;
    },
    hallStage() { return this.stage(); },
    hallConversation() { return this.conversation?.dialogue.scene === 'hall' && !this.location ? this.conversation : null; },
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
    cue() {
      if (this.inVestibule) return this.arrivalUi[this.registered ? 'enter' : this.arrival.phase === 'carry' ? 'carry' : 'search'];
      if (this.arrival?.phase === 'welcome') return this.arrivalUi.sound + ' · ' + this.arrivalUi.transmitter;
      if (this.story && !this.location && this.objective === 'intro') return this.arrivalUi.console;
      if (this.waitingForHandover) return this.talkUi.talkTo(this.speakerName(this.example.speaker));
      return this.ui[this.objective];
    },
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
    // Leaving the scene ends its conversation; nothing stays behind for the next room.
    location(location) {
      if (this.conversation && (location ?? 'hall') !== this.conversation.dialogue.scene) this.endConversation();
    },
    'session.store.state.entries': { flush: 'sync', handler() { this.persist(); } },
    'session.store.state.save': { flush: 'sync', handler() { this.persist(); } },
    'session.store.state.settings': { flush: 'sync', handler() { this.persist(); } },
    lang: {
      immediate: true,
      handler(lang) {
        document.documentElement.lang = lang;
        document.title = encounter ? dialogues[encounter].title[lang] + ' · Glimmer' : fixture.ui[lang].title;
      },
    },
  },
  methods: {
    recordCue(cue) {
      if (recording) emit({ type: 'cue', ...cue });
    },
    /** Outline and name plate of a door in the painted lower corridor; the drawn upper one has none. */
    paintedDoor(id) { return this.upper ? null : doors[this.roomIds.indexOf(id)]; },
    takeLift() {
      this.session.store.state.upper = !this.upper;
      this.recordCue({ action: 'lift', room: null, to: this.upper ? 'upper' : 'lower' });
    },
    /** The camera of a scene and where its speaker is, for the part of the picture that is visible. */
    stage(view = { left: 0, top: 0, width: 1, height: 1 }) {
      const { tail, ...camera } = shot(view, places[this.cameraFigure], places[this.speakingFigure]);
      return { tail, transform: transformOf(camera), zoom: camera.zoom };
    },
    /** The figure that joins beside the card because the speaker has none in the scene. */
    guestOf(speaker) { return this.residents[speaker] ? null : guests[speaker] ?? null; },
    asset(path) { return '/missions/' + fixture.mission.id + '/' + path; },
    releaseOnMiss(event) {
      const { store } = this.session;
      if (this.conversing || !store.state.selected || event.target.closest('.tool-case, .scene-inspect, .pip-companion')) return;
      store.select(null);
      // A missed combination must not collect the item underneath the pointer.
      if (event.target.closest('.glimmer-scene') && !event.target.closest('button')) event.stopPropagation();
    },
    findTool(item) {
      if (!this.session.store.arrival({ type: 'find', item })) return;
      this.hintedTool = null;
      this.recordCue({ action: 'find', room: vestibule, item });
    },
    hintTool() {
      const { found } = this.arrival;
      const tool = fixture.arrival.tools.find(tool => !found.includes(tool.id));
      this.hintedTool = tool?.id ?? null;
      this.recordCue({ action: 'hint', room: vestibule });
    },
    enterCorridor() {
      if (!this.session.store.arrival({ type: 'enter' })) return;
      this.recordCue({ action: 'enter', room: corridor });
    },
    returnToVestibule() {
      if (this.upper || !this.session.store.arrival({ type: 'return' })) return;
      this.recordCue({ action: 'enter', room: vestibule });
    },
    finishHallLine() {
      if (this.arrivalLine) {
        const { phase, line } = this.arrival;
        if (this.session.store.arrival({ type: 'advance', phase, line }) && phase === 'intro' && this.showTools) {
          this.recordCue({ action: 'search', room: vestibule });
        }
      } else this.pipLine = null;
    },
    pipReaction() {
      const { store } = this.session;
      const item = store.state.selected;
      const { unpowered, registered, show, companion } = fixture.arrival.reactions;
      if (!item) {
        if (this.inVestibule && this.arrival.phase === 'carry') return fixture.arrival.sequences.found[0];
        if (this.inVestibule && this.registered) return registered;
        return companion;
      }
      if (this.inVestibule && store.arrival({ type: 'install', item })) {
        this.recordCue({ action: 'use', room: vestibule, interaction: scanner, item });
        return null;
      }
      store.select(null);
      this.recordCue({ action: 'show', room: this.storyRoom, interaction: scanner, item });
      return this.registered ? show : unpowered;
    },
    talkToPip() { this.pipLine = this.pipReaction(); },
    askShip() {
      if (!this.story || this.upper || this.inVestibule || this.conversing) return;
      this.recordCue({ action: 'talk-ship', room: corridor });
      this.conversation = {
        id: 'arrival-questions', key: ++this.conversationKey,
        dialogue: { ...fixture.dialogue.questions, scene: 'hall' },
      };
    },
    recordReply(choice) {
      if (this.conversation?.id !== 'arrival-questions') return;
      this.recordCue({ action: 'choose-reply', room: corridor, choice: choice.id });
      this.session.onDialogue?.({ ...fixture.dialogue.lines[choice.labelId], id: choice.labelId }, {}, 'text');
    },
    confirmStart(step = 'start') {
      this.step = step;
      this.$refs.confirm.showModal();
    },
    speakingDoor(id) { return this.encounter === 'door' && id === fixture.goal.room; },
    speakerName(id) {
      return fixture.mission.cast[id].name[this.lang];
    },
    /** Address the example's character; the conversation continues where it was left. */
    converse(id = this.encounter) {
      if (this.conversation || this.caseFlight || !dialogues[id]) return;
      const dialogue = dialogues[id];
      if (dialogue.handoverId && !this.session.store.canOfferHandover(dialogue.handoverId)) return;
      this.conversation = { id, dialogue, key: ++this.conversationKey };
    },
    progress(id, saved) {
      this.conversations = { ...this.conversations, [id]: saved };
      this.persist();
    },
    completeHandover({ eventId, lineId, saved, source }) {
      if (this.conversation?.dialogue.handoverId !== eventId) return null;
      // The store's synchronous save watcher now sees completed dialogue and inventory together.
      this.conversations = { ...this.conversations, [this.conversation.id]: saved };
      if (this.session.store.completeHandover(eventId, lineId)) {
        const { itemId, sourceSpeakerId, room } = fixture.dialogue.handovers[eventId];
        this.caseFlights.push({ itemId, sourceSpeakerId, room, source, shown: false, landed: false });
        return true;
      }
      this.persist();
      return null;
    },
    endConversation() { this.conversation = null; },
    /** Continue an example from its own preview key. A missing or unreadable entry starts afresh. */
    resumeEncounter() {
      let raw;
      try { raw = window.localStorage.getItem(encounterKey); }
      catch { this.storageFailed = true; }
      if (!raw) return false;
      try {
        const data = JSON.parse(raw);
        const { store } = restore(fixture, revision, data.run, this.example.handoverId);
        this.session.store = store;
        this.session.rooms = store.rooms;
        this.conversations = savedConversations(data.conversations);
        this.playing = true;
        return true;
      } catch { return false; }
    },
    /** Build the example's run through legal game actions, in memory only. */
    startEncounter(talk) {
      const { checkpoint: step, scene, handoverId } = this.example;
      const store = checkpoint(fixture, step, undefined, handoverId);
      if (scene !== 'hall' && store.state.save.location !== scene && !store.visit(scene)) throw new Error(`${this.encounter}: ${scene}`);
      store.state.settings = this.session.store.state.settings;
      this.runId++;
      this.session.store = store;
      this.session.rooms = store.rooms;
      // The example starts with its conversation, so the room's arrival line is treated as heard.
      if (scene !== 'hall') store.state.entries = [this.objective];
      this.conversations = {};
      this.conversation = null;
      this.caseFlights = [];
      this.playing = true;
      this.persist();
      if (talk) this.converse();
    },
    restart() {
      if (!this.example.handoverId) return this.startEncounter(true);
      if (!this.canReplayHandover || this.caseFlight) return;
      this.endConversation();
      this.conversations = {};
      this.persist();
      this.converse();
    },
    persist() {
      if (recording || !this.playing) return;
      try {
        const run = snapshot(this.session.store, revision, this.lang, this.encounter ? undefined : this.conversations);
        if (this.encounter) window.localStorage.setItem(encounterKey, JSON.stringify({ run, conversations: this.conversations }));
        else window.localStorage.setItem(storageKey, run);
        this.storageFailed = false;
      } catch { this.storageFailed = true; }
    },
    resume() {
      this.session.store = this.saved.store;
      this.session.rooms = this.saved.store.rooms;
      this.pipLine = null;
      this.conversation = null;
      this.conversations = savedConversations(this.saved.conversations);
      this.playing = true;
      this.persist();
    },
    start() {
      this.$refs.confirm.close();
      try {
        const store = checkpoint(fixture, this.step === 'start' ? 'arrival' : this.step);
        if (recording) recordSession(store, this.recordCue);
        this.recordCue({ action: 'start', room: null, checkpoint: this.step });
        if (this.step === 'start') this.recordCue({ action: 'enter', room: vestibule });
        store.state.settings = this.session.store.state.settings;
        this.runId++;
        this.session.store = store;
        this.session.rooms = store.rooms;
        this.pipLine = null;
        this.hintedTool = null;
        this.conversation = null;
        this.caseFlights = [];
        this.conversations = {};
        this.invalid = '';
        this.playing = true;
        this.persist();
      } catch (error) {
        this.invalid = [revision, this.step, error.message].join(' · ');
      }
    },
    exit() {
      this.caseFlights = [];
      this.playing = false;
      this.saved = { store: this.session.store, lang: this.lang, conversations: this.conversations };
    },
  },
};
</script>

<style scoped>
.launch { background: linear-gradient(#071a24a8, #071a24d9), url('./corridor.svg') center / cover; }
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
.lift {
  position: absolute; top: 46%; left: 50%; transform: translateX(-50%);
  display: grid; justify-items: center; padding: .6em 1.1em; gap: .25em;
  color: #ffe2a6; font-size: 1.45cqw; font-weight: bold; cursor: pointer;
  border: .14em solid #d5a866; border-radius: .8em; background: linear-gradient(#214047,#081d29);
  box-shadow: 0 .35em .6em #08151799, inset 0 0 0 .2em #081517;
}
.lift svg { width: 2em; height: 2em; color: #96f6dd; }
.lift:hover, .lift:focus-visible { box-shadow: 0 0 1.2em #96f6dd; }
/* In the painted corridor the lift itself is the button; its label hangs below it. */
.lift.painted {
  top: 24%; left: 46.2%; width: 8.4%; height: 26.4%; padding: 0; align-items: end; justify-content: center;
  border: 2px solid transparent; background: none; box-shadow: none;
}
.lift.painted:hover, .lift.painted:focus-visible { border-color: #ffdc97; background: #ffe2a01f; box-shadow: none; outline: none; }
.lift.painted svg { position: absolute; top: 46%; left: 50%; transform: translate(-50%, -50%); filter: drop-shadow(0 0 .3em #06201f); }
.lift.painted span, .lift-locked {
  position: absolute; left: 50%; top: calc(100% + .45em); transform: translateX(-50%); width: max-content;
  padding: .3em .65em; color: #ffe2a6; background: #112833f2; border: 1px solid #ccac7a; border-radius: .55em;
  font-size: clamp(.74rem, 1.4cqw, 1rem); font-weight: 700; line-height: 1.15;
}
.lift-locked { left: 45%; top: 51%; max-width: 9.5em; display: flex; align-items: center; gap: .4em; text-wrap: balance; color: #e3cdaf; border-color: #8d7a63; }
.lift-locked svg { width: 1.15em; height: 1.15em; color: #f0a07f; }
.ship-station { font-size: clamp(.74rem, 1.4cqw, 1rem); }
/* The nook with the speaking horn is the button; its label lies on the bench. */
.ship-talk {
  position: absolute; left: 52.2%; top: 26%; width: 17%; height: 31%; display: flex; align-items: end; justify-content: center;
  color: #f9db9e; line-height: 1.1; border-radius: 1em; cursor: pointer;
}
.ship-talk span {
  display: flex; align-items: center; gap: .5em; max-width: 100%; min-height: 2.4em; padding: .3em .65em; text-align: left; text-wrap: balance;
  background: #112833f2; border: 1px solid #ccac7a; border-radius: .6em;
}
.ship-talk:hover span, .ship-talk:focus-visible span { background: #31555a; }
.ship-talk:focus-visible { outline: 2px solid #ffdc97; }
.ship-talk svg { width: 1.2em; flex: none; }
.vestibule-return {
  position: absolute; left: 3%; bottom: 3%; display: flex; align-items: center; gap: .45em;
  min-height: 44px; padding: .3em .65em; color: #cfe7df; background: #102630ed;
  border: 1px solid #54777b; border-radius: .55em; font-size: clamp(.74rem, 1.4cqw, 1rem);
}
.vestibule-return svg { width: 1.15em; }
.ship-objectives {
  position: absolute; left: 50%; bottom: 3%; transform: translateX(-50%); display: grid; gap: .25em; width: max-content; max-width: 100%; text-align: left;
  padding: .4em .65em; background: #102630ed; border: 1px solid #54777b; border-radius: .55em;
  color: #f5ead0; line-height: 1.2;
}
.ship-objectives li { display: flex; align-items: center; gap: .45em; }
.ship-objectives li > span { width: .43em; height: .43em; flex: none; border: 1px solid #dfb375; border-radius: 50%; }
.ship-objectives .complete { background: #a2edc8; border-color: #a2edc8; }
.list-tools {
  flex: 1; align-self: center; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .3em; font-size: .9em; line-height: 1.18;
}
.list-tools li { padding: .45em; color: #fff1d2; background: #112833; border: 1px solid #5b7876; border-radius: .5em; overflow-wrap: anywhere; }
.list-tools .sorted { color: #a9c5be; text-decoration: line-through; border-color: transparent; }

.encounter-bar {
  display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: .4rem;
  padding: .15rem clamp(.35rem, 2vw, 1.25rem); border-bottom: 1px solid #816647; background: #142a33; color: #fff3da;
}
.encounter-title { text-align: center; line-height: 1.15; }
.encounter-title h1 { font-family: var(--theme-font-display); font-size: clamp(1rem, 2vw, 1.3rem); color: #ffdf9f; }
.encounter-title p { font-size: .75rem; color: #9fc4c0; }
.encounter-action {
  display: inline-flex; align-items: center; gap: .4em; min-height: 44px; padding-inline: .5em; border-radius: .4em;
  justify-self: start; text-align: left; font-size: .9rem; line-height: 1.2; color: #c1e0df; cursor: pointer;
}
.encounter-action:last-child { justify-self: end; }
.encounter-action:hover { background: #254852; color: #fff4d8; }
.encounter-action:disabled { opacity: .5; cursor: default; }
.encounter-action svg { width: 1.15em; height: 1.15em; flex: none; }
.encounter-action:focus-visible { outline: 2px solid #ffe2a0; outline-offset: -2px; }
.speaking-door { cursor: default; }
.speaking-door:has(.door-target:hover) :deep(.shape), .speaking-door:has(.door-target:focus-visible) :deep(.shape) { fill: #ffe2a024; stroke: #ffdc97; filter: drop-shadow(0 0 .5cqw #ffbe62); }
.door-target { position: absolute; inset: 0; min-width: 44px; min-height: 44px; outline: none; cursor: pointer; pointer-events: auto; }
.talk {
  position: absolute; top: 45%; left: 50%; transform: translate(-50%, -50%);
  display: flex; align-items: center; gap: .35em; min-height: 44px; padding: .25em .65em;
  border: 1px solid #cba674; border-radius: 2em; color: #fff0c6; background: #132d36;
  box-shadow: 0 0 1.4rem #86e7d75e; font-size: clamp(.85rem, 1.55cqw, 1.1rem); font-weight: 700; white-space: nowrap;
}
.talk { cursor: pointer; pointer-events: auto; z-index: 1; }
.is-open .talk { top: 13%; }
.talk:hover, .talk:focus-visible { background: #2e5459; outline: 2px solid #ffdc97; outline-offset: 2px; }
.talk svg { width: 1.15em; height: 1.15em; }
.open-passage { position: absolute; inset: 0; opacity: 0; background: url('./corridor/core-door-open.webp') center / 100% 100%; }
.is-open .open-passage { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .open-passage { transition: opacity 550ms ease-out; }
}
</style>
