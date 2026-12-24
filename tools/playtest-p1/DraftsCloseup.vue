<template>
  <!-- A click anywhere puts the papers down again. -->
  <dialog ref="dialog" class="drafts" aria-labelledby="drafts-title" @close="$emit('close')" @click="putDown">
    <h2 id="drafts-title">{{ drafts.title[lang] }}</h2>
    <ul>
      <li v-for="(sheet, index) in drafts.sheets" :key="index">
        <p><s>{{ sheet[lang] }}</s></p>
        <p v-if="index === drafts.sheets.length - 1" class="note">{{ drafts.note[lang] }}</p>
      </li>
    </ul>
    <button type="button" autofocus>{{ playtest.ui.close }}</button>
  </dialog>
</template>

<script>
/** What the ship wrote and crossed out: the sheets from the desk, all of them side by side. */
export default {
  name: 'DraftsCloseup',
  inject: ['playtest'],
  props: { drafts: { type: Object, required: true } },
  emits: ['close'],
  computed: {
    lang() { return this.playtest.lang; },
  },
  mounted() {
    this.opened = performance.now();
    this.$refs.dialog.showModal();
  },
  methods: {
    /** The second click of a double click on the desk must not close the papers unread. */
    putDown({ target }) {
      if (target.closest('button') || performance.now() - this.opened > 700) this.$refs.dialog.close();
    },
  },
};
</script>

<style scoped>
.drafts {
  margin: auto; width: min(94vw, 68rem); max-width: none; padding: 1rem 1.2rem 1.2rem; overflow: visible;
  color: #ffdd96; background: none; font-size: clamp(1rem, min(1.5vw, 2.6vh), 1.6rem);
}
.drafts::backdrop { background: #050d18d9; }
h2 { font-family: var(--theme-font-display); font-size: 1.4em; font-weight: 700; text-align: center; }
ul { position: relative; isolation: isolate; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.3em; margin-block: 1.4em 1.6em; }
/* A sheet of paper with faint lines, the way it lies on the desk. */
li {
  display: flex; flex-direction: column; gap: 1em; min-height: 15em; padding: 1.7em 1.3em 1.2em;
  color: #2c3357; border-radius: .15em; box-shadow: 0 .6em 1.8em #000a, inset 0 0 3em #b98b4a40;
  background: repeating-linear-gradient(transparent 0 calc(1.7em - 1px), #6d7fa533 calc(1.7em - 1px) 1.7em) 0 1.55em, #f6ecd6;
  font-family: "Fraunces Variable", Georgia, serif; font-style: italic; line-height: 1.7; overflow-wrap: break-word; hyphens: manual;
}
li:nth-child(1) { rotate: -2.2deg; }
li:nth-child(2) { rotate: 1.4deg; translate: 0 .5em; }
li:nth-child(3) { rotate: -.8deg; }
/* The one Pip asks about later lies face down under the others. */
ul::after {
  content: ""; position: absolute; inset: 1.6em -.9em -.8em auto; width: 28%; z-index: -1; rotate: 4deg; border-radius: .15em;
  background: #e2d3b4; box-shadow: 0 .4em 1.2em #0009;
}
s { text-decoration: line-through; text-decoration-color: #a2422fd9; text-decoration-thickness: .1em; }
.note { margin-top: auto; padding-left: .7em; border-left: .15em solid #a2422f; color: #8c2f1f; font-weight: 700; line-height: 1.35; rotate: -2deg; }
button {
  display: block; margin-inline: auto; min-height: 44px; padding: .5em 1.6em; font-size: 1rem; font-weight: 700; cursor: pointer;
  color: #fff0c6; background: #132d36; border: 1px solid #cba674; border-radius: 2em;
}
button:hover { background: #2e5459; }
button:focus-visible { outline: 2px solid #ffdc97; outline-offset: 2px; }
@media (prefers-reduced-motion: no-preference) {
  li { animation: unfold .45s ease-out both; }
  li:nth-child(2) { animation-delay: .1s; }
  li:nth-child(3) { animation-delay: .2s; }
}
@keyframes unfold { from { opacity: 0; transform: translateY(1.5em); } }
</style>
