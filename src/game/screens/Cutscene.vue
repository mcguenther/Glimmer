<template>
  <section class="absolute inset-0 overflow-hidden bg-bg">
    <img :src="game.asset(cutscene.background)" alt="" class="glimmer-kenburns pointer-events-none absolute inset-0 h-full w-full object-cover" draggable="false" />
    <StoryLines :line-ids="cutscene.lines" @done="$emit('done')" />
  </section>
</template>

<script>
import StoryLines from '../ui/StoryLines.vue';

/** Intro and epilogue: story lines over their own background picture. Lines around a search run in the room itself. */
export default {
  name: 'Cutscene',
  components: { StoryLines },
  inject: ['game'],
  props: { cutscene: { type: Object, required: true } },
  emits: ['done'],
};
</script>

<style>
@keyframes glimmer-kenburns-kf { from { transform: scale(1.04); } to { transform: scale(1.12) translate(-1%, -1%); } }
.glimmer-kenburns { animation: glimmer-kenburns-kf 30s ease-out forwards; filter: brightness(.8) saturate(.95); }
</style>
