<template>
  <SceneDialogue v-if="shown" :key="playtest.conversation.key" :dialogue="playtest.conversation.dialogue"
    :anchors="sceneAnchors" @finish="playtest.finishConversation()" @close="playtest.endConversation()" />
</template>

<script>
import SceneDialogue from './SceneDialogue.vue';
import { anchors } from './dialogues.js';

/** Hosts the current conversation inside any room scene. Rooms need no dialogue code of their own. */
export default {
  name: 'RoomDialogue',
  components: { SceneDialogue },
  inject: { view: 'roomView', playtest: 'playtest' },
  data() { return { shown: false }; },
  computed: {
    /** The conversation belongs to this room. */
    active() {
      const conversation = this.playtest.conversation;
      return Boolean(this.view.ready && conversation && conversation.dialogue.scene === this.view.room.id);
    },
    /** Room anchors use scene pixels like room.json; the overlay works in percent of the scene. */
    sceneAnchors() {
      const { width, height } = this.view.room.scene;
      return Object.fromEntries(Object.entries(anchors[this.view.room.id] ?? {}).map(([name, { bbox: [x0, y0, x1, y1], aim }]) => [
        name, { box: [x0 / width * 100, y0 / height * 100, (x1 - x0 + 1) / width * 100, (y1 - y0 + 1) / height * 100], aim },
      ]));
    },
  },
  watch: {
    active: { immediate: true, handler: 'update' },
    'view.bubble': 'update',
    shown: 'holdScene',
  },
  beforeUnmount() { this.holdScene(false); },
  methods: {
    /**
     * A timed line that is already playing finishes first (with its follow-up) before the conversation
     * appears; lines that arrive later wait in the instrument bar until the conversation has ended.
     */
    update() {
      if (!this.active) this.shown = false;
      else if (!this.view.bubble) this.shown = true;
    },
    /** Keep keyboard focus and clicks out of the scene below while the conversation is open. */
    holdScene(shown) {
      if (shown) this.view.showToast('', 0);
      const scene = this.view.$refs.scene;
      if (scene) scene.inert = Boolean(shown);
    },
  },
};
</script>
