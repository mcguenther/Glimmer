<template>
  <section class="choice-dialogue" :aria-label="dialogue.speaker[lang]">
    <div class="speech" :class="{ 'has-replies': accepting }">
      <p v-if="response" class="spoken-choice">
        <strong>{{ labels.you }}</strong>
        <span>{{ response.label[lang] }}</span>
      </p>
      <p ref="line" class="spoken-line" tabindex="-1">
        <strong>{{ dialogue.speaker[lang] }}</strong>
        <span>{{ line[lang] }}</span>
      </p>
      <button v-if="response" type="button" class="next-line" @click="advance">
        {{ labels.continue }} <ChevronRight aria-hidden="true" />
      </button>
    </div>

    <ol v-if="accepting" class="choices" role="list" :aria-label="labels.replies">
      <li v-for="(choice, index) in node.choices" :key="index">
        <button type="button" :aria-keyshortcuts="String(index + 1)" @click="choose(index, $event)">
          <span class="choice-number">{{ index + 1 }}</span>
          <span>{{ choice.label[lang] }}</span>
        </button>
      </li>
    </ol>
    <slot v-else-if="!response" name="end" />
  </section>
</template>

<script>
import { ChevronRight } from 'lucide-vue-next';

export default {
  name: 'ChoiceDialogue',
  components: { ChevronRight },
  props: {
    dialogue: { type: Object, required: true },
    lang: { type: String, required: true },
    labels: { type: Object, required: true },
  },
  emits: ['finish'],
  data() {
    return { nodeId: this.dialogue.start, response: null };
  },
  computed: {
    node() { return this.dialogue.nodes[this.nodeId]; },
    line() { return this.response?.response ?? this.node.line; },
    accepting() { return !this.response && Boolean(this.node.choices?.length); },
  },
  mounted() {
    window.addEventListener('keydown', this.onKeydown);
    this.focusLine();
  },
  beforeUnmount() { window.removeEventListener('keydown', this.onKeydown); },
  methods: {
    focusLine() { this.$nextTick(() => this.$refs.line?.focus({ preventScroll: true })); },
    choose(index, event) {
      if (!this.accepting || event?.detail > 1) return;
      this.response = this.node.choices[index];
      this.focusLine();
    },
    advance() {
      if (!this.response) return;
      this.nodeId = this.response.next;
      this.response = null;
      if (!this.accepting) this.$emit('finish');
      this.focusLine();
    },
    onKeydown(event) {
      if (!this.accepting || event.defaultPrevented || event.repeat || event.isComposing
        || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
        || event.target?.closest?.('input, textarea, select, [contenteditable]') || !/^[1-9]$/.test(event.key)) return;

      const index = Number(event.key) - 1;
      if (!this.node.choices[index]) return;
      event.preventDefault();
      this.choose(index);
    },
  },
};
</script>

<style scoped>
.choice-dialogue {
  color: #fff3da;
  font-size: clamp(.9375rem, 1.65vw, 1.0625rem);
}
.speech {
  position: relative;
  padding: .65em .8em;
}
.speech.has-replies {
  min-height: 5.85em;
  border-bottom: 1px solid #9a7a5366;
}
.spoken-line { line-height: 1.38; outline: none; }
.spoken-line strong, .spoken-choice strong { display: block; margin-bottom: .18em; color: #f3cf86; }
.speech:has(.next-line) { padding-right: 8.3em; }
.next-line {
  position: absolute;
  top: .65em;
  right: .8em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .3em;
  min-height: 44px;
  padding: 0 .65em;
  border: 1px solid #b68b53;
  border-radius: .45em;
  background: #624624;
  color: #fff2cc;
  font-weight: 700;
  cursor: pointer;
}
.next-line svg { width: 1.1em; }
.next-line:hover { background: #795629; }
.choices { display: grid; gap: .2em; padding: .35em .4em; }
.choices button {
  display: grid;
  width: 100%;
  grid-template-columns: 1.7em 1fr;
  align-items: center;
  gap: .55em;
  min-height: 44px;
  padding: .25em .6em;
  text-align: left;
  line-height: 1.25;
  border: 1px solid #45696b;
  border-radius: .45em;
  background: #142e38;
  cursor: pointer;
}
.choices button:hover, .choices button:focus-visible { background: #254c51; border-color: #9dcac0; }
.choices button:active { background: #356369; }
.choice-number {
  display: grid;
  place-items: center;
  min-height: 1.55em;
  border: 1px solid #8e744d;
  border-radius: .33em;
  color: #ffde9e;
  font-weight: 750;
}
.spoken-choice {
  margin-bottom: 1em;
  padding-left: .75em;
  border-left: 2px solid #688f89;
  color: #b7d7d2;
}
.spoken-choice strong { color: inherit; }
button:focus-visible { outline: 2px solid #ffe2a0; outline-offset: -2px; }
</style>
