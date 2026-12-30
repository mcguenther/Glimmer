<template>
  <div ref="root" class="logic" :lang="language" tabindex="-1" @keydown.esc="embedded && $emit('close')">
    <div class="frame">
      <header>
        <h1>{{ ui.title }}</h1>
        <label v-if="stories.length > 1" class="select">{{ ui.story }}
          <select :value="index" @change="choose(Number($event.target.value))">
            <option v-for="(one, i) in stories" :key="one.id" :value="i">{{ one.name?.[language] ?? one.name }}</option>
          </select>
        </label>
        <div class="verdict" :class="summary.tone" role="status">
          <Icon :name="summary.tone === 'bad' ? 'error' : summary.tone" />
          <p><strong>{{ summary.title }}</strong> <span>{{ summary.text }}</span></p>
        </div>
        <button v-if="embedded" type="button" class="close" @click="$emit('close')"><Icon name="close" />{{ ui.close }}</button>
      </header>

      <main>
        <section ref="chart" class="chart" :aria-label="ui.chart">
          <div class="bar">
            <label class="switch"><input v-model="remarks" type="checkbox">{{ ui.remarks }}</label>
            <ul class="legend">
              <li class="required"><Icon name="required" />{{ ui.required }}</li>
              <li><Icon name="needed" />{{ ui.needed }}</li>
              <li><Icon name="optional" />{{ ui.optional }}</li>
              <li class="open"><Icon name="open" />{{ ui.open }}</li>
              <li class="done"><Icon name="done" />{{ ui.done }}</li>
              <li><svg class="line" viewBox="0 0 28 8"><path class="need" d="M0 4H28" /></svg>{{ ui.need }}</li>
              <li><svg class="line" viewBox="0 0 28 8"><path class="any" d="M0 4H28" /></svg>{{ ui.any }}</li>
              <li><svg class="line" viewBox="0 0 28 8"><path class="order" d="M0 4H28" /></svg>{{ ui.order }}</li>
            </ul>
          </div>
          <p v-if="!graph" class="empty">{{ ui.broken }}</p>
          <div v-else ref="scroll" class="scroll" :class="{ focused: finding }">
            <div class="sizer" :style="{ width: `${graph.width * scale}px`, height: `${graph.height * scale}px` }">
            <div class="canvas" :style="{ width: `${graph.width}px`, height: `${graph.height}px`, transform: `scale(${scale})` }">
              <svg :width="graph.width" :height="graph.height" aria-hidden="true">
                <defs>
                  <marker v-for="kind in ['need', 'order']" :id="`${uid}-${kind}`" :key="kind" :class="kind" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
                    <path d="M0 0L8 4L0 8z" />
                  </marker>
                </defs>
                <g v-for="edge in graph.edges" :key="`${edge.from} ${edge.to} ${edge.kind}`" :class="{ lit: isLit(edge) }">
                  <path :class="edge.kind" :d="edge.path" :marker-end="`url(#${uid}-${edge.kind === 'order' ? 'order' : 'need'})`" />
                  <text v-if="edge.kind === 'order'" :x="edge.mid[0]" :y="edge.mid[1] + 17">{{ ui.before }}</text>
                </g>
              </svg>
              <template v-for="node in graph.nodes" :key="node.id">
                <div v-if="node.kind !== 'step'" class="node terminal" :class="{ done: node.kind === 'end' && ended }" :style="place(node)">
                  <Icon v-if="node.kind === 'end' && ended" name="done" />{{ ui[node.kind] }}
                </div>
                <component
                  :is="marks[node.id].open ? 'button' : 'div'" v-else :type="marks[node.id].open ? 'button' : null"
                  class="node step" :class="marks[node.id]" :style="place(node)" :data-step="node.id" @click="marks[node.id].open && act(node.id)"
                >
                  <span v-if="marks[node.id].numbers" class="number">{{ marks[node.id].numbers }}</span>
                  <span v-if="marks[node.id].fault" class="fault"><Icon name="error" />{{ ui.error }}</span>
                  <strong>{{ names.step(node.id) }}</strong>
                  <span class="meta">
                    <span v-if="data.steps[node.id].at" class="where">{{ [data.steps[node.id].at].flat().map(names.place).join(', ') }}</span>
                    <span v-if="data.steps[node.id].do.with" class="chip">{{ [data.steps[node.id].do.with].flat().map(names.item).join(' / ') }}</span>
                  </span>
                  <span class="status">
                    <span :class="{ required: data.steps[node.id].required }"><Icon :name="kindOf(node.id)" />{{ ui[kindOf(node.id)] }}</span>
                    <span v-if="marks[node.id].open" class="open"><Icon name="open" />{{ ui.open }}</span>
                    <span v-else-if="marks[node.id].done" class="done"><Icon name="done" />{{ ui.done }}</span>
                  </span>
                </component>
              </template>
            </div>
            </div>
          </div>
        </section>

        <aside>
          <div class="tabs" role="tablist">
            <button type="button" role="tab" :aria-selected="tab === 'findings'" @click="tab = 'findings'">{{ ui.findings }} ({{ report.findings.length }})</button>
            <button type="button" role="tab" :aria-selected="tab === 'play'" :disabled="!graph" @click="tab = 'play'">{{ ui.play }}</button>
          </div>

          <div v-if="tab === 'findings'" class="panel">
            <p v-if="!report.findings.length" class="empty">{{ ui.none }}</p>
            <article v-for="(one, i) in report.findings" :key="i" class="card" :class="[one.level, { selected: selected === i }]">
              <button type="button" class="summary" :aria-expanded="selected === i" @click="select(i)">
                <span class="kind"><Icon :name="one.level === 'error' ? 'error' : 'unsure'" />{{ kinds[one.kind] }} · {{ ui[one.level] }}</span>
                <span>{{ say(one) }}</span>
              </button>
              <div v-if="selected === i && one.route" class="route">
                <h3>{{ ui.route }}</h3>
                <ol v-if="one.route.length">
                  <li v-for="(move, n) in one.route" :key="n">{{ names.move(move) }}<small v-if="withOf(move)"> · {{ names.item(withOf(move)) }}</small></li>
                </ol>
                <p v-else>{{ ui.atStart }}</p>
                <button type="button" class="primary" @click="replay(one)"><Icon name="open" />{{ ui.replay }}</button>
              </div>
            </article>
          </div>

          <div v-else class="panel">
            <p v-if="note" class="note">{{ ui[note] }}</p>
            <p v-if="ended" class="reached" role="status"><Icon name="good" />{{ ui.reached }}</p>
            <div class="controls">
              <button type="button" :disabled="history.length < 2" @click="undo">{{ ui.undo }}</button>
              <button type="button" @click="restart">{{ ui.restart }}</button>
              <button v-if="embedded && index === 0" type="button" class="primary" @click="jump">{{ ui.jump }}</button>
            </div>
            <dl>
              <dt>{{ ui.place }}</dt><dd>{{ names.place(current.place) }}</dd>
              <dt>{{ ui.inventory }}</dt>
              <dd>
                <span v-for="item in current.items" :key="item" class="chip">{{ names.item(item) }}</span>
                <span v-if="!current.items.length" class="muted">{{ ui.empty }}</span>
              </dd>
            </dl>
            <template v-for="group in choices" :key="group.title">
              <h3>{{ ui[group.title] }}</h3>
              <button v-for="choice in group.list" :key="choice.key" type="button" class="choice" :class="group.title" @click="choice.run">
                {{ choice.label }}<small v-if="choice.item"> · {{ names.item(choice.item) }}</small>
              </button>
            </template>
            <p v-if="!choices.length" class="muted">{{ ui.nothing }}</p>
            <h3>{{ ui.states }}</h3>
            <dl>
              <template v-for="(state, thing) in current.things" :key="thing">
                <dt>{{ names.thing(thing) }}</dt><dd>{{ names.state(thing, state) }}</dd>
              </template>
            </dl>
          </div>
        </aside>
      </main>
    </div>
  </div>
</template>

<script>
import { markRaw, toRaw } from 'vue';
import { checkStory } from '../core/checkStory.js';
import { createStory } from '../core/story.js';
import { chart, remarksOf } from './chart.js';
import Icon from './Icon.vue';
import { KINDS, UI, namer, sentence, verdict } from './words.js';

const copy = (state) => ({ place: state.place, things: { ...state.things }, items: [...state.items], done: [...state.done] });
/** Steps a finding is about. */
const stepsOf = ({ kind, subject, detail = {} }) => {
  if (kind === 'ambiguous') return detail.steps;
  if (kind === 'skipped' || kind === 'wrong-order') return [subject];
  return (kind === 'dead-end' || kind === 'unreachable') && detail.type === 'step' ? [subject] : [];
};
let views = 0;
const SMALLEST = 0.8;
/** A large story takes too long to check in full while somebody waits; `tools/check-story.mjs` does that. */
const QUICK = 10000;

export default {
  name: 'LogicView',
  components: { Icon },
  props: {
    stories: { type: Array, required: true },
    state: { type: Object, default: null },
    language: { type: String, default: 'de' },
    embedded: { type: Boolean, default: false },
  },
  emits: ['close', 'jump'],
  data() {
    views += 1;
    return { uid: `logic-${views}`, index: 0, remarks: false, tab: 'findings', selected: null, history: [], note: '', room: 0 };
  },
  computed: {
    ui() { return UI[this.language]; },
    kinds() { return KINDS[this.language]; },
    data() { return toRaw(this.stories[this.index].data); },
    /** Checking a large story takes a moment, so each is checked once. */
    report() {
      const { data } = this;
      if (!this.reports.has(data)) this.reports.set(data, markRaw(checkStory(data, { limit: QUICK })));
      return this.reports.get(data);
    },
    summary() { return verdict(this.report, this.language); },
    sound() { return !this.report.findings.some((finding) => finding.kind === 'broken-link'); },
    rules() { return this.sound ? createStory(this.data) : null; },
    names() { return namer(this.sound ? this.data : { steps: {} }, this.stories[this.index].texts, this.language); },
    finding() { return this.selected === null ? null : this.report.findings[this.selected]; },
    faults() { return new Set(this.report.findings.filter((finding) => finding.level === 'error').flatMap(stepsOf)); },
    quiet() { return this.sound ? remarksOf(this.data) : new Set(); },
    /** Remarks that a finding points at show even while the others are hidden. */
    keep() {
      const route = (this.finding?.route ?? []).map((move) => move.step);
      return [...this.faults, ...route].filter((id) => this.quiet.has(id)).sort().join(' ');
    },
    graph() { return this.sound ? markRaw(chart(this.data, { remarks: this.remarks, keep: this.keep.split(' ') })) : null; },
    /** A chart that is only a little too wide is drawn smaller instead of being cut off. */
    scale() {
      const fit = this.room / (this.graph?.width ?? 1);
      return fit < 1 && fit >= SMALLEST ? fit : 1;
    },
    current() { return this.history.at(-1); },
    ended() { return Boolean(this.current) && this.rules.isEnd(this.current); },
    open() { return this.current ? this.rules.actions(this.current) : []; },
    marks() {
      const about = this.finding ? stepsOf(this.finding) : [];
      const first = this.finding?.detail?.first;
      const open = new Set(this.open.map((action) => action.step));
      return Object.fromEntries(Object.keys(this.data.steps).map((id) => {
        const numbers = (this.finding?.route ?? []).flatMap((move, n) => (move.step === id ? [n + 1] : [])).join(', ');
        return [id, {
          open: open.has(id), done: Boolean(this.current?.done.includes(id)), fault: this.faults.has(id),
          required: Boolean(this.data.steps[id].required), numbers, lit: Boolean(numbers) || id === first, about: about.includes(id),
        }];
      }));
    },
    choices() {
      if (!this.current) return [];
      const choice = ({ step, do: action }) => ({ key: step, label: this.names.step(step), item: action.with, run: () => this.act(step) });
      return [
        { title: 'actions', list: this.open.filter(({ step }) => !this.quiet.has(step)).map(choice) },
        { title: 'ways', list: this.rules.exits(this.current).map((to) => ({ key: to, label: this.names.way(to), run: () => this.walk(to) })) },
        { title: 'looks', list: this.open.filter(({ step }) => this.quiet.has(step)).map(choice) },
      ].filter((group) => group.list.length);
    },
  },
  watch: {
    state() { if (this.index === 0) this.reset(); },
  },
  created() {
    this.reports = new WeakMap();
    this.reset();
  },
  mounted() {
    if (this.embedded) this.$refs.root.focus();
    this.observer = new ResizeObserver(([entry]) => { this.room = entry.contentRect.width; });
    this.observer.observe(this.$refs.chart);
    this.$nextTick(this.home);
  },
  beforeUnmount() {
    this.observer.disconnect();
  },
  methods: {
    say(finding) { return sentence(finding, this.names, this.language); },
    withOf(move) { return [this.data.steps[move.step]?.do?.with].flat()[0]; },
    kindOf(id) {
      if (this.data.steps[id].required) return 'required';
      return this.report.needed.includes(id) ? 'needed' : 'optional';
    },
    place: ({ x, y, w, h }) => ({ left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` }),
    isLit({ from, to }) {
      const lit = (id) => this.marks[id]?.lit || this.marks[id]?.about;
      return Boolean(this.finding) && (from === 'start' || lit(from)) && Boolean(lit(to));
    },
    reset() {
      const given = this.index === 0 ? this.state : null;
      const state = this.rules && (given ? copy(given) : this.rules.start());
      this.history = state ? [state] : [];
      this.note = given ? 'fromGame' : '';
    },
    choose(index) {
      this.index = index;
      this.selected = null;
      this.tab = 'findings';
      this.reset();
      this.$nextTick(this.home);
    },
    /** A tall chart opens with its start in sight. */
    home() {
      const box = this.$refs.scroll;
      const start = this.graph?.nodes.find((node) => node.id === 'start');
      if (box && start) box.scrollTo(0, (start.y + start.h / 2) * this.scale - box.clientHeight / 2);
    },
    select(i) {
      this.selected = this.selected === i ? null : i;
      this.$nextTick(() => {
        this.reveal();
        this.$refs.root.querySelector('.card.selected')?.scrollIntoView({ block: 'nearest' });
      });
    },
    /** Scrolls the chart, and only the chart, to the step the finding is about. */
    reveal() {
      const box = this.$refs.scroll;
      const id = this.finding && stepsOf(this.finding)[0];
      const node = this.graph?.nodes.find((one) => one.id === id);
      if (!box || !node) return;
      const centre = (at, size, room) => at * this.scale + (size * this.scale - room) / 2;
      box.scrollTo({ left: centre(node.x, node.w, box.clientWidth), top: centre(node.y, node.h, box.clientHeight), behavior: 'smooth' });
    },
    push(state) {
      if (!state) return;
      this.history.push(state);
      this.note = '';
    },
    act(id) {
      const { do: action } = this.open.find(({ step }) => step === id) ?? {};
      this.push(action && this.rules.perform(this.current, action)?.state);
      this.tab = 'play';
    },
    walk(to) { this.push(this.rules.go(this.current, to)); },
    undo() {
      this.history.pop();
      this.note = '';
    },
    restart() {
      this.history = [this.rules.start()];
      this.note = '';
    },
    replay({ route }) {
      this.restart();
      for (const move of route) {
        if (move.go === undefined) this.act(move.step);
        else this.walk(move.go);
      }
      this.tab = 'play';
      this.note = 'replayed';
    },
    jump() { this.$emit('jump', copy(this.current)); },
  },
};
</script>

<style scoped>
.logic {
  --back: #14161a; --card: #1d2127; --raised: #262b33; --line: #39404b; --text: #e9e7e2; --muted: #a2a8b2;
  --accent: #f0a94b; --done: #86c596; --bad: #f47c6c; --order: #8fb8de;
  container-type: size;
  width: 100%;
  height: 100%;
  overflow: auto;
  background: var(--back);
  color: var(--text);
  font: 15px/1.4 system-ui, sans-serif;
  text-align: left;
  cursor: auto;
}
.frame { display: flex; flex-direction: column; gap: 12px; box-sizing: border-box; height: 100cqh; padding: 14px 16px; }
h1 { margin: 0; font-size: 19px; }
h3 { margin: 16px 0 6px; font-size: 13px; font-weight: 600; color: var(--muted); }
p { margin: 0; }
button, select { box-sizing: border-box; min-height: 44px; padding: 0 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--raised); color: inherit; font: inherit; cursor: pointer; }
button:hover:not(:disabled) { border-color: var(--muted); }
button:disabled { opacity: 0.45; cursor: default; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.logic:focus { outline: none; }
.primary { display: inline-flex; align-items: center; justify-content: center; gap: 8px; border-color: var(--accent); background: var(--accent); color: #1b1408; font-weight: 600; }
.muted, .empty, small { color: var(--muted); }
.empty { padding: 12px; }

header { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; }
.select { display: flex; align-items: center; gap: 8px; color: var(--muted); }
.select select { color: var(--text); }
.verdict { display: flex; flex: 1; min-width: 300px; align-items: center; gap: 12px; padding: 10px 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); }
.verdict > .icon { font-size: 26px; }
.verdict strong { font-size: 16px; margin-right: 8px; }
.verdict span { color: var(--muted); }
.verdict.good { border-color: var(--done); }
.verdict.good > .icon { color: var(--done); }
.verdict.bad { border-color: var(--bad); }
.verdict.bad > .icon { color: var(--bad); }
.verdict.unsure { border-color: var(--accent); border-style: dashed; }
.verdict.unsure > .icon { color: var(--accent); }
.close { display: inline-flex; align-items: center; gap: 8px; }

main { display: flex; flex: 1; gap: 12px; min-height: 0; }
.chart, aside { display: flex; flex-direction: column; min-height: 0; border-radius: 12px; background: var(--card); }
.chart { flex: 1; min-width: 0; }
aside { width: 312px; flex: none; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0 20px; padding: 2px 14px; border-bottom: 1px solid var(--line); font-size: 13px; }
.switch { display: flex; align-items: center; gap: 8px; min-height: 44px; cursor: pointer; }
.switch input { width: 18px; height: 18px; accent-color: var(--accent); }
.legend { display: flex; flex-wrap: wrap; gap: 2px 14px; margin: 0; padding: 4px 0; list-style: none; color: var(--muted); }
.legend li { display: flex; align-items: center; gap: 5px; }
.legend .line { width: 28px; height: 8px; }
.legend .required { color: #e8cf94; }
.legend .open { color: var(--accent); }
.legend .done { color: var(--done); }

.scroll { flex: 1; min-height: 0; overflow: auto; }
.sizer { margin: 0 auto; }
.canvas { position: relative; transform-origin: 0 0; }
.canvas > svg { position: absolute; left: 0; top: 0; }
path.need, path.any, path.order { fill: none; stroke: #707988; stroke-width: 2; }
path.any { stroke-dasharray: 6 5; }
path.order { stroke: var(--order); stroke-width: 1.5; stroke-dasharray: 2 4; }
marker.need path { fill: #8d96a5; }
marker.order path { fill: var(--order); }
text { fill: var(--order); font-size: 12px; text-anchor: middle; paint-order: stroke; stroke: var(--card); stroke-width: 4px; }
.focused g:not(.lit) { opacity: 0.25; }
.focused g.lit path.need, .focused g.lit path.any { stroke: var(--text); }

.node { position: absolute; display: flex; flex-direction: column; justify-content: center; gap: 4px; box-sizing: border-box; min-height: 0; margin: 0; padding: 8px 9px; border: 2px solid var(--line); border-radius: 12px; background: var(--raised); text-align: left; line-height: 1.25; }
.node strong { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; font-weight: 600; }
.node.required { border-color: #b59a5f; }
.node.done { border-color: #5d8f6b; background: #1f2a26; }
button.node.open { border-color: var(--accent); box-shadow: 0 0 0 2px #f0a94b55; }
.node.fault { border-color: var(--bad); border-style: dashed; }
.focused .node.step:not(.lit, .about) { opacity: 0.35; }
.focused .node.about { outline: 3px solid var(--bad); outline-offset: 3px; }
.node:not(.terminal):not(button) { cursor: default; }
.terminal { flex-direction: row; align-items: center; justify-content: center; gap: 8px; border-radius: 28px; font-weight: 700; }
.meta, .status { display: flex; align-items: center; gap: 8px; overflow: hidden; white-space: nowrap; font-size: 13px; color: var(--muted); }
.where { flex: 0 1 auto; min-width: 52px; overflow: hidden; text-overflow: ellipsis; }
.chip { display: inline-block; overflow: hidden; padding: 0 8px; border: 1px solid #6d7686; border-radius: 9px; color: var(--text); text-overflow: ellipsis; white-space: nowrap; }
.meta .chip { min-width: 0; padding: 0 6px; font-size: 12px; }
.status { gap: 8px; }
.status > span { display: flex; align-items: center; gap: 4px; }
.status .required { color: #e8cf94; }
.status .open { color: var(--accent); font-weight: 600; }
.status .done { color: var(--done); }
.number, .fault:not(.node) { position: absolute; top: -11px; display: flex; align-items: center; gap: 4px; height: 20px; padding: 0 7px; border-radius: 10px; font-size: 12px; font-weight: 700; }
.number { left: 8px; min-width: 20px; box-sizing: border-box; justify-content: center; background: var(--text); color: var(--back); }
.fault:not(.node) { right: 8px; background: var(--bad); color: #2a0d09; }

.tabs { display: flex; gap: 6px; padding: 8px 8px 0; }
.tabs button { flex: 1; padding: 0 8px; }
.tabs button[aria-selected='true'] { border-color: var(--text); background: var(--text); color: var(--back); font-weight: 600; }
.panel { flex: 1; min-height: 0; overflow: auto; padding: 10px 10px 16px; }
.card { margin-bottom: 8px; border: 1px solid var(--line); border-radius: 12px; }
.card.error { border-left: 4px solid var(--bad); }
.card.hint { border-left: 4px solid var(--order); }
.card.selected { border-color: var(--text); }
.card .summary { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; width: 100%; padding: 10px 12px; border: 0; background: none; text-align: left; }
.kind { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; }
.error .kind { color: var(--bad); }
.hint .kind { color: var(--order); }
.route { padding: 0 12px 12px; }
.route h3 { margin-top: 4px; }
ol { margin: 0 0 12px; padding-left: 24px; }
li small { white-space: nowrap; }
.route .primary { width: 100%; }
.controls { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.controls button { flex: 1; }
.controls .primary { flex-basis: 100%; }
.note { margin-bottom: 8px; color: var(--muted); }
.reached { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding: 10px 12px; border: 1px solid var(--done); border-radius: 10px; color: var(--done); font-weight: 600; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 14px; margin: 0; }
dt { color: var(--muted); }
dd { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; }
.choice { display: block; width: 100%; margin-bottom: 6px; padding: 8px 14px; text-align: left; }
.choice.actions { border-color: var(--accent); }
.choice.looks { background: none; }

@container (max-width: 940px) {
  .frame { height: auto; }
  main { flex-direction: column; }
  .chart { flex: none; max-height: 70cqh; }
  .scroll { flex: 0 1 auto; }
  aside { width: auto; }
  .panel { overflow: visible; }
}
</style>
