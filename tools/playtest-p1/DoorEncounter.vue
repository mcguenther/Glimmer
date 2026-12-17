<template>
  <main class="door-encounter">
    <header class="encounter-bar">
      <a href="./" class="encounter-action"><ArrowLeft aria-hidden="true" />{{ labels.back }}</a>
      <h1>{{ fixture.ui[lang].hall }}</h1>
      <button v-if="run" type="button" class="encounter-action" @click="restart">
        <RotateCcw aria-hidden="true" />{{ labels.replay }}
      </button>
    </header>

    <CorridorScene class="encounter-hall" :label="fixture.ui[lang].hall">
      <div class="door" inert aria-hidden="true">
        <span class="door-sign">{{ text.rooms[fixture.echo.room] }}</span>
      </div>
      <div class="door speaking-door" :class="{ 'is-open': opened }">
        <span class="door-sign">{{ text.rooms[fixture.goal.room] }}</span>
        <span class="open-passage" aria-hidden="true"></span>
        <span v-if="run && !opened" class="voice-light" aria-hidden="true"></span>
        <button v-if="!run" type="button" class="talk-target" @click="restart">
          <span class="talk"><MessageCircle aria-hidden="true" />{{ labels.talk }}</span>
        </button>
      </div>
    </CorridorScene>

    <div class="encounter-console" :class="{ conversing: run }">
      <ChoiceDialogue v-if="run" :key="run" :dialogue="dialogue" :lang="lang" :labels="labels" @finish="opened = true">
        <template #end>
          <p class="door-status"><DoorOpen aria-hidden="true" />{{ labels.opened }}</p>
        </template>
      </ChoiceDialogue>
      <p v-else class="door-status">{{ labels.invite }}</p>
    </div>
  </main>
</template>

<script>
import { ArrowLeft, DoorOpen, MessageCircle, RotateCcw } from 'lucide-vue-next';
import ChoiceDialogue from './ChoiceDialogue.vue';
import CorridorScene from './CorridorScene.vue';
import { doorDialogue, doorUi } from './doorDialogue.js';
import { fixture } from 'virtual:glimmer-playtest';

export default {
  name: 'DoorEncounter',
  components: { ArrowLeft, ChoiceDialogue, CorridorScene, DoorOpen, MessageCircle, RotateCcw },
  props: { lang: { type: String, required: true } },
  data() {
    return { fixture, dialogue: doorDialogue, run: 0, opened: false };
  },
  computed: {
    labels() { return doorUi[this.lang]; },
    text() { return fixture.texts[this.lang]; },
  },
  mounted() {
    document.documentElement.lang = this.lang;
    document.title = this.labels.title + ' · Glimmer';
  },
  methods: {
    restart() {
      this.opened = false;
      this.run++;
    },
  },
};
</script>

<style scoped>
.door-encounter {
  display: grid;
  grid-template-rows: auto minmax(150px, 1fr) auto;
  min-height: 100dvh;
  background: #0b1c25;
  color: #fff3da;
}
.encounter-bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: .4rem;
  padding: .2rem clamp(.35rem, 2vw, 1.25rem);
  border-bottom: 1px solid #816647;
  background: #142a33;
}
.encounter-bar h1 {
  text-align: center;
  font-family: var(--theme-font-display);
  font-size: clamp(1rem, 2.2vw, 1.35rem);
  color: #ffdf9f;
}
.encounter-action {
  display: inline-flex;
  align-items: center;
  gap: .4em;
  min-height: 44px;
  padding-inline: .5em;
  border-radius: .4em;
  justify-self: start;
  text-align: left;
  font-size: .9rem;
  line-height: 1.2;
  color: #c1e0df;
  cursor: pointer;
}
.encounter-action:last-child { justify-self: end; }
.encounter-action:hover { background: #254852; color: #fff4d8; }
.encounter-action svg { width: 1.15em; height: 1.15em; flex: none; }
.encounter-hall .speaking-door { cursor: default; }
.encounter-hall .speaking-door:hover { box-shadow: none; outline: none; }
.talk-target {
  position: absolute;
  inset: 0;
  min-width: 44px;
  min-height: 44px;
  border-radius: inherit;
  cursor: pointer;
}
.talk {
  position: absolute;
  top: 45%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: .35em;
  min-height: 44px;
  padding: .25em .65em;
  border: 1px solid #cba674;
  border-radius: 2em;
  color: #fff0c6;
  background: #132d36;
  box-shadow: 0 0 1.4rem #86e7d75e;
  font-size: clamp(.85rem, 1.55cqw, 1.1rem);
  font-weight: 700;
  cursor: pointer;
}
.talk-target:hover .talk, .talk-target:focus-visible .talk { background: #2e5459; }
.talk svg { width: 1.15em; height: 1.15em; }
.voice-light {
  position: absolute;
  top: 45%;
  left: 50%;
  width: 34%;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border: 1px solid #a4e8d5;
  border-radius: 50%;
  box-shadow: 0 0 1.1em #82dcca88, inset 0 0 .7em #82dcca66;
}
.open-passage {
  position: absolute;
  inset: 21.2% 11.2% 7.2%;
  clip-path: inset(0 50%);
  background:
    linear-gradient(160deg, transparent 79%, #6baca846 79.5%, #6baca846 80%, transparent 80.5%),
    radial-gradient(ellipse at 63% 45%, #528481 3%, #254e57 38%, #102630 72%);
  box-shadow: inset 0 0 1.3rem .4rem #08171f;
  border: 2px solid #83bcad;
}
.is-open .open-passage { clip-path: inset(0); }
@media (prefers-reduced-motion: no-preference) {
  .open-passage { transition: clip-path 550ms ease-out; }
}
.encounter-console {
  --console-width: 53rem;
  background: linear-gradient(180deg, #193641 0%, #0c202a 100%);
  border-top: 2px solid #b9925a;
  box-shadow: inset 0 3px #10242d;
  padding: .25rem max(.5rem, (100% - var(--console-width)) / 2) .45rem;
}
.encounter-console.conversing { min-height: 19.5rem; }
.door-status {
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .45em;
  margin: .25em 0;
  color: #bdede1;
  text-align: center;
}
.door-status svg { width: 1.3em; }
button:focus-visible, a:focus-visible { outline: 2px solid #ffe2a0; outline-offset: -2px; }
</style>
