<template>
  <div ref="list" class="replies" role="group">
    <button v-for="reply in replies" :key="reply.id" type="button" :class="{ said: reply.said }" :data-reply="reply.id" @click="$emit('choose', reply.id, $event)">
      {{ reply.label }}
    </button>
    <button type="button" class="bye" @click="$emit('bye', $event)">{{ goodbye }}</button>
  </div>
</template>

<script>
/** The replies on offer, goodbye last. Arrow keys move, number keys choose. */
export default {
  name: 'PointClickReplies',
  props: {
    replies: { type: Array, required: true },
    goodbye: { type: String, required: true },
    /** Whoever plays by keyboard starts on the first reply. */
    focus: Boolean,
  },
  emits: ['choose', 'bye'],
  mounted() {
    window.addEventListener('keydown', this.key);
    if (this.focus) this.$refs.list.querySelector('button').focus();
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.key);
  },
  methods: {
    key(event) {
      if (this.$el.closest('[inert]') || event.ctrlKey || event.metaKey || event.altKey) return;
      // A key held down must not choose one reply after another.
      if (event.repeat) { if (event.key === 'Enter') event.preventDefault(); return; }
      const buttons = [...this.$refs.list.querySelectorAll('button')];
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (step) {
        event.preventDefault();
        const at = buttons.indexOf(document.activeElement);
        const next = at < 0 ? Math.min(step, 0) : at + step;
        buttons.at(next % buttons.length).focus();
      } else buttons[Number(event.key) - 1]?.click();
    },
  },
};
</script>

<style scoped>
/* Five replies fit, a sixth peeks in to show that the list scrolls. */
.replies {
  position: absolute; left: 50%; bottom: max(14px, env(safe-area-inset-bottom)); transform: translateX(-50%);
  box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; width: min(620px, 100% - 28px); max-height: min(316px, 48%);
  padding: 8px; border-radius: 24px; background: #14161ab3; overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y;
}
button {
  flex: none; min-height: 48px; padding: 6px 20px; border: 1px solid #fff5; border-radius: 16px; background: #23262d;
  color: #fff; font: inherit; font-size: 18px; text-align: left; cursor: pointer;
}
button:hover { border-color: #ffce6b; }
button:focus-visible { outline: 3px solid #ffce6b; outline-offset: -3px; }
.said { color: #a9abb1; border-color: #fff2; }
.bye { color: #ffdf9e; }
</style>
