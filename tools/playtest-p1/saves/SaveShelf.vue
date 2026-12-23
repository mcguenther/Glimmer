<template>
  <main class="shelf" :data-choosing="Boolean(arriving) || null">
    <div class="ambience" :style="picture(arriving ?? auto)" aria-hidden="true"></div>
    <header>
      <button v-if="arriving" type="button" class="control" @click="discard">{{ ui('discard') }}</button>
      <button v-else type="button" class="control" @click="$emit('back')"><ArrowLeft aria-hidden="true" />{{ ui('back') }}</button>
      <div v-if="arriving" class="arriving" role="status">
        <h1>{{ ui('choose') }}</h1>
        <p>{{ label(arriving) }}</p>
      </div>
      <template v-else>
        <h1>{{ ui('title') }}</h1>
        <button v-if="previous" type="button" class="previous" @click="bringBack"><Undo2 aria-hidden="true" /><span>{{ ui('previous', { save: label(previous) }) }}</span></button>
        <button type="button" class="control receive" :disabled="record.locked" @click="receiving = true"><FolderInput aria-hidden="true" />{{ ui('receive') }}</button>
      </template>
    </header>
    <p v-if="record.locked || problem" role="alert" class="problem">{{ ui(record.locked ? 'locked' : problem) }}</p>

    <ul class="tiles">
      <li class="tile auto" data-slot="auto" :class="{ aside: arriving }">
        <div class="picture" :style="picture(auto)"><span class="tag"><Check aria-hidden="true" />{{ ui('auto') }}</span></div>
        <div class="caption">
          <template v-if="auto">
            <h2>{{ name(auto) }}</h2><time>{{ time(auto) }}</time>
          </template>
          <p v-else>{{ ui(run ? 'broken' : 'none') }}</p>
          <div v-if="auto && !arriving" class="controls">
            <button type="button" class="control main go" @click="$emit('play')">{{ gameUi('game.continue') }}</button>
            <button type="button" class="control" :aria-label="ui('send')" :title="ui('send')" @click="send(run)"><QrCode aria-hidden="true" /><span>{{ ui('send') }}</span></button>
          </div>
        </div>
      </li>
      <li v-for="(tile, index) in tiles" :key="index" class="tile" :data-slot="index + 1" :class="{ free: !tile, fresh: index === fresh }">
        <template v-if="tile">
          <div class="picture" :style="picture(tile.info)"><span v-if="tile.received" class="tag">{{ ui('fromDevice') }}</span></div>
          <div class="caption">
            <template v-if="tile.info"><h2>{{ name(tile.info) }}</h2><time>{{ time(tile.info) }}</time></template>
            <p v-else>{{ ui('broken') }}</p>
            <div v-if="arriving" class="controls"><button type="button" class="control main" :aria-label="about(tile, 'replace.yes')" @click="put(index)">{{ ui('replace.yes') }}</button></div>
            <div v-else class="controls">
              <template v-if="tile.info">
                <button type="button" class="control main" :aria-label="about(tile, 'load')" @click="load(tile.run)">{{ ui('load') }}</button>
                <button type="button" class="control" :aria-label="about(tile, 'send')" :title="ui('send')" @click="send(tile.run)"><QrCode aria-hidden="true" /><span>{{ ui('send') }}</span></button>
              </template>
              <button v-if="auto" type="button" class="control icon" :aria-label="about(tile, 'overwrite')" :title="ui('overwrite')" @click="put(index)"><Save aria-hidden="true" /></button>
              <button type="button" class="control icon" :aria-label="about(tile, 'delete')" :title="ui('delete')" @click="remove(index)"><Trash2 aria-hidden="true" /></button>
            </div>
          </div>
        </template>
        <button v-else-if="arriving || auto" type="button" class="control" :disabled="record.locked" @click="put(index)">
          <component :is="arriving ? 'FolderInput' : 'Save'" aria-hidden="true" />{{ ui(arriving ? 'put' : 'save') }}</button>
        <p v-else>{{ ui('free') }}</p>
      </li>
    </ul>

    <dialog ref="replace" class="box" aria-labelledby="replace-title" @close="target = null">
      <form method="dialog">
        <h2 id="replace-title">{{ ui('replace.title') }}</h2>
        <p v-if="target !== null">{{ tiles[target]?.info ? ui('replace.text', { save: label(tiles[target].info) }) : ui('broken') }}</p>
        <div class="controls">
          <button type="submit" class="control" autofocus>{{ ui('cancel') }}</button>
          <button type="button" class="control go" @click="write(target)">{{ ui('replace.yes') }}</button>
        </div>
      </form>
    </dialog>
    <SendDialog v-if="sending" :run="sending" :label="label(read(sending))" :lang="lang" @close="sending = null" />
    <ReceiveDialog v-if="receiving" :lang="lang" :accept="accept" @close="receiving = false" />
    <NoticeBar v-if="notice" :key="notice.at" :text="ui(notice.text)" :undo="notice.undo ? ui('undo') : ''" @undo="notice.undo()" @gone="notice = null" />
  </main>
</template>

<script>
import { ArrowLeft, Check, FolderInput, QrCode, Save, Trash2, Undo2 } from 'lucide-vue-next';
import { t } from '../../../src/i18n/index.js';
import { decodeRun } from '../../../src/engine/saveCode.js';
import { changeSlots, loadSlots, savedAtLabel, withSlot } from '../../../src/engine/saveSlots.js';
import words from '../saveWords.json';
import NoticeBar from './NoticeBar.vue';
import ReceiveDialog from './ReceiveDialog.vue';
import SendDialog from './SendDialog.vue';
import { placeName, placePicture, readRun } from './savedPlace.js';

/** Blocked site data makes even the property throw. */
function storage() {
  try { return window.localStorage; } catch { return undefined; }
}

/**
 * All saves of the mission: first the automatic one, then the player's own. A save from another device
 * (`code`) goes where the player puts it. Nothing replaces a save without asking.
 */
export default {
  name: 'SaveShelf',
  components: { ArrowLeft, Check, FolderInput, NoticeBar, QrCode, ReceiveDialog, Save, SendDialog, Trash2, Undo2 },
  props: {
    lang: { type: String, required: true },
    /** The automatic save as text, readable or not. */
    run: { type: String, default: null },
    storageKey: { type: String, required: true },
    code: { type: String, default: null },
  },
  emits: ['play', 'load', 'adopt', 'received', 'back'],
  data() {
    return {
      record: loadSlots(storage(), this.storageKey), now: Date.now(), fresh: null, notice: null, problem: '',
      arrived: null, target: null, sending: null, receiving: false,
    };
  },
  computed: {
    auto() { return this.run && this.read(this.run); },
    previous() { return this.record.previous && this.read(this.record.previous); },
    arriving() { return this.arrived && this.read(this.arrived); },
    tiles() { return this.record.slots.map(entry => entry && { ...entry, info: this.read(entry.run) }); },
  },
  watch: {
    code: {
      immediate: true,
      async handler(code) {
        if (!code || await this.accept(code)) return;
        this.problem = 'unreadable';
        this.$emit('received');
      },
    },
  },
  methods: {
    ui(key, values) { return t(this.lang, `saves.${key}`, values); },
    gameUi(key) { return t(this.lang, key); },
    read(run) { return typeof run === 'string' ? readRun(run) : null; },
    name(info) { return placeName(info.place, this.lang); },
    time(info) { return savedAtLabel(info.savedAt, this.now, this.lang); },
    label(info) { return [this.name(info), this.time(info)].filter(Boolean).join(', '); },
    about(tile, action) { return [this.ui(action), tile.info && this.label(tile.info)].filter(Boolean).join(': '); },
    picture(info) { return info ? placePicture(info.place) : null; },
    say(text, undo) {
      this.problem = '';
      this.now = Date.now();
      this.notice = { at: this.now, text, undo };
    },
    /** Every change starts from what is stored now. */
    change(change) {
      const next = changeSlots(storage(), this.storageKey, change);
      if (next) this.record = next;
      else {
        this.notice = null;
        this.problem = 'failed';
      }
      return Boolean(next);
    },
    /** @returns {Promise<boolean>} whether the code holds a run this version can continue */
    async accept(code) {
      let run;
      try { run = JSON.stringify(await decodeRun(code, words)); } catch { return false; }
      if (!this.read(run)) return false;
      this.problem = '';
      this.notice = null;
      this.receiving = false;
      this.arrived = run;
      return true;
    },
    discard() {
      this.arrived = null;
      this.$emit('received');
    },
    put(index) {
      if (!this.record.slots[index]) {
        this.write(index);
        return;
      }
      this.target = index;
      this.$refs.replace.showModal();
    },
    write(index) {
      const { arrived } = this;
      const entry = arrived ? { run: arrived, received: true } : { run: JSON.stringify({ ...JSON.parse(this.run), savedAt: Date.now() }) };
      if (this.$refs.replace.open) this.$refs.replace.close();
      if (!this.change(({ slots }) => ({ slots: withSlot(slots, index, entry) }))) return;
      if (arrived) this.discard();
      this.fresh = index;
      this.say(arrived ? 'done.receive' : 'done.save');
    },
    remove(index) {
      const entry = this.record.slots[index];
      if (!this.change(({ slots }) => ({ slots: withSlot(slots, index, null) }))) return;
      this.fresh = null;
      // The slot may have been filled again in the meantime.
      this.say('done.delete', () => this.change(({ slots }) => (slots[index] ? {} : { slots: withSlot(slots, index, entry) })));
    },
    /** The run that was going on is kept as the previous one. */
    load(run) {
      const { previous } = this.record;
      if (this.run && !this.change(() => ({ previous: this.run }))) return;
      this.$emit('load', run, this.auto ? { run: this.run, previous } : null);
    },
    bringBack() {
      const { previous } = this.record;
      if (!this.change(() => ({ previous: this.run }))) return;
      this.$emit('adopt', previous);
      this.say('done.previous');
    },
    send(run) { this.sending = run; },
  },
};
</script>

<style scoped>
.shelf {
  --brass: #bc965c; --gold: #ffda92; --well: #10232e; --soft: #b6d3d0;
  position: relative; isolation: isolate; height: 100dvh; overflow: hidden;
  display: flex; flex-direction: column; gap: clamp(.75rem, 1.6vw, 1.25rem); padding: clamp(.9rem, 2vw, 1.75rem);
  color: #fff6df; background: #0d212b;
}
.ambience { position: absolute; z-index: -1; inset: -4rem; background: center / cover; filter: blur(36px) brightness(.4); }
header, .problem { flex: none; }
header { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem 1.25rem; min-height: 3rem; }
h1, h2 { font-family: var(--theme-font-display); font-weight: 600; line-height: 1.15; }
h1 { font-size: clamp(1.6rem, 2.8vw, 2.2rem); color: var(--gold); }
.arriving { display: grid; }
.previous {
  display: inline-flex; align-items: center; gap: .5em; min-height: 44px; margin-left: auto; text-align: left; cursor: pointer;
  color: var(--gold); text-decoration: underline; text-underline-offset: .25em;
}
.receive { margin-left: auto; }
.previous + .receive { margin-left: 0; }
.problem { padding: .6rem 1rem; border: 1px solid #e19668; border-radius: .6rem; background: #3a241bee; }
svg { flex: none; width: 1.25em; height: 1.25em; }

.tiles { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); gap: clamp(.75rem, 1.4vw, 1.1rem); }
.tile {
  container-type: inline-size; display: flex; flex-direction: column; overflow: hidden;
  border: 1px solid #54777b; border-radius: .8rem; background: var(--well); box-shadow: 0 .4rem 1.25rem #0005;
}
.auto { border: 2px solid var(--brass); }
.aside { opacity: .5; }
.picture { position: relative; flex: 1; min-height: 3.5rem; background: center / cover #0a1a22; }
.tag {
  position: absolute; left: .6rem; top: .6rem; display: flex; align-items: center; gap: .4em; padding: .3rem .7rem;
  border-radius: .5rem; background: #0c202bf0; color: var(--gold); font-size: .94rem; font-weight: 700;
}
.caption { padding: .6rem .75rem .75rem; }
h2 { font-size: 1.25rem; }
time { display: block; min-height: 1.5em; color: var(--soft); font-size: .94rem; }
time::first-letter { text-transform: uppercase; }
.controls { display: flex; gap: .5rem; margin-top: .55rem; }
.control {
  display: inline-flex; align-items: center; justify-content: center; gap: .5em; min-height: 46px; padding: .4rem .8rem;
  border: 1px solid #618d8b; border-radius: .6rem; background: var(--well); color: #fff6df; font-weight: 700; cursor: pointer;
}
.control:hover:enabled { background: #30595f; }
.control:disabled { opacity: .5; cursor: default; }
.control.icon { width: 46px; padding: 0; }
.main { flex: 1; }
.go { border-color: #fff2b0; background: linear-gradient(#ffe39a, #f2bd57); color: #2d2113; }
.go:hover:enabled { background: #ffe9b0; }
:focus-visible { outline: 3px solid #ffdc97; outline-offset: 2px; }
.free { align-items: center; justify-content: center; border: 2px dashed #6f9492; background: #0a1a2299; box-shadow: none; color: var(--soft); }
.fresh { animation: fresh 1.6s ease-out; }
@keyframes fresh { 0%, 45% { box-shadow: 0 0 0 4px #ffd67e, 0 0 2rem #ffd67e; } }
/* Four controls fit side by side only when one of them shows its symbol alone. */
@container (max-width: 23rem) { .tile:not(.auto) .control > svg + span { display: none; } }

.box {
  margin: auto; width: min(100% - 2rem, 31rem); padding: 1.6rem; border: 2px solid var(--brass); border-radius: 1rem;
  color: #fff6df; background: linear-gradient(#1b3943, #0d212b); box-shadow: 0 1.25rem 4rem #000a;
}
.box::backdrop { background: #04111bcc; }
.box form { display: grid; gap: .9rem; }
.box h2 { font-size: 1.5rem; color: var(--gold); }
.box .controls { justify-content: flex-end; }

@media (max-width: 940px) {
  .shelf { overflow: auto; }
  .tiles { flex: none; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: 17rem; }
}
@media (max-width: 620px) { .tiles { grid-template-columns: minmax(0, 1fr); } }
</style>
