<template>
  <div class="notes" @click.self="$emit('close')">
    <section ref="box" role="dialog" tabindex="-1" :aria-label="text.title">
      <button type="button" class="close" @click="$emit('close')">{{ text.close }}</button>
      <div v-if="story.map" class="map" :style="{ aspectRatio: `${story.map.width} / ${story.map.height}` }">
        <img v-if="picture" :src="picture" alt="">
        <button
          v-for="({ at }, place) in places" :key="place" type="button" :style="{ left: `${at[0] / story.map.width * 100}%`, top: `${at[1] / story.map.height * 100}%` }"
          :class="{ here: place === state.place, wanted: tasks.some((task) => task.at === place) }" @click="$emit('travel', place)"
        >{{ texts.places[place].name[language] }}</button>
      </div>
      <h2>{{ text.title }}</h2>
      <ul>
        <li v-for="task in tasks" :key="task.id">
          <button type="button" :aria-expanded="open === task.id" @click="open = open === task.id ? null : task.id">{{ texts.tasks[task.id].name[language] }}</button>
          <p v-if="open === task.id">{{ texts.tasks[task.id].hint[language] }}</p>
          <template v-if="open === task.id"><p v-for="(more, i) in moreOf(task.id)" :key="i">{{ more[language] }}</p></template>
        </li>
        <li v-if="!tasks.length"><p>{{ text.nothing }}</p></li>
      </ul>
    </section>
  </div>
</template>

<script>
const TEXT = {
  en: { title: 'What is on', close: 'Close', nothing: 'Nothing for now. Just have a look round.' },
  de: { title: 'Was gerade ansteht', close: 'Schließen', nothing: 'Gerade nichts. Sieh dich einfach um.' },
};

/** The map to jump by and what there is to do. A task shows its hint only when it is opened. */
export default {
  name: 'PointClickNotes',
  props: {
    story: { type: Object, required: true },
    texts: { type: Object, required: true },
    rules: { type: Object, required: true },
    state: { type: Object, required: true },
    picture: { type: String, default: null },
    language: { type: String, required: true },
  },
  emits: ['close', 'travel'],
  data() { return { open: null }; },
  computed: {
    text() { return TEXT[this.language]; },
    tasks() {
      return Object.entries(this.story.tasks ?? {}).filter(([, { when }]) => this.rules.holds(this.state, when)).map(([id, { at }]) => ({ id, at }));
    },
    /** Places on the map that can be reached now. */
    places() { return Object.fromEntries(Object.entries(this.story.map.places).filter(([place]) => this.rules.route(this.state, place))); },
  },
  mounted() { this.$refs.box.focus(); },
  methods: {
    moreOf(id) { return (this.texts.tasks[id].more ?? []).filter(({ when }) => this.rules.holds(this.state, when)); },
  },
};
</script>

<style scoped>
.notes { position: absolute; inset: 0; z-index: 5; display: grid; place-items: center; padding: 16px; background: #0c0d10a6; }
section { box-sizing: border-box; position: relative; display: grid; gap: 14px; width: min(780px, 100%); max-height: 100%; overflow: auto; padding: 20px 24px 24px; border-radius: 22px; background: #f3e6c8; color: #2c2620; outline: 0; }
h2, p, ul { margin: 0; }
h2 { font-size: 21px; }
ul { display: grid; gap: 6px; padding: 0; list-style: none; }
button { min-height: 44px; border: 0; border-radius: 14px; background: #fffaf0; color: inherit; font: inherit; cursor: pointer; }
button:focus-visible { outline: 3px solid #b0561c; outline-offset: 2px; }
li button { width: 100%; padding: 6px 14px; text-align: left; }
li p { padding: 8px 14px; color: #5a4c3c; }
.close { justify-self: end; padding: 0 16px; }
.map { position: relative; width: 100%; border-radius: 14px; overflow: hidden; background: #26304a; }
.map img { width: 100%; height: 100%; object-fit: cover; }
.map button { position: absolute; transform: translate(-50%, -50%); padding: 0 12px; border-radius: 22px; font-size: 15px; box-shadow: 0 2px 6px #0006; }
.map .wanted { background: #ffce6b; }
.map .here { outline: 3px solid #b0561c; }
</style>
