<template>
  <form class="names" role="dialog" aria-modal="true" :aria-label="text.title" @submit.prevent="save" @keydown.esc="$emit('close')">
    <h2>{{ text.title }}</h2>
    <label v-for="({ label }, id) in names" :key="id">
      <span>{{ label[language] }}</span>
      <input v-model="typed[id]" type="text" maxlength="16" autocomplete="off" :placeholder="names[id][language]" :data-name="id">
    </label>
    <p>{{ text.note }}</p>
    <div>
      <button type="button" @click="$emit('close')">{{ text.cancel }}</button>
      <button type="submit" class="main">{{ text.save }}</button>
    </div>
  </form>
</template>

<script>
import { tidyName } from '../core/names.js';

const TEXT = {
  en: { title: 'Change names', note: 'An empty field brings the first name back. The names stay on this device.', cancel: 'Cancel', save: 'Save' },
  de: { title: 'Namen ändern', note: 'Ein leeres Feld bringt den ersten Namen zurück. Die Namen bleiben auf diesem Gerät.', cancel: 'Abbrechen', save: 'Speichern' },
};

export default {
  name: 'PointClickNames',
  props: {
    names: { type: Object, required: true },
    chosen: { type: Object, required: true },
    language: { type: String, required: true },
  },
  emits: ['close', 'save'],
  data() { return { typed: { ...this.chosen } }; },
  computed: { text() { return TEXT[this.language]; } },
  mounted() { this.$el.querySelector('input').focus(); },
  methods: {
    save() {
      this.$emit('save', Object.fromEntries(Object.keys(this.names).map((id) => [id, tidyName(this.typed[id])]).filter(([, name]) => name)));
    },
  },
};
</script>

<style scoped>
.names {
  box-sizing: border-box; display: grid; gap: 14px; width: min(440px, 100% - 28px); max-height: calc(100dvh - 28px); overflow-y: auto; padding: 24px;
  border-radius: 24px; background: #23262d; color: #fff; font-size: 17px;
}
h2, p { margin: 0; }
h2 { font-size: 22px; }
p { color: #b9bbc1; font-size: 15px; }
label { display: grid; gap: 6px; }
input { box-sizing: border-box; width: 100%; min-height: 48px; padding: 0 14px; border: 1px solid #fff5; border-radius: 14px; background: #14161a; color: #fff; font: inherit; font-size: 18px; }
div { display: flex; justify-content: flex-end; gap: 10px; }
button { min-height: 48px; padding: 0 20px; border: 1px solid #fff5; border-radius: 24px; background: #14161a; color: #fff; font: inherit; cursor: pointer; }
.main { border-color: #ffce6b; background: #ffce6b; color: #14161a; font-weight: 600; }
input:focus-visible, button:focus-visible { outline: 3px solid #ffce6b; outline-offset: 2px; }
</style>
