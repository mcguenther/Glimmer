<template>
  <main v-if="!playing" class="grid min-h-dvh place-items-center px-6 py-10">
    <div class="grid w-full max-w-xl gap-6 rounded-theme border border-line bg-surface p-8 shadow-xl">
      <header class="grid gap-2">
        <h1 class="font-display text-4xl font-semibold">{{ ui.title }}</h1>
        <p>{{ ui.goal }}</p>
        <p class="text-sm text-muted">{{ ui.temporary }}</p>
      </header>

      <div class="flex items-center gap-3">
        <label for="playtest-language">{{ ui.language }}</label>
        <select id="playtest-language" v-model="lang" class="min-h-11 rounded-lg border border-line bg-surface px-3">
          <option value="en" lang="en">English</option>
          <option value="de" lang="de">Deutsch</option>
        </select>
      </div>

      <fieldset class="flex flex-wrap gap-2">
        <legend class="mb-2">{{ ui.destination }}</legend>
        <label v-for="id in roomIds" :key="id" class="btn btn-ghost min-h-11 cursor-pointer has-[:checked]:border-accent has-[:checked]:bg-raised has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
          <input v-model="destination" type="radio" name="destination" :value="id" class="sr-only" />
          {{ text.rooms[id] }}
        </label>
      </fieldset>
      <div class="flex flex-wrap items-center gap-4">
        <button type="button" class="btn btn-primary min-h-11 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="!destination" @click="confirmStart">{{ ui.start }}</button>
        <p class="text-sm text-muted">{{ ui.revision }} <code>{{ revision }}</code></p>
      </div>
    </div>
  </main>

  <main v-else class="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-bg">
    <header class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-2">
      <div class="grow">
        <p class="font-semibold">{{ ui.goal }}</p>
        <p role="status" class="text-sm text-ink">{{ cue }}</p>
        <p class="text-sm text-muted">{{ ui.temporary }}</p>
      </div>
      <nav class="flex flex-wrap gap-2" :aria-label="ui.destination">
        <button v-for="id in roomIds" :key="id" type="button" class="btn btn-ghost min-h-11 aria-[current=location]:border-accent aria-[current=location]:bg-raised"
          :aria-current="id === location ? 'location' : undefined" @click="session.store.visit(id)">{{ text.rooms[id] }}</button>
      </nav>
      <div class="flex gap-2">
        <button type="button" class="btn btn-ghost min-h-11" @click="confirmStart">{{ ui.start }}</button>
        <button type="button" class="btn btn-ghost min-h-11" @click="exit">{{ ui.exit }}</button>
      </div>
    </header>
    <Game :key="run" class="min-h-0 min-w-0" :mission-id="session.mission.id" :lang="lang" :room-session="session" />
  </main>

  <dialog ref="confirm" class="m-auto w-[min(90%,30rem)] rounded-theme border border-line bg-surface p-6 text-ink shadow-xl backdrop:bg-black/60"
    aria-labelledby="confirm-title">
    <form method="dialog" class="grid gap-4">
      <p id="confirm-title">{{ playing ? ui.restart : ui.confirm }}</p>
      <div class="flex flex-wrap justify-end gap-2">
        <button type="submit" class="btn btn-ghost min-h-11" autofocus>{{ ui.cancel }}</button>
        <button type="button" class="btn btn-primary min-h-11" @click="start">{{ ui.start }}</button>
      </div>
    </form>
  </dialog>
</template>

<script>
import Game from '../../src/game/Game.vue';
import { detectLanguage } from '../../src/engine/language.js';
import { createRoomSession } from '../../src/game/roomSession.js';
import { fixture, revision } from 'virtual:glimmer-playtest';

export default {
  name: 'Playtest',
  components: { Game },
  data() {
    return {
      lang: detectLanguage(navigator.languages),
      roomIds: Object.keys(fixture.rooms),
      destination: null,
      session: { ...fixture, store: createRoomSession(fixture.rooms) },
      revision,
      run: 0,
    };
  },
  computed: {
    ui() { return fixture.ui[this.lang]; },
    text() { return fixture.texts[this.lang]; },
    location() { return this.session.store.state.save.location; },
    playing() { return Boolean(this.location); },
    cue() {
      const { room, interaction, needs } = fixture.goal;
      if (this.session.store.used(room).includes(interaction)) return this.ui.done;
      if (this.session.store.state.save.inventory.some((entry) => entry.id === needs)) return this.ui.carrying;
      return '';
    },
  },
  watch: {
    lang: {
      immediate: true,
      handler(lang) {
        document.documentElement.lang = lang;
        document.title = fixture.ui[lang].title;
      },
    },
  },
  methods: {
    confirmStart() { this.$refs.confirm.showModal(); },
    start() {
      const destination = this.location ?? this.destination;
      this.$refs.confirm.close();
      this.session.store.reset();
      this.session.store.visit(destination);
      this.run += 1;
    },
    exit() {
      this.session.store.reset();
      this.destination = null;
    },
  },
};
</script>
