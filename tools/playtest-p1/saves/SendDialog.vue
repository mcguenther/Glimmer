<template>
  <dialog ref="dialog" class="paper" aria-labelledby="send-title" @close="$emit('close')" @click.self="$refs.dialog.close()">
    <div class="content">
      <svg class="code" :viewBox="`0 0 ${qr?.size ?? 1} ${qr?.size ?? 1}`" shape-rendering="crispEdges" role="img" :aria-label="ui('qr')"><path v-if="qr" :d="qr.path" /></svg>
      <div class="side">
        <h2 id="send-title">{{ ui('sendTitle') }}</h2>
        <p class="which">{{ label }}</p>
        <p>{{ ui('sendText') }}</p>
        <button type="button" :disabled="!link" @click="copy"><Link aria-hidden="true" />{{ ui('copy') }}</button>
        <a :href="file" :download="fileName"><Download aria-hidden="true" />{{ ui('file') }}</a>
        <p role="status" class="result">{{ result && ui(result) }}</p>
      </div>
      <button type="button" class="close" :aria-label="ui('close')" @click="$refs.dialog.close()"><X aria-hidden="true" /></button>
    </div>
  </dialog>
</template>

<script>
import { encode } from 'uqr';
import { Download, Link, X } from 'lucide-vue-next';
import { t } from '../../../src/i18n/index.js';
import { codeHash, encodeRun } from '../../../src/engine/saveCode.js';
import words from '../saveWords.json';

/** Black modules as one path, with the empty border a scanner needs. */
function qrPath(text) {
  const { data, size } = encode(text, { ecc: 'L', border: 4 });
  return { size, path: data.map((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('') };
}

/** One save as QR code, link and file. All three hold the same address of this page. */
export default {
  name: 'SendDialog',
  components: { Download, Link, X },
  props: { run: { type: String, required: true }, label: { type: String, required: true }, lang: { type: String, required: true } },
  emits: ['close'],
  data() { return { link: '', qr: null, result: '' }; },
  computed: {
    file() { return this.link ? `data:text/plain;charset=utf-8,${encodeURIComponent(this.link)}` : null; },
    fileName() { return `glimmer-${this.ui('title').toLowerCase()}-${new Date().toLocaleDateString('sv')}.txt`; },
  },
  async mounted() {
    this.$refs.dialog.showModal();
    // Volumes belong to the device, not to the save.
    const { settings, ...run } = JSON.parse(this.run);
    const { origin, pathname } = window.location;
    this.link = origin + pathname + codeHash(await encodeRun(run, words));
    this.qr = qrPath(this.link);
  },
  methods: {
    ui(key) { return t(this.lang, `saves.${key}`); },
    async copy() {
      try {
        await navigator.clipboard.writeText(this.link);
        this.result = 'copied';
      } catch { this.result = 'copyFailed'; }
    },
  },
};
</script>

<style scoped>
.paper {
  margin: auto; width: min(100% - 2rem, 54rem); padding: 0; border: 2px solid #bc965c; border-radius: 1rem;
  color: #2d2113; background: linear-gradient(#f8ecce, #ecd8ae); box-shadow: 0 1.25rem 4rem #000a;
}
.paper::backdrop { background: #04111bcc; }
.content {
  position: relative; display: grid; align-items: center; gap: clamp(1rem, 2.6vw, 2rem); padding: clamp(1rem, 2.6vw, 1.9rem);
  grid-template-columns: min(27.5rem, 54vw, calc(100dvh - 7rem)) minmax(0, 1fr);
}
.code { width: 100%; aspect-ratio: 1; border-radius: .5rem; background: #fffaf0; fill: #1c140b; }
.side { display: grid; gap: .8rem; }
h2 { padding-right: 3rem; font-family: var(--theme-font-display); font-size: 1.6rem; font-weight: 600; line-height: 1.15; text-wrap: balance; }
.which { font-weight: 700; }
.result { min-height: 1.5em; }
button, a {
  display: flex; align-items: center; justify-content: center; gap: .5em; min-height: 46px; padding: .4rem .8rem;
  border: 1px solid #b08a52; border-radius: .6rem; background: #fff8e6; font-weight: 700; cursor: pointer;
}
button:hover:enabled, a:hover { background: #fff; }
:focus-visible { outline: 3px solid #1f6a68; outline-offset: 2px; }
button svg, a svg { flex: none; width: 1.25em; height: 1.25em; }
.close { position: absolute; right: .9rem; top: .9rem; width: 46px; padding: 0; }
@media (max-width: 620px) { .content { grid-template-columns: minmax(0, 1fr); padding-top: 4.5rem; } }
</style>
