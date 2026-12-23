<template>
  <dialog ref="dialog" class="box" aria-labelledby="receive-title" @close="$emit('close')" @click.self="$refs.dialog.close()">
    <form @submit.prevent="take(text)">
      <h2 id="receive-title">{{ ui('receiveTitle') }}</h2>
      <label for="save-link">{{ ui('link') }}</label>
      <input id="save-link" v-model="text" type="text" :placeholder="ui('linkHere')" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="link-problem" @input="failed = false" />
      <p v-if="failed" id="link-problem" role="alert">{{ ui('unreadable') }}</p>
      <div class="controls">
        <button type="submit" class="go">{{ ui('next') }}</button>
        <label class="file"><Upload aria-hidden="true" />{{ ui('open') }}<input type="file" accept=".txt,text/plain" class="sr-only" @change="open" /></label>
      </div>
      <button type="button" class="close" :aria-label="ui('close')" @click="$refs.dialog.close()"><X aria-hidden="true" /></button>
    </form>
  </dialog>
</template>

<script>
import { Upload, X } from 'lucide-vue-next';
import { t } from '../../../src/i18n/index.js';
import { findCode } from '../../../src/engine/saveCode.js';

/** Takes a save as link or file. `accept` checks it and closes this dialog. */
export default {
  name: 'ReceiveDialog',
  components: { Upload, X },
  props: { lang: { type: String, required: true }, accept: { type: Function, required: true } },
  emits: ['close'],
  data() { return { text: '', failed: false }; },
  mounted() { this.$refs.dialog.showModal(); },
  methods: {
    ui(key) { return t(this.lang, `saves.${key}`); },
    async take(text) {
      const code = findCode(text);
      this.failed = !code || !await this.accept(code);
    },
    async open({ target }) {
      const [file] = target.files;
      // Choosing the same file again must count as a new choice.
      target.value = '';
      if (file) await this.take(file.size < 100_000 ? await file.text() : '');
    },
  },
};
</script>

<style scoped>
.box {
  margin: auto; width: min(100% - 2rem, 31rem); padding: 1.6rem; border: 2px solid #bc965c; border-radius: 1rem;
  color: #fff6df; background: linear-gradient(#1b3943, #0d212b); box-shadow: 0 1.25rem 4rem #000a;
}
.box::backdrop { background: #04111bcc; }
form { position: relative; display: grid; gap: .8rem; }
h2 { padding-right: 3.5rem; font-family: var(--theme-font-display); font-size: 1.6rem; font-weight: 600; line-height: 1.15; color: #ffda92; }
form > label { font-weight: 700; }
#save-link { min-height: 50px; padding: .5rem .8rem; border: 1px solid #618d8b; border-radius: .6rem; background: #0a1a22; }
#save-link::placeholder { color: #b6d3d0; }
#link-problem { color: #ffc3a8; }
.controls { display: flex; flex-wrap: wrap; gap: .6rem; }
.controls > * { flex: 1 1 9rem; }
button, .file {
  display: flex; align-items: center; justify-content: center; gap: .5em; min-height: 46px; padding: .4rem .8rem;
  border: 1px solid #618d8b; border-radius: .6rem; background: #10232e; font-weight: 700; cursor: pointer;
}
button:hover, .file:hover { background: #30595f; }
.go { border-color: #fff2b0; background: linear-gradient(#ffe39a, #f2bd57); color: #2d2113; }
.go:hover { background: #ffe9b0; }
.close { position: absolute; right: -.7rem; top: -.7rem; width: 46px; padding: 0; }
:focus-visible, .file:focus-within { outline: 3px solid #ffdc97; outline-offset: 2px; }
svg { flex: none; width: 1.25em; height: 1.25em; }
</style>
