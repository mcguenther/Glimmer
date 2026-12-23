<template>
  <Playtest :page-lang="pageLang" :mission-title="missionTitle" />
</template>

<script>
import './adventure.css';
import Playtest from './Playtest.vue';

/** The adventure on the site. The preview mounts Playtest itself (main.js). */
export default {
  name: 'Adventure',
  components: { Playtest },
  props: { pageLang: { type: String, required: true }, missionTitle: { type: String, required: true } },
};
</script>
