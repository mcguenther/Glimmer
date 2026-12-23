<template>
  <div v-if="started" class="grid gap-1" aria-live="polite">
    <div v-if="play === 'rooms'" class="flex gap-1.5" aria-hidden="true">
      <svg v-for="i in rooms" :key="i" class="spark h-5 w-5" :class="i <= done + 1 ? 'text-accent' : 'text-line'"><use href="#spark" /></svg>
    </div>
    <p class="text-sm text-muted">{{ label }}</p>
  </div>
</template>

<script>
import { missionProgress } from '../engine/missionProgress.js';
import { t } from '../i18n/index.js';

/** Progress of one mission from the save game in this browser; renders nothing before the first visit. */
export default {
  name: 'MissionProgress',
  props: { missionId: { type: String, required: true }, play: { type: String, default: 'rooms' }, rooms: { type: Number, required: true }, lang: { type: String, required: true } },
  data() {
    let progress = null;
    try { progress = missionProgress(window.localStorage, { id: this.missionId, play: this.play, rooms: this.rooms }); } catch { /* storage unavailable */ }
    return { progress };
  },
  computed: {
    started() { return Boolean(this.progress?.started); },
    done() { return this.progress?.done ?? 0; },
    label() {
      if (this.play === 'adventure') {
        return this.progress.finished ? t(this.lang, 'game.epilogue.title') : t(this.lang, 'home.findsCount', { n: Object.values(this.progress.found).flat().length });
      }
      return t(this.lang, 'mission.room', { n: Math.min(this.done + 1, this.rooms), total: this.rooms });
    },
  },
};
</script>
