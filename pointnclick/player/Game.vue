<template>
  <div class="game" :class="{ aiming: (hover && !busy && !replies.length) || dragging }" @click="letGo" @pointerdown.capture="keyboard = false">
    <Stage
      ref="stage" :key="visit" :scene="scene" :pictures="pictures[state.place]" :state="shown" :gestures="gestures" :entry="entry" :overlay="guides" :talking="talking"
      :words="texts.signs" :language="language" :figures="figures" :speaker="line ? line.who ?? '' : null" @settle="settle" @click="click" @contextmenu.prevent="look" @pointerdown="press" @pointermove="move" @pointerup="release"
      @pointercancel="release" @pointerleave="hover = null"
    >
      <span v-for="spot in marks" :key="keyOf(spot)" class="pinned mark" :class="{ strong: spot === menu || spot === hover }" :style="pin(centreOf(spot))">
        <i /><b v-if="revealed">{{ nameOf(spot) }}</b>
      </span>
      <div v-if="menu" class="pinned menu" :style="pin(menuAt)">
        <button type="button" class="main" @click.stop="choose('main', $event)">{{ phraseOf(menu) }}</button>
        <button v-if="menu.target" type="button" @click.stop="choose('look', $event)">{{ text.look }}</button>
      </div>
      <p v-if="line" class="pinned speech" :class="{ other: line.who, unseen: unseen }" :style="pin(speechAt)" aria-live="polite"><b v-if="unseen">{{ unseen }}</b>{{ line[language] }}</p>
    </Stage>

    <p v-show="hover && pointer === 'mouse' && !busy && !replies.length" ref="label" class="label">{{ hover && phraseOf(hover) }}</p>
    <img v-if="dragging" ref="ghost" class="ghost" :src="icons[dragging]" alt="">

    <div v-if="state.items.length" v-show="!replies.length" class="inventory">
      <button
        v-for="item in state.items" :key="item" type="button" :data-item="item" :aria-pressed="held === item" :aria-label="nameOf({ item })"
        @pointerdown="grab($event, item)" @pointermove="drag" @pointerup="drop" @pointercancel="dragging = null"
        @click="pick(item)" @contextmenu.prevent="lookAt(item)"
      ><img :src="icons[item]" alt="" draggable="false"></button>
      <div v-if="held" class="held">
        <span>{{ text.useWith(nameOf({ item: held })) }}</span>
        <button type="button" @click="lookAt(held)">{{ text.look }}</button>
      </div>
    </div>

    <div v-show="!replies.length && !(busy && scene.view)" class="tools">
      <button type="button" :aria-pressed="revealed" @click="revealed = !revealed">{{ text.reveal }}</button>
      <button type="button" :aria-pressed="guides" @click="guides = !guides">{{ text.guides }}</button>
      <button v-if="texts.tasks" type="button" @click="openNotes">{{ text[story.map ? 'map' : 'notes'] }}</button>
      <slot name="tools" :state="state" :jump="jump" :language="language" />
      <SoundButton :language="language" />
      <button type="button" @click="restart">{{ text.restart }}</button>
    </div>
    <Notes
      v-if="notes" :story="story" :texts="texts" :rules="rules" :state="state" :picture="map" :language="language"
      @close="notes = false" @travel="travel"
    />
    <Replies v-if="replies.length" :replies="replies" :goodbye="texts.general.goodbye[language]" :focus="keyboard" @choose="reply" @bye="bye" />
    <button v-if="busy && skippable" type="button" class="skip" @click="tapped($event); skip()">{{ text.skip }}</button>
    <p v-if="hint && !busy && !replies.length && !state.items.length" class="hint">{{ text.hint[pointer === 'mouse' ? 'mouse' : 'touch'] }}</p>
    <p v-if="announced" class="news" aria-live="polite"><span>{{ text.news }}</span>{{ texts.tasks[news].name[language] }}</p>
    <div class="curtain" :class="{ closed: fading }" />
    <div v-if="ended && !busy" class="end">
      <p>{{ texts.general.end[language] }}</p>
      <button v-if="story.next" type="button" class="onward" @click="$emit('onward', state)">{{ text.onward }}</button>
      <button v-else type="button" @click="restart">{{ text.restart }}</button>
    </div>
  </div>
</template>

<script>
import { detectLanguage } from '../../src/engine/language.js';
import { restore } from '../core/save.js';
import { createStory } from '../core/story.js';
import { insideShape } from '../core/walkArea.js';
import Notes from './Notes.vue';
import Replies from './Replies.vue';
import { sound } from './sound.js';
import SoundButton from './SoundButton.vue';
import Stage from './Stage.vue';

const TEXT = {
  en: {
    look: 'Look at', reveal: 'Show targets', guides: 'Guides', restart: 'Start again',
    skip: 'Skip', news: 'New in your notes', map: 'Map', notes: 'Notes', onward: 'Go on', useWith: (item) => `Use ${item} with …`, combine: (item, target) => `Use ${item} with ${target}`,
    hint: { mouse: 'Click: walk and act · Double click: run · Right click: look · Hold Tab: show targets', touch: 'Tap: walk and act · Double tap: run · Hold: show targets' },
  },
  de: {
    look: 'Ansehen', reveal: 'Ziele zeigen', guides: 'Hilfslinien', restart: 'Von vorn',
    skip: 'Überspringen', news: 'Neu in den Notizen', map: 'Karte', notes: 'Notizen', onward: 'Weiter', useWith: (item) => `${item} benutzen mit …`, combine: (item, target) => `${item} mit ${target} benutzen`,
    hint: { mouse: 'Klick: gehen und handeln · Doppelklick: rennen · Rechtsklick: ansehen · Tab halten: Ziele zeigen', touch: 'Tippen: gehen und handeln · Doppelt tippen: rennen · Halten: Ziele zeigen' },
  },
};
/** Two clicks this close in time and place are a double click. Touch screens don't count clicks reliably themselves. */
const DOUBLE_MS = 400;
const DOUBLE_PX = 40;
const HOLD_MS = 450;
/** A press that moves further than this is a drag. */
const DRAG_PX = 10;
const FADE_MS = 260;
/** A speech bubble this far from its speaker, in the scene, no longer shows who is speaking. */
const FAR = 200;
/** How long a line stays: a moment, and time to read each letter. */
const readingTime = (words) => 1400 + words.length * 60;
/** How long a new task stays on screen. */
const NEWS_MS = 7000;

export default {
  name: 'PointClickGame',
  components: { Notes, Replies, SoundButton, Stage },
  props: {
    story: { type: Object, required: true },
    texts: { type: Object, required: true },
    /** Running order of the steps that are more than lines, see `checkGame`. */
    staging: { type: Object, default: () => ({}) },
    /** Figures in moving pieces, as `castOf` sorts them. */
    figures: { type: Object, default: undefined },
    /** Scenes and their pictures by place, pictures of the items by name. */
    scenes: { type: Object, required: true },
    pictures: { type: Object, required: true },
    icons: { type: Object, required: true },
    /** Name under which the browser keeps the progress. */
    saveKey: { type: String, required: true },
    /** The picture under the places of `story.map`. */
    map: { type: String, default: null },
    /** The state in which the part of the story before this one ended. */
    before: { type: Object, default: null },
  },
  /** `onward`: to the part of the story that comes next, with the state this one ended in. */
  emits: ['onward'],
  data() {
    const state = this.load() ?? createStory(this.story).start(this.before);
    return {
      language: detectLanguage(navigator.languages),
      state,
      entry: this.scenes[state.place].start,
      /** Counts changes of the scene, so each one gets a fresh stage. */
      visit: 0,
      pointer: matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse',
      hover: null,
      /** Touch only: the target whose actions are on offer. */
      menu: null,
      menuAt: [0, 0],
      held: null,
      dragging: null,
      revealed: false,
      notes: false,
      /** A task that has just come up. */
      news: null,
      guides: false,
      /** The line being spoken. */
      line: null,
      /** The name of a speaker who is not in the picture. */
      unseen: '',
      /** A step is being acted out: lines and stage directions one after another. */
      busy: false,
      skippable: false,
      /** Something that only happens while a step is acted out, such as a lamp that goes on: scenes ask for it as `moment`. */
      moment: '',
      /** Poses the figures hold meanwhile. */
      gestures: {},
      /** Whom the player is talking to. Not saved: after a reload the figures just stand there. */
      talking: null,
      /** The last thing used was the keyboard. */
      keyboard: false,
      speechAt: [0, 0],
      fading: false,
      ended: createStory(this.story).isEnd(state),
      hint: true,
    };
  },
  computed: {
    text() { return TEXT[this.language]; },
    rules() { return createStory(this.story); },
    shown() { return { ...this.state, things: { ...this.state.things, moment: this.moment } }; },
    scene() { return this.scenes[this.state.place]; },
    openTasks() { return Object.entries(this.story.tasks ?? {}).filter(([, { when }]) => this.rules.holds(this.state, when)).map(([id]) => id); },
    announced() { return Boolean(this.news) && !this.busy && !this.replies.length; },
    replies() {
      if (!this.talking || this.busy) return [];
      return this.repliesTo(this.talking)
        .map(({ step }) => ({ id: step, label: this.texts.steps[step].reply[this.language], said: this.state.done.includes(step) }));
    },
    marks() {
      if (this.replies.length) return [];
      if (this.revealed) return this.$refs.stage?.targets ?? [];
      return [this.menu ?? (this.held || this.dragging ? this.hover : null)].filter(Boolean);
    },
  },
  watch: {
    line: 'showLine',
    /** Says what has come up, once nobody talks any more. */
    openTasks(now, before) { this.news = now.find((id) => !before.includes(id)) ?? (now.includes(this.news) ? this.news : null); },
    announced(on) {
      clearTimeout(this.newsTimer);
      if (on) this.newsTimer = setTimeout(() => { this.news = null; }, NEWS_MS);
    },
    state(state) {
      try { localStorage.setItem(this.saveKey, JSON.stringify(state)); } catch { /* The game works without saving. */ }
    },
  },
  created() {
    this.intent = null;
    this.clicked = null;
    this.pressed = null;
    this.misfits = 0;
    // The scene being played: what is left of it, the state it leads to and what it waits for.
    this.cues = [];
    this.pending = null;
    this.walking = false;
    this.waiting = false;
    this.run = 0;
  },
  mounted() {
    document.documentElement.lang = this.language;
    window.addEventListener('keydown', this.key);
    window.addEventListener('keyup', this.key);
    this.chain();
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.key);
    window.removeEventListener('keyup', this.key);
    this.halt();
    clearTimeout(this.holdTimer);
    clearTimeout(this.newsTimer);
  },
  methods: {
    load() {
      try { return restore(this.story, localStorage.getItem(this.saveKey)); } catch { return null; }
    },
    pin: ([x, y]) => ({ left: `${x}px`, top: `${y}px` }),
    keyOf: ({ target, to }) => target ?? `exit-${to}`,
    centreOf({ shape }) {
      const middle = (axis) => (Math.min(...shape.map((p) => p[axis])) + Math.max(...shape.map((p) => p[axis]))) / 2;
      return [middle(0), middle(1)];
    },
    topOf(shape) { return Math.min(...shape.map(([, y]) => y)); },

    // Words
    nameOf({ target, to, item }) {
      if (item) return this.texts.items[item].name[this.language];
      return (to ? this.texts.places[to].action : this.texts.targets[target].name)[this.language];
    },
    /** What the main action would do now. */
    phraseOf(spot) {
      const item = this.dragging ?? this.held;
      if (item && spot.item !== item && !spot.to) return this.text.combine(this.nameOf({ item }), this.nameOf(spot));
      if (spot.to || spot.item) return this.nameOf(spot);
      const [step] = this.rules.stepsFor(this.state, this.mainAction(spot.target));
      return (this.texts.steps[step]?.action ?? this.texts.targets[spot.target].action)[this.language];
    },
    mainAction(target) {
      const verb = ['talk', 'use'].find((key) => Object.values(this.story.steps).some((step) => [step.do[key]].flat().includes(target) && !step.do.with));
      // What can only be looked at is looked at by a plain click as well.
      return { [verb ?? (this.texts.targets[target].refuse ? 'use' : 'look')]: target };
    },

    // Pointer
    press(event) {
      this.pointer = event.pointerType === 'mouse' ? 'mouse' : 'touch';
      this.pressed = { x: event.clientX, y: event.clientY, held: false };
      if (this.pointer === 'mouse') return;
      this.hover = null;
      if (this.replies.length) return;
      clearTimeout(this.holdTimer);
      this.holdTimer = setTimeout(() => {
        this.pressed.held = true;
        this.revealed = true;
      }, HOLD_MS);
    },
    move(event) {
      if (event.pointerType !== 'mouse') {
        if (this.pressed && Math.hypot(event.clientX - this.pressed.x, event.clientY - this.pressed.y) > DRAG_PX) clearTimeout(this.holdTimer);
        return;
      }
      this.pointer = 'mouse';
      this.aim(event);
    },
    release() {
      clearTimeout(this.holdTimer);
      if (this.pressed?.held) this.revealed = false;
    },
    /** What is under the pointer, with its label beside it. */
    aim(event) {
      const spot = this.$refs.stage.targetAt(event);
      if (spot !== this.hover) this.hover = spot;
      const label = this.$refs.label;
      const x = Math.min(window.innerWidth - label.offsetWidth - 8, Math.max(8, event.clientX - label.offsetWidth / 2));
      label.style.transform = `translate(${x}px, ${event.clientY > 90 ? event.clientY - 56 : event.clientY + 34}px)`;
    },
    isDouble({ timeStamp, clientX, clientY }) {
      const before = this.clicked;
      this.clicked = { timeStamp, clientX, clientY };
      return Boolean(before) && timeStamp - before.timeStamp < DOUBLE_MS
        && Math.hypot(clientX - before.clientX, clientY - before.clientY) < DOUBLE_PX;
    },
    click(event) {
      if (this.fading || this.pressed?.held) return;
      const onButton = this.clicked?.ui;
      const twice = this.isDouble(event);
      // A double click on a button must not also count for the picture behind it.
      if (twice && onButton) return;
      if (this.busy) {
        // The second half of a double click must not swallow what the first one brought up.
        if (!twice) this.hurry();
        return;
      }
      this.hint = false;
      const { stage } = this.$refs;
      if (this.replies.length) {
        if (!twice && (!this.scene.floor || insideShape(this.scene.floor, stage.toScene(event)))) this.bye();
        return;
      }
      const spot = stage.targetAt(event);
      if (this.held && !spot?.to) {
        const item = this.held;
        this.held = null;
        if (spot?.target) this.approach(spot, twice, () => this.act({ use: spot.target, with: item }));
      } else if (!spot) {
        this.menu = null;
        this.intent = null;
        stage.walk(stage.toScene(event), twice);
        stage.mark();
      } else if (spot.to) {
        this.menu = null;
        this.held = null;
        if (twice) this.leave(spot);
        else this.approach(spot, false, () => this.leave(spot));
      } else if (this.pointer === 'mouse' || this.menu === spot || (spot.direct && this.rules.holds(this.state, spot.direct))) this.doMain(spot, twice);
      else this.offer(spot);
    },
    doMain(spot, run = false) {
      this.menu = null;
      this.approach(spot, run, () => {
        const action = this.mainAction(spot.target);
        if (action.talk) this.converse(spot.target);
        else this.act(action);
      });
    },
    /** Touch: say what it is and let the player choose, since a finger cannot hover. */
    offer(spot) {
      const { stage } = this.$refs;
      const [x] = this.centreOf(spot);
      this.menuAt = stage.keepVisible([x, this.topOf(spot.shape)], 330, 130);
      this.menu = spot;
    },
    choose(what, event) {
      this.tapped(event);
      const spot = this.menu;
      if (what === 'main') this.doMain(spot);
      else this.lookTo(spot);
    },
    look(event) {
      if (event.pointerType === 'touch' || this.pointer !== 'mouse' || this.busy || this.replies.length || this.fading) return;
      this.hint = false;
      if (this.held) { this.held = null; return; }
      const spot = this.$refs.stage.targetAt(event);
      if (spot?.target) this.lookTo(spot);
    },
    /** Looking works from where the figure stands. */
    lookTo(spot) {
      this.menu = null;
      this.act({ look: spot.target });
    },
    /** A button clicked by hand gives the keyboard back, so that Tab shows the targets again. */
    letGo({ detail, target }) { if (detail) target.closest('button')?.blur(); },
    key(event) {
      if (this.$el.inert) return;
      if (event.type === 'keydown') this.keyboard = true;
      if (this.notes) {
        if (event.key === 'Escape' && event.type === 'keydown') this.notes = false;
        return;
      }
      if (event.key === 'Escape' && event.type === 'keydown') {
        if (this.busy && this.skippable) { this.skip(); return; }
        if (this.replies.length) { this.bye(); return; }
      }
      // Among the replies Tab moves from one to the next.
      if (event.key === 'Tab' && this.replies.length) return;
      // Whoever moves through the buttons by keyboard keeps doing so.
      if (event.key === 'Tab' && document.activeElement?.matches('button')) return;
      if (event.key === 'Tab') {
        event.preventDefault();
        this.revealed = event.type === 'keydown';
      } else if (event.key === 'Escape' && event.type === 'keydown') {
        this.held = null;
        this.menu = null;
      }
    },

    // Items
    pick(item) {
      if (this.wasDragged) { this.wasDragged = false; return; }
      if (this.busy) { this.hurry(); return; }
      this.menu = null;
      if (this.held && this.held !== item) { this.act({ use: item, with: this.held }); this.held = null; return; }
      this.held = this.held === item ? null : item;
    },
    grab(event, item) {
      if (event.button || this.busy) return;
      this.pointer = event.pointerType === 'mouse' ? 'mouse' : 'touch';
      event.currentTarget.setPointerCapture(event.pointerId);
      this.wasDragged = false;
      this.grabbed = { item, x: event.clientX, y: event.clientY };
    },
    drag(event) {
      if (!this.grabbed) return;
      if (!this.dragging && Math.hypot(event.clientX - this.grabbed.x, event.clientY - this.grabbed.y) <= DRAG_PX) return;
      this.dragging = this.grabbed.item;
      this.held = null;
      this.menu = null;
      this.$nextTick(() => {
        if (!this.dragging) return;
        this.$refs.ghost.style.transform = `translate(${event.clientX - 32}px, ${event.clientY - 32}px)`;
        this.aim(event);
      });
    },
    drop(event) {
      const item = this.dragging;
      this.grabbed = null;
      this.dragging = null;
      if (!item) return;
      this.wasDragged = true;
      const other = document.elementsFromPoint(event.clientX, event.clientY).find((element) => element.dataset?.item)?.dataset.item;
      const spot = other ? null : this.$refs.stage.targetAt(event);
      if (this.pointer !== 'mouse') this.hover = null;
      if (other && other !== item) this.act({ use: other, with: item });
      else if (spot?.target) this.approach(spot, false, () => this.act({ use: spot.target, with: item }));
    },
    lookAt(item) {
      if (this.busy) return;
      this.held = null;
      this.say(this.texts.items[item].look);
    },

    // Acting
    approach(spot, run, then) {
      this.intent = { spot, then };
      this.$refs.stage.walk(spot.stand, run);
    },
    settle() {
      if (this.walking) { this.next(); return; }
      const { intent } = this;
      this.intent = null;
      if (!intent) return;
      this.$refs.stage.turn(intent.spot.facing);
      intent.then();
    },
    act(action) {
      const { use, with: item } = action;
      // It makes no difference which of two items is put onto the other.
      const result = this.rules.perform(this.state, action) ?? (this.story.items.includes(use) && item ? this.rules.perform(this.state, { use: item, with: use }) : null);
      if (!result) {
        if (!action.look) sound.play('refuse');
        this.say(this.refusal(action));
        return;
      }
      const lines = [...this.texts.steps[result.step].lines];
      // A line that does not fit the state is left out, wherever it stands in the running order.
      const said = (line) => this.rules.holds(this.state, line.when);
      if (action.auto) this.talking = lines.find((line) => line.who && this.$refs.stage.targets.some(({ target }) => target === line.who))?.who ?? null;
      const staged = this.staging[result.step];
      if (!staged && result.state.items.some((item) => !this.state.items.includes(item))) sound.play('take');
      this.play((staged?.map((cue) => (cue === 'line' ? lines.shift() : cue)) ?? lines).filter((cue) => !cue.de || said(cue)), result);
    },

    /** What happens by itself now. */
    chain() { if (this.rules.auto(this.state) && !this.ended) this.act({ auto: true }); },

    // Talking
    repliesTo(target) {
      if (this.rules.isEnd(this.state)) return [];
      return this.rules.actions(this.state).filter(({ do: action }) => action.talk === target && action.say !== undefined);
    },
    /** A greeting if there is one, then the replies for as long as there are any. */
    converse(target) {
      const greets = this.rules.stepsFor(this.state, { talk: target }).length > 0;
      if (!greets && !this.repliesTo(target).length) { this.say(this.refusal({ talk: target })); return; }
      this.held = null;
      this.hover = null;
      this.revealed = false;
      this.talking = target;
      if (greets) this.act({ talk: target });
    },
    reply(id, event) {
      if (this.tapped(event)) return;
      sound.play('reply');
      this.act(this.story.steps[id].do);
    },
    bye(event) {
      if (event && this.tapped(event)) return;
      this.talking = null;
      this.say([this.texts.general.goodbye]);
    },
    /** Notes a click on a button; true for the second half of a double click, which must not choose anything. */
    tapped(event) {
      if (!event.detail) return false;
      const twice = this.isDouble(event);
      this.clicked.ui = true;
      return twice;
    },
    refusal({ use, talk, look, with: item }) {
      const { general, targets } = this.texts;
      if (item) return general.with[this.misfits++ % general.with.length];
      return look ? general.look : targets[use ?? talk]?.refuse ?? general.use;
    },
    leave({ to }) {
      const next = this.rules.go(this.state, to);
      if (!next) { this.say(this.texts.general.exit); return; }
      this.intent = null;
      this.talking = null;
      this.fading = true;
      setTimeout(() => {
        const { place } = this.state;
        this.state = next;
        this.enter(place);
        this.fading = false;
        this.$nextTick(this.chain);
      }, FADE_MS);
    },
    openNotes() {
      if (this.busy || this.fading) return;
      this.menu = null;
      this.held = null;
      this.notes = true;
    },
    /** Off to a place on the map, or as far as something happens on the way. */
    travel(place) {
      this.notes = false;
      const way = this.rules.route(this.state, place) ?? [];
      let from = this.state.place;
      let { state } = this;
      for (const to of way) {
        if (this.rules.auto(state)) break;
        from = state.place;
        state = this.rules.go(state, to);
      }
      if (state === this.state) return;
      this.intent = null;
      this.talking = null;
      this.fading = true;
      setTimeout(() => {
        this.state = state;
        this.enter(from);
        this.fading = false;
        this.$nextTick(this.chain);
      }, FADE_MS);
    },
    enter(from) {
      this.entry = this.scene.entries?.[from] ?? this.scene.start;
      this.hover = null;
      this.menu = null;
      this.visit += 1;
    },
    /** Starts anywhere in the story, as if the player had come this far. */
    jump(state) {
      this.halt();
      this.cues = [];
      this.pending = null;
      this.line = null;
      this.busy = false;
      this.moment = '';
      this.gestures = {};
      this.skipping = false;
      this.talking = null;
      this.intent = null;
      this.held = null;
      this.state = state;
      this.ended = this.rules.isEnd(state);
      this.enter(null);
      this.$nextTick(this.chain);
    },
    restart() { this.jump(this.rules.start(this.before)); },

    // Scenes
    say(lines) { this.play(lines.filter((line) => this.rules.holds(this.state, line.when))); },
    /**
     * Acts out lines and stage directions. The effect of `result` shows at once, or at the `then` direction; the saved
     * state follows it, so it is always the one before or after the step.
     */
    play(cues, result = null) {
      this.halt();
      this.intent = null;
      this.menu = null;
      this.$refs.stage?.stop();
      this.cues = cues;
      this.pending = result;
      this.busy = true;
      const directions = cues.filter((cue) => !cue.de && !cue.sound).length;
      this.skippable = directions > 1 || cues.filter((cue) => cue.de).length > 3;
      if (this.skipping) {
        this.skipping = false;
        this.skippable = false;
        this.rush();
      } else if (!cues.some((cue) => cue.then) && this.commit()) this.later(this.next);
      else this.next();
    },
    next() {
      clearTimeout(this.cueTimer);
      this.walking = false;
      this.waiting = false;
      const cue = this.cues.shift();
      this.line = cue?.de ? cue : null;
      if (!cue) this.finish();
      else if (cue.de) this.cueTimer = setTimeout(this.next, readingTime(cue[this.language]));
      else if (cue.walk) {
        this.walking = true;
        this.$refs.stage.walk(cue.walk);
      } else if (cue.turn) {
        this.$refs.stage.turn(cue.turn);
        this.next();
      } else if (cue.sound) {
        sound.play(cue.sound);
        this.next();
      } else if (cue.film) {
        this.$refs.stage.film(cue.film);
        this.next();
      } else if (cue.moment !== undefined) {
        this.moment = cue.moment;
        this.later(this.next);
      } else if (cue.pose) {
        this.gestures = { ...this.gestures, ...cue.pose };
        this.next();
      } else if (cue.on) {
        this.next();
      } else if (cue.wait) {
        this.waiting = true;
        this.cueTimer = setTimeout(this.next, cue.wait);
      } else {
        this.commit();
        this.later(this.next);
      }
    },
    /** One click: on to the next line, or to the end of the walk or wait. */
    hurry() {
      if (this.walking) this.$refs.stage.finish();
      if (this.walking || this.line || this.waiting) this.next();
    },
    /** Everything that is left happens at once, so the scene ends exactly as if it had been watched. */
    skip() {
      if (!this.busy || !this.skippable) return;
      this.skippable = false;
      // The notes may add what somebody has missed.
      if (this.pending) this.pending.state.skipped = [...new Set([...this.state.skipped ?? [], this.pending.step])];
      if (this.walking) this.$refs.stage.finish();
      this.halt();
      this.line = null;
      this.rush();
    },
    rush() {
      const cue = this.cues.shift();
      if (!cue) { this.finish(); return; }
      if (cue.then) { this.commit(); this.later(this.rush); return; }
      if (cue.walk) {
        this.$refs.stage.walk(cue.walk);
        this.$refs.stage.finish();
      } else if (cue.turn) this.$refs.stage.turn(cue.turn);
      else if (cue.film) this.$refs.stage.film({ ...cue.film, ms: 1 });
      else if (cue.on) this.skipping = true;
      this.rush();
    },
    /** Once the page is up to date; not if the scene has been dropped in the meantime. */
    later(then) {
      const { run } = this;
      this.$nextTick(() => { if (run === this.run) then(); });
    },
    halt() {
      this.run += 1;
      clearTimeout(this.cueTimer);
      this.walking = false;
      this.waiting = false;
    },
    /** The effect of the step. True when it leads to another place. */
    commit() {
      if (!this.pending) return false;
      const { state } = this.pending;
      const { place } = this.state;
      this.pending = null;
      const skipped = state.skipped ?? this.state.skipped;
      this.state = skipped ? { ...state, skipped } : state;
      if (this.state.place !== place) { this.moment = ''; this.gestures = {}; }
      this.ended = this.rules.isEnd(state);
      if (state.place === place) return false;
      this.talking = null;
      this.enter(place);
      return true;
    },
    finish() {
      this.commit();
      this.busy = false;
      this.skippable = false;
      if (this.talking && !this.replies.length) this.talking = null;
      this.chain();
    },

    // Speech
    showLine(line) {
      if (!line) return;
      this.$nextTick(() => {
        const { stage } = this.$refs;
        const speaker = line.who && stage.targets.find(({ target }) => target === line.who);
        this.unseen = line.who && !speaker ? (this.texts.targets[line.who] ?? this.texts.items[line.who]).name[this.language] : '';
        // Above both heads, so that nobody is covered; the tail shows who speaks.
        const head = stage.head();
        // `voices` says where somebody is heard who is not in the picture.
        const elsewhere = this.scene.voices?.[line.who];
        const [x, y] = elsewhere ?? (speaker ? [this.centreOf(speaker)[0], this.scene.voice ? this.topOf(speaker.shape) : Math.min(head[1], this.topOf(speaker.shape))] : head);
        this.speechAt = stage.keepVisible([x, y - 16], 360, 150);
        // Somebody who speaks from beyond the edge of the picture is named, too.
        if (speaker && Math.abs(this.speechAt[0] - x) > FAR) this.unseen = this.texts.targets[line.who].name[this.language];
      });
    },
  },
};
</script>

<style scoped>
.game { position: relative; height: 100dvh; overflow: hidden; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; font-size: 17px; }
.aiming { cursor: pointer; }
button, .tools :slotted(button) {
  min-width: 44px; min-height: 44px; padding: 0 16px; border: 1px solid #fff5; border-radius: 22px;
  background: #14161ad9; color: #fff; font: inherit; cursor: pointer;
}
button[aria-pressed='true'] { background: #fff; color: #14161a; }
button:focus-visible { outline: 3px solid #ffce6b; outline-offset: 2px; }
p { margin: 0; }
.label, .ghost { position: absolute; left: 0; top: 0; pointer-events: none; }
.label { padding: 7px 14px; border-radius: 18px; background: #14161ae6; white-space: nowrap; }
.ghost { width: 64px; height: 64px; filter: drop-shadow(0 4px 6px #0008); }
.mark { display: grid; justify-items: center; gap: 4px; pointer-events: none; translate: 0 16px; }
.mark i { width: 26px; height: 26px; border: 3px solid #fff; border-radius: 50%; background: #ffce6b88; box-shadow: 0 0 0 2px #14161a88, 0 0 14px #ffce6b; order: 1; }
.mark.strong i { width: 40px; height: 40px; }
.mark b { padding: 2px 10px; border-radius: 12px; background: #14161ad9; font-size: 15px; font-weight: 500; white-space: nowrap; }
.menu { display: flex; gap: 8px; padding-bottom: 8px; white-space: nowrap; }
.menu button { min-height: 52px; border-radius: 26px; background: #14161af2; }
.menu .main { background: #ffce6b; color: #14161a; border-color: #ffce6b; font-weight: 600; }
.speech {
  box-sizing: border-box; width: max-content; max-width: 360px; padding: 12px 18px; border-radius: 20px; background: #fffdf6; color: #23222b;
  font-size: 19px; line-height: 1.35; text-align: center; pointer-events: none; box-shadow: 0 4px 14px #0006;
}
.speech::after {
  content: ''; position: absolute; left: 50%; bottom: -9px; margin-left: -10px; border: solid transparent; border-width: 10px 10px 0; border-top-color: #fffdf6;
}
.speech b { display: block; font-size: 14px; opacity: .7; }
.speech.unseen::after { display: none; }
.speech.other { background: #fbe3c4; }
.speech.other::after { border-top-color: #fbe3c4; }
.inventory {
  position: absolute; left: max(14px, env(safe-area-inset-left)); bottom: max(14px, env(safe-area-inset-bottom)); display: flex; align-items: center; gap: 10px;
}
.inventory > button { width: 72px; height: 72px; padding: 4px; border-radius: 18px; background: #f3e9d2; touch-action: none; }
.inventory > button[aria-pressed='true'] { background: #ffce6b; }
.inventory img { width: 60px; height: 60px; pointer-events: none; }
.held { display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 16px; border-radius: 28px; background: #14161ad9; }
.tools {
  position: absolute; top: max(12px, env(safe-area-inset-top)); right: max(12px, env(safe-area-inset-right)); display: flex; gap: 8px; font-size: 15px;
}
.hint {
  position: absolute; bottom: max(24px, env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); padding: 10px 18px; border-radius: 22px;
  background: #14161ad9; white-space: nowrap; pointer-events: none;
}
.news {
  position: absolute; top: calc(max(12px, env(safe-area-inset-top)) + 58px); right: max(12px, env(safe-area-inset-right)); max-width: 420px; padding: 10px 18px; border-radius: 18px;
  background: #f3e9d2; color: #23222b; font-weight: 600; pointer-events: none; animation: arrive .35s ease-out;
}
.news span { display: block; font-size: 13px; font-weight: 400; opacity: .75; }
@keyframes arrive { from { opacity: 0; transform: translateY(-8px); } }
.skip { position: absolute; right: max(14px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom)); min-height: 52px; border-radius: 26px; }
.curtain { position: absolute; inset: 0; background: #0c0d10; opacity: 0; transition: opacity .26s; pointer-events: none; }
.curtain.closed { opacity: 1; }
.end { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 18px; background: #0c0d10b3; font-size: 26px; }
</style>
