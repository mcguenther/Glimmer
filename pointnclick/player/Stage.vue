<template>
  <div ref="root" class="stage">
    <div ref="world" class="world" :style="{ width: `${scene.width}px`, height: `${scene.height}px` }">
      <img class="background" :src="pictures[scene.background]" alt="" draggable="false">
      <template v-for="piece in pieces" :key="piece.id">
        <div v-if="puppets[piece.id]" class="piece" :class="{ swaying: sways[piece.id], appearing: piece.appear }" :style="pieceStyle(piece)">
          <div class="figure" :style="{ transform: puppets[piece.id].transform }">
            <Puppet :figure="puppets[piece.id].figure" :view="puppets[piece.id].view" :talking="speaker === piece.id || speaker === puppets[piece.id].figure.id" :gesture="gestures[puppets[piece.id].figure.id]" />
          </div>
        </div>
        <img v-else :ref="`piece-${piece.id}`" class="piece" :class="{ swaying: sways[piece.id], appearing: piece.appear }" :src="pictures[piece.src]" :style="pieceStyle(piece)" alt="" draggable="false">
      </template>
      <template v-for="sign in signs" :key="sign.id">
        <div v-if="sign.written" class="sign" :style="{ ...signStyle(sign), height: `${sign.height}px` }"><Handwriting :text="saysOf(sign)" :writing="sign.written === 'now' && !instant" /></div>
        <p v-else class="sign" :style="signStyle(sign)">{{ saysOf(sign) }}</p>
      </template>
      <Effects :lights="lights" :particles="particles" />
      <div ref="ring" class="ring" />
      <div v-show="!scene.closeup" ref="figure" class="figure">
        <Puppet v-if="figures.hero" ref="hero" :figure="figures.hero" :talking="speaker === ''" :gesture="gestures[figures.hero.id]" shadow @step="footfall" />
        <Mannequin v-else ref="hero" @step="footfall" />
      </div>
      <svg v-show="overlay" class="overlay" :width="scene.width" :height="scene.height">
        <polygon v-if="scene.floor" class="floor" :points="points(scene.floor)" />
        <template v-for="piece in pieces" :key="piece.id">
          <polygon v-if="piece.footprint" class="clearance" :points="points(blockedBy(piece.footprint, scene.depth))" />
          <polygon v-if="piece.footprint" class="footprint" :points="points(piece.footprint)" />
        </template>
        <polyline ref="path" class="path" />
      </svg>
      <!-- Things pinned to the scene; `.pinned` keeps them at their size on screen. -->
      <slot />
    </div>
  </div>
</template>

<script>
import { aim, aimAtBoth, follow, sameShot, viewOf } from '../core/camera.js';
import { blockedBy, walkAreaOf } from '../core/checkScene.js';
import { lightAt, lightFilter } from '../core/light.js';
import { layerAmong, pieceLayer } from '../core/order.js';
import { scaleAt } from '../core/perspective.js';
import { holds } from '../core/story.js';
import { insideShape } from '../core/walkArea.js';
import { advance, createWalker, isWalking, walkTo } from '../core/walker.js';
import Effects from './Effects.vue';
import Handwriting from './Handwriting.vue';
import Mannequin from './Mannequin.vue';
import Puppet from './Puppet.vue';
import { sound } from './sound.js';

const MAX_FRAME_MS = 100;
/** Width of the target ring at full size. */
const RING = 90;
/** What a figure covers at full size: half its width and its height. */
const FIGURE = [90, 430];

export default {
  name: 'PointClickStage',
  components: { Effects, Handwriting, Mannequin, Puppet },
  props: {
    scene: { type: Object, required: true },
    pictures: { type: Object, required: true },
    /** State of the story; it decides which pieces and hotspots there are. */
    state: { type: Object, required: true },
    /** Where the figure appears: `{ at, facing }`. */
    entry: { type: Object, default: undefined },
    overlay: Boolean,
    /** What the signs in the scene say. */
    words: { type: Object, default: () => ({}) },
    language: { type: String, default: 'de' },
    /** Whom the figure is talking to: the camera comes nearer and shows both. */
    talking: { type: String, default: null },
    /** Who is speaking now; empty for the player's figure, null for nobody. */
    speaker: { type: String, default: null },
    /** Poses that figures hold for the moment, by the figure's id. */
    gestures: { type: Object, default: () => ({}) },
    /** Figures in moving pieces, as `castOf` sorts them. */
    figures: { type: Object, default: () => ({ hero: null, people: {} }) },
  },
  /** `settle`: the figure has arrived where it was sent, or was there already. */
  emits: ['settle'],
  computed: {
    pieces() { return this.scene.pieces.filter((piece) => holds(this.state, piece.when)); },
    /** Pieces that are figures in moving pieces, laid into the box of the fixed picture they replace. */
    puppets() {
      return Object.fromEntries(this.pieces.flatMap(({ id, src, box: [left, , right] }) => {
        const cast = this.figures.people[src] ?? this.figures.people[`${this.state.place}/${src}`];
        if (!cast) return [];
        const [x, y, end] = cast.frame;
        const size = (right - left) / (end - x);
        return [[id, { ...cast, transform: `translate(${-x * size}px, ${-y * size}px) scale(${size})` }]];
      }));
    },
    signs() { return (this.scene.signs ?? []).filter((sign) => holds(this.state, sign.when)); },
    area() { return walkAreaOf({ ...this.scene, pieces: this.pieces }); },
    /** What can be clicked now, topmost first. */
    targets() {
      return [...this.scene.hotspots ?? [], ...this.scene.exits ?? []].filter((spot) => holds(this.state, spot.when)).reverse();
    },
    lights() { return this.current('light'); },
    particles() { return this.current('particles'); },
    figureLight() { return this.current('figureLight'); },
    sways() { return Object.fromEntries(this.current('sway').map((sway) => [sway.piece, sway])); },
    /** Glows and swarms with a baseline; a figure nearer than that is drawn over them. */
    backdrops() {
      return [...this.lights, ...this.particles].filter(({ baseline }) => baseline !== undefined)
        .map(({ baseline }) => ({ baseline, box: [0, 0, this.scene.width, this.scene.height] }));
    },
    ticks() { return Boolean(this.scene.tick) && holds(this.state, this.scene.tick.when); },
  },
  watch: {
    pieces(now, before) { this.$nextTick(() => { this.draw(); this.sweep(now.filter((piece) => !before.includes(piece))); }); },
    overlay(on) { if (on) this.drawPath(); },
    figureLight() { this.draw(); },
    ticks() { this.listen(); },
    talking() {
      if (this.instant) this.cut();
      else this.animate();
    },
  },
  created() {
    // Per-frame state stays outside Vue's reactivity.
    this.instant = new URLSearchParams(window.location.search).has('instant');
    const { width, height } = this.scene;
    this.walker = createWalker(this.entry?.at ?? [width / 2, height], this.entry?.facing ?? 'toward');
    this.view = null;
    this.window = null;
    this.camera = { close: 1, x: this.walker.x, y: this.walker.y };
    /** Where the camera of a close-up looks, and the ride that takes it there. */
    this.focus = this.scene.view ? { close: this.scene.view.close, x: this.scene.view.at[0], y: this.scene.view.at[1] } : { close: 1, x: width / 2, y: height / 2 };
    this.ride = null;
    // Coming nearer and backing off can make people dizzy.
    this.steady = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.frameId = 0;
    this.last = null;
  },
  mounted() {
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.$refs.root);
    this.resize();
    this.sweep(this.pieces);
    document.addEventListener('visibilitychange', this.rest);
    this.rest();
    this.listen();
  },
  beforeUnmount() {
    this.observer.disconnect();
    document.removeEventListener('visibilitychange', this.rest);
    cancelAnimationFrame(this.frameId);
  },
  methods: {
    blockedBy,
    saysOf(sign) { return this.words[sign.text ?? sign.id]?.[this.language]; },
    /** Turns that a piece makes once, when it appears: a beam of light that searches, goes too far and comes back. */
    sweep(pieces) {
      for (const { piece, pivot, turns } of this.current('turn')) {
        const { box } = pieces.find(({ id }) => id === piece) ?? {};
        if (!box) continue;
        const element = [this.$refs[`piece-${piece}`]].flat()[0];
        const lasts = turns.at(-1)[0];
        element.style.transformOrigin = `${pivot[0] - box[0]}px ${pivot[1] - box[1]}px`;
        element.animate(turns.map(([ms, angle]) => ({ offset: ms / lasts, rotate: `${angle}deg`, easing: 'ease-in-out' })), { duration: this.instant || this.steady ? 0 : lasts, fill: 'both' });
      }
    },
    current(kind) { return (this.scene.effects?.[kind] ?? []).filter((effect) => holds(this.state, effect.when)); },
    signStyle: ({ at: [x, y], width, size, angle = 0, color, font, baseline }) => ({
      left: `${x - width / 2}px`, top: `${y}px`, width: `${width}px`, fontSize: `${size}px`, fontFamily: font, color,
      zIndex: pieceLayer({ baseline }) + 1, transform: `translateY(-50%) rotate(${angle}deg)`,
    }),
    pieceStyle({ id, box: [left, top, right, bottom], baseline, flip, blend, appear }) {
      const style = { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px`, zIndex: pieceLayer({ baseline }), scale: flip ? '-1 1' : null, mixBlendMode: blend, '--appear': appear && `${appear}ms` };
      const sway = this.sways[id];
      if (!sway) return style;
      const [x, y] = sway.pivot;
      return { ...style, transformOrigin: `${x - left}px ${y - top}px`, '--angle': `${sway.angle}deg`, '--period': `${sway.period}s` };
    },
    /** Nothing moves while nobody looks. */
    rest() { this.$refs.world.classList.toggle('paused', document.hidden); },
    listen() { sound.ambience(this.scene.ambience, { tick: this.ticks }); },
    footfall({ running }) {
      const { x, y } = this.walker;
      sound.footstep(this.scene.floorSound, {
        size: scaleAt(this.scene.depth, y), running, pan: this.view ? ((x - this.view.left) / this.view.width - .5) * 1.2 : 0,
      });
    },
    /** Puts the figure where its walk ends. */
    finish() {
      this.walker = advance(this.walker, this.scene.depth, 1e6);
      this.draw();
    },
    points: (list) => list.map((point) => point.join(',')).join(' '),
    resize() {
      const { clientWidth, clientHeight } = this.$refs.root;
      if (!clientWidth || !clientHeight) return;
      this.window = [clientWidth, clientHeight];
      this.cut();
    },
    /** Where the camera would like to be when the figure is at `point`. */
    shot([x, y] = [this.walker.x, this.walker.y]) {
      if (this.scene.closeup) return this.focus;
      const scene = this.steady ? { ...this.scene, zoom: null } : this.scene;
      const figure = { x, y, head: this.headAt(x, y) };
      const other = !this.steady && !isWalking(this.walker) && this.talking && this.targets.find(({ target }) => target === this.talking);
      if (!other) return aim(this.camera, figure, this.window, scene);
      const xs = other.shape.map((point) => point[0]);
      return aimAtBoth(figure, { x: (Math.min(...xs) + Math.max(...xs)) / 2, head: Math.min(...other.shape.map((point) => point[1])) }, this.window, scene);
    },
    /** Takes the camera of a close-up somewhere else, evenly and in `ms`. */
    film({ at: [x, y], close = 1, ms }) {
      this.focus = { close, x, y };
      if (this.instant || this.steady) { this.cut(); return; }
      this.ride = { from: this.camera, ms, gone: 0 };
      this.animate();
    },
    /** The camera of the ride, `ms` later. */
    along(ms) {
      const { ride, focus } = this;
      ride.gone = Math.min(ride.ms, ride.gone + ms);
      const share = (1 - Math.cos(Math.PI * ride.gone / ride.ms)) / 2;
      if (ride.gone === ride.ms) this.ride = null;
      return Object.fromEntries(Object.keys(focus).map((key) => [key, ride.from[key] + (focus[key] - ride.from[key]) * share]));
    },
    /** Puts the camera where it wants to be at once. */
    cut() {
      this.ride = null;
      this.camera = this.shot();
      this.draw();
    },
    /** The point of the scene under a point of the window. */
    toScene({ clientX, clientY }) {
      const bounds = this.$refs.root.getBoundingClientRect();
      return [(clientX - bounds.left) / this.view.zoom + this.view.left, (clientY - bounds.top) / this.view.zoom + this.view.top];
    },
    targetAt(event) {
      const point = this.toScene(event);
      return this.targets.find(({ shape }) => insideShape(shape, point)) ?? null;
    },
    /**
     * Moves a point so that something `width` pixels wide standing on it stays in the picture once the camera rests, and
     * at least `room` pixels below the upper edge.
     */
    keepVisible([x, y], width, room) {
      const { zoom, left, top, width: across } = viewOf(this.shot(this.walker.path.at(-1)), this.window, this.scene);
      const half = width / 2 / zoom;
      return [Math.min(left + across - half, Math.max(left + half, x)), Math.max(y, top + room / zoom)];
    },
    headAt(x, y) { return this.scene.closeup ? this.scene.height - 90 : y - FIGURE[1] * scaleAt(this.scene.depth, y); },
    /** The point above the figure's head. In a close-up `voice` says where the player's figure is heard. */
    head() {
      if (this.scene.voice) return this.scene.voice;
      const { x, y } = this.walker;
      return [x, this.headAt(x, y)];
    },
    walk(point, run = false) {
      if (this.scene.closeup) { this.$emit('settle'); return; }
      this.walker = walkTo(this.walker, this.area, point, run);
      if (!isWalking(this.walker)) { this.$emit('settle'); return; }
      if (this.instant) {
        this.walker = advance(this.walker, this.scene.depth, 1e6);
        this.cut();
        this.$emit('settle');
      } else this.animate();
    },
    /** Shows where the figure is going. */
    mark() { if (!this.scene.closeup) this.showRing(this.walker.path.at(-1) ?? [this.walker.x, this.walker.y]); },
    stop() { this.walker = { ...this.walker, path: [] }; },
    turn(facing) {
      this.walker = { ...this.walker, facing };
      this.draw();
    },
    animate() {
      if (this.frameId) return;
      this.last = null;
      this.frameId = requestAnimationFrame(this.frame);
    },
    frame(now) {
      const ms = this.last === null ? 16 : Math.min(now - this.last, MAX_FRAME_MS);
      this.last = now;
      const wasWalking = isWalking(this.walker);
      this.walker = advance(this.walker, this.scene.depth, ms);
      const { close } = this.camera;
      this.camera = this.ride ? this.along(ms) : follow(this.camera, this.shot(), ms);
      // While the size changes, the browser scales what it has painted; at rest it paints everything sharp.
      this.$refs.world.classList.toggle('zooming', this.camera.close !== close);
      const blending = this.draw();
      const moving = isWalking(this.walker) || this.ride || !sameShot(this.camera, this.shot()) || this.camera.close !== close;
      this.frameId = moving || blending ? requestAnimationFrame(this.frame) : 0;
      if (wasWalking && !isWalking(this.walker)) this.$emit('settle');
    },
    /** Writes the current state to the page. True while the figure still blends into standing. */
    draw() {
      if (!this.window) return false;
      const { walker, scene } = this;
      const zoomed = this.view?.zoom;
      const view = viewOf(this.camera, this.window, scene);
      this.view = view;
      const { x, y, facing, travelled, running } = walker;
      const walking = isWalking(walker);
      if (view.zoom !== zoomed) this.$refs.world.style.setProperty('--unzoom', 1 / view.zoom);
      this.$refs.world.style.transform = `scale(${view.zoom}) translate3d(${-view.left}px, ${-view.top}px, 0)`;
      if (scene.closeup) { this.report({ walking: false }); return false; }
      const figure = this.$refs.figure.style;
      const scale = scaleAt(scene.depth, y);
      figure.transform = `translate(${x}px, ${y}px) scale(${scale})`;
      figure.zIndex = this.layerAt(x, y, ...FIGURE.map((size) => size * scale));
      figure.filter = lightFilter(lightAt(this.figureLight, [x, y]));
      if (this.overlay) this.drawPath();
      this.report({ walking, running: walking && running, x: Math.round(x), y: Math.round(y), facing, camera: Math.round(view.left), zoom: this.camera.close.toFixed(2) });
      return this.$refs.hero.pose({ facing, travelled, walking, running });
    },
    layerAt(x, y, halfWidth, height) {
      const behind = this.backdrops.filter(({ baseline }) => y >= baseline);
      return layerAmong([...this.pieces, ...behind], [x, y], [x - halfWidth, y - height, x + halfWidth, y]);
    },
    drawPath() {
      const { x, y, path } = this.walker;
      this.$refs.path.setAttribute('points', this.points([[x, y], ...path]));
    },
    report(values) {
      const { dataset } = this.$refs.root;
      for (const [name, value] of Object.entries(values)) {
        if (dataset[name] !== String(value)) dataset[name] = value;
      }
    },
    showRing([x, y]) {
      const { ring } = this.$refs;
      const width = RING * scaleAt(this.scene.depth, y);
      const height = width / this.scene.depth.foreshortening;
      Object.assign(ring.style, {
        left: `${x - width / 2}px`, top: `${y - height / 2}px`, width: `${width}px`, height: `${height}px`, zIndex: this.layerAt(x, y, width / 2, height),
      });
      ring.getAnimations().forEach((animation) => animation.cancel());
      ring.animate([{ opacity: 1, transform: 'scale(.6)' }, { opacity: 0, transform: 'scale(1.2)' }], { duration: 650, easing: 'ease-out' });
    },
  },
};
</script>

<style scoped>
.stage {
  position: relative;
  width: 100%;
  height: 100dvh;
  overflow: hidden;
  touch-action: manipulation;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.world { position: absolute; left: 0; top: 0; transform-origin: 0 0; isolation: isolate; }
.zooming { will-change: transform; }
.background, .piece, .figure, .ring, .overlay { position: absolute; display: block; }
.background { left: 0; top: 0; width: 100%; height: 100%; }
.figure { left: 0; top: 0; transform-origin: 0 0; will-change: transform; }
.sign { position: absolute; margin: 0; line-height: 1.1; text-align: center; white-space: pre-line; pointer-events: none; }
.swaying { animation: swing calc(var(--period) / 2) ease-in-out infinite alternate; }
.world.paused :deep(*) { animation-play-state: paused; }
@keyframes swing { from { transform: rotate(calc(-1 * var(--angle))); } to { transform: rotate(var(--angle)); } }
/* What comes into sight little by little. */
.appearing { animation: appear var(--appear) ease-out backwards; }
@keyframes appear { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .swaying { animation: none; } }
.ring { box-sizing: border-box; border: 4px solid #fff; border-radius: 50%; box-shadow: 0 0 6px #000a; opacity: 0; }
.overlay { left: 0; top: 0; z-index: 100000; pointer-events: none; fill: none; stroke-width: 3; }
.floor { fill: #3ad07a26; stroke: #3ad07a; }
.footprint { fill: #ff5a5a40; stroke: #ff5a5a; }
.clearance { stroke: #ffd23f; stroke-dasharray: 14 8; }
.path { stroke: #4fc3ff; stroke-width: 5; }
.world :slotted(.pinned) { position: absolute; z-index: 100001; transform: translate(-50%, -100%) scale(var(--unzoom)); transform-origin: 50% 100%; }
</style>
