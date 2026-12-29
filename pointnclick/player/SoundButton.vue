<template>
  <button type="button" class="sound" @click="toggle">{{ label }}</button>
</template>

<script>
import { sound } from './sound.js';

const TEXT = { en: ['Sound on', 'Sound off'], de: ['Ton an', 'Ton aus'] };

export default {
  name: 'PointClickSoundButton',
  props: { language: { type: String, default: 'en' } },
  data: () => ({ muted: sound.muted }),
  computed: {
    label() { return (TEXT[this.language] ?? TEXT.en)[this.muted ? 1 : 0]; },
  },
  methods: {
    toggle() {
      this.muted = !this.muted;
      sound.setMuted(this.muted);
    },
  },
};
</script>

<style scoped>
.sound { min-width: 44px; min-height: 44px; }
</style>
