<template>
  <div class="log">
    <section :aria-label="ui.met">
      <h3>{{ ui.met }}</h3>
      <ul class="met">
        <li v-for="{ speaker, remark } in met" :key="speaker" :data-met="speaker">
          <span class="portrait" :style="{ '--speaker': playtest.session.mission.cast[speaker].look.color }" aria-hidden="true">
            <PipPortrait v-if="speaker === 'pip'" />
            <AudioWaveform v-else-if="speaker === 'small-voice'" />
            <FlickFigure v-else-if="speaker === 'flick'" :data-figure="null" :style="frames.flick" />
            <SceneFigure v-else :id="speaker === 'ship' ? 'horn' : speaker" :guest="speaker === 'ship'" :data-figure="null" :style="frames[speaker]" />
          </span>
          <p><strong>{{ playtest.speakerName(speaker) }}</strong>{{ remark[playtest.lang] }}</p>
        </li>
      </ul>
    </section>
    <section :aria-label="ui.found">
      <h3>{{ ui.found }} <b class="total">{{ total }}</b></h3>
      <div class="shelf"><ul class="finds-made" :style="columns">
        <li v-for="find in summary.finds" :key="find.id" :class="{ missing: !find.found }" :title="label(find)">
          <span class="sr-only">{{ label(find) }}</span>
          <ToolPicture v-if="find.place === vestibule" :id="find.id" />
          <img v-else :src="playtest.asset(`rooms/${find.place}/items/${find.id}/icon.webp`)" alt="" draggable="false" />
        </li>
      </ul></div>
      <h3>{{ ui.odd }}</h3>
      <dl class="odd">
        <div v-for="(count, key) in playtest.counts" :key="key" :data-count="key"><dt>{{ ui[key] }}</dt><dd>{{ timesText(ui, count, playtest.lang) }}</dd></div>
        <div class="goats"><dt>{{ ui.goats.replace('{n}', summary.bells) }}</dt></div>
      </dl>
    </section>
  </div>
</template>

<script>
import { AudioWaveform } from 'lucide-vue-next';
import PipPortrait from '../PipPortrait.vue';
import FlickFigure from '../figures/FlickFigure.vue';
import SceneFigure from '../figures/SceneFigure.vue';
import { vestibule } from '../arrival.js';
import ToolPicture from './ToolPicture.vue';
import closing from './closing.json';
import { closingSummary, timesText } from './summary.js';

/** The face of a figure in its round frame: left, top and side of a square, and the figure's width, in its own units. */
const frame = (left, top, side, width) => ({ width: `${width / side * 100}%`, left: `${-left / side * 100}%`, top: `${-top / side * 100}%` });
const frames = {
  ship: frame(60, 20, 830, 905),
  register: frame(215, 375, 560, 1024),
  ranke: frame(190, 150, 620, 1024),
  flick: frame(180, -10, 540, 1000),
};

/** Page 1 of the closing screen. Register only writes it down: the numbers vary, so nobody reads them out. */
export default {
  name: 'ClosingLog',
  components: { AudioWaveform, FlickFigure, PipPortrait, SceneFigure, ToolPicture },
  inject: ['playtest'],
  data: () => ({ met: closing.met, frames, vestibule }),
  computed: {
    ui() { return closing.ui[this.playtest.lang]; },
    summary() { return closingSummary(this.playtest.session, this.playtest.save, closing.bells); },
    total() { return this.ui.ofTotal.replace('{found}', this.summary.found).replace('{total}', this.summary.total); },
    /** So many columns that the cells of any number of finds are about square, in areas of different proportions. */
    columns() {
      const columns = ratio => Math.ceil(Math.sqrt(this.summary.total * ratio));
      return { '--square': columns(1), '--broad': columns(1.6), '--flat': columns(2.8) };
    },
  },
  methods: {
    timesText,
    label({ id, found }) { return found ? this.playtest.text.items[id] : this.ui.missing; },
  },
};
</script>

<style scoped>
.log { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr); gap: 1.8em; }
section { display: flex; flex-direction: column; gap: .55em; min-width: 0; min-height: 0; }
h3 { flex: none; color: #b6f3e5; font-size: 1.12em; font-weight: 700; line-height: 1.2; }
.total { margin-left: .3em; color: #ffda92; font-variant-numeric: tabular-nums; }
.met { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); gap: .6em; }
.met li {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .45em; padding: .5em .7em; text-align: center;
  border: 1px solid #456b69; border-radius: .7em; background: #112931;
}
.met p { font-size: .92em; line-height: 1.25; text-wrap: balance; }
.met strong { display: block; color: #ffda92; font-size: 1.08em; }
.portrait {
  position: relative; flex: none; width: 4.6em; height: 4.6em; overflow: hidden; border-radius: 50%;
  border: 2px solid var(--speaker); background: radial-gradient(circle at 50% 40%, #3b6469, #0c212a);
}
.portrait > * { position: absolute; }
/* At rest, like Pip on a control. */
.portrait :deep(*) { animation: none !important; }
.portrait .pip-portrait { width: 88%; left: 6%; top: 17%; }
.portrait .lucide { inset: 20%; width: 60%; height: 60%; color: var(--speaker); }
/* Every cell shrinks with the area, whatever the number of finds. */
.shelf { flex: 1; min-height: 0; container-type: size; border: 1px solid #456b69; border-radius: .7em; background: #112931; }
.finds-made {
  height: 100%; display: grid; grid-template-columns: repeat(var(--broad), minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); gap: .35em; padding: .6em;
}
@container (max-aspect-ratio: 5/4) { .finds-made { grid-template-columns: repeat(var(--square), minmax(0, 1fr)); } }
@container (min-aspect-ratio: 2/1) { .finds-made { grid-template-columns: repeat(var(--flat), minmax(0, 1fr)); } }
.finds-made li { position: relative; min-width: 0; min-height: 0; }
.finds-made li > :is(img, svg) {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 .1em .12em #060d12);
}
/* Only the outline of a thing that is still out there. */
.finds-made .missing > :is(img, svg) { filter: brightness(0) invert(.13) sepia(.5) hue-rotate(130deg) drop-shadow(0 0 .8px #9fc4c0) drop-shadow(0 0 .8px #9fc4c0); opacity: .8; }
.odd { flex: none; display: grid; gap: .22em; line-height: 1.25; }
.odd > div { display: flex; align-items: baseline; gap: .5em; }
.odd > [data-count]::before { content: ''; order: 1; flex: 1; border-bottom: 1px dotted #6f9995; }
.odd dd { order: 2; color: #ffda92; font-weight: 700; }
/* Low windows: picture and words side by side. */
@media (max-height: 560px) {
  .met li { flex-direction: row; justify-content: flex-start; padding: .3em .6em; text-align: left; }
  .met p { text-wrap: wrap; }
  .portrait { width: 3.9em; height: 3.9em; }
}
</style>
