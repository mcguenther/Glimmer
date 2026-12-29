<template>
  <div ref="root" class="stage">
    <div ref="world" class="world" :style="{ width: `${scene.width}px`, height: `${scene.height}px` }">
      <img class="background" :src="pictures[scene.background]" alt="" draggable="false">
      <img v-for="piece in pieces" :key="piece.id" class="piece" :src="pictures[piece.src]" :style="pieceStyle(piece)" alt="" draggable="false">
      <div ref="ring" class="ring" />
      <div ref="figure" class="figure">
        <Mannequin ref="mannequin" />
      </div>
      <svg v-show="overlay" class="overlay" :width="scene.width" :height="scene.height">
        <polygon class="floor" :points="points(scene.floor)" />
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
import { cameraTarget, centred, follow, topOf, viewOf } from '../core/camera.js';
import { blockedBy, walkAreaOf } from '../core/checkScene.js';
import { layerAmong, pieceLayer } from '../core/order.js';
import { scaleAt } from '../core/perspective.js';
import { holds } from '../core/story.js';
import { insideShape } from '../core/walkArea.js';
import { advance, createWalker, isWalking, walkTo } from '../core/walker.js';
import Mannequin from './Mannequin.vue';

const MAX_FRAME_MS = 100;
/** Width of the target ring at full size. */
const RING = 90;
/** What a figure covers at full size: half its width and its height. */
const FIGURE = [90, 430];

export default {
  name: 'PointClickStage',
  components: { Mannequin },
  props: {
    scene: { type: Object, required: true },
    pictures: { type: Object, required: true },
    /** State of the story; it decides which pieces and hotspots there are. */
    state: { type: Object, required: true },
    /** Where the figure appears: `{ at, facing }`. */
    entry: { type: Object, required: true },
    overlay: Boolean,
  },
  /** `settle`: the figure has arrived where it was sent, or was there already. */
  emits: ['settle'],
  computed: {
    pieces() { return this.scene.pieces.filter((piece) => holds(this.state, piece.when)); },
    area() { return walkAreaOf({ ...this.scene, pieces: this.pieces }); },
    /** What can be clicked now, topmost first. */
    targets() {
      return [...this.scene.hotspots ?? [], ...this.scene.exits ?? []].filter((spot) => holds(this.state, spot.when)).reverse();
    },
  },
  watch: {
    pieces() { this.$nextTick(this.draw); },
    overlay(on) { if (on) this.drawPath(); },
  },
  created() {
    // Per-frame state stays outside Vue's reactivity.
    this.instant = new URLSearchParams(window.location.search).has('instant');
    this.walker = createWalker(this.entry.at, this.entry.facing);
    this.view = null;
    this.camera = 0;
    this.frameId = 0;
    this.last = null;
  },
  mounted() {
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.$refs.root);
    this.resize();
  },
  beforeUnmount() {
    this.observer.disconnect();
    cancelAnimationFrame(this.frameId);
  },
  methods: {
    blockedBy,
    pieceStyle({ box: [left, top, right, bottom], baseline }) {
      return { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px`, zIndex: pieceLayer({ baseline }) };
    },
    points: (list) => list.map((point) => point.join(',')).join(' '),
    resize() {
      const { clientWidth, clientHeight } = this.$refs.root;
      if (!clientWidth || !clientHeight) return;
      const first = !this.view;
      this.view = viewOf(this.scene, clientWidth, clientHeight);
      this.camera = first
        ? centred(this.walker.x, this.view, this.scene)
        : cameraTarget(this.camera, this.walker.x, this.view, this.scene);
      this.draw();
    },
    /** The point of the scene under a point of the window. */
    toScene({ clientX, clientY }) {
      const bounds = this.$refs.root.getBoundingClientRect();
      return [(clientX - bounds.left) / this.view.zoom + this.camera, (clientY - bounds.top) / this.view.zoom + topOf(this.view, this.scene)];
    },
    targetAt(event) {
      const point = this.toScene(event);
      return this.targets.find(({ shape }) => insideShape(shape, point)) ?? null;
    },
    /** Moves `x` so that something `width` pixels wide on screen stays in the picture once the camera rests. */
    keepVisible(x, width) {
      const camera = cameraTarget(this.camera, this.walker.path.at(-1)?.[0] ?? this.walker.x, this.view, this.scene);
      const half = width / 2 / this.view.zoom;
      const { clientWidth } = this.$refs.root;
      return Math.min(camera + clientWidth / this.view.zoom - half, Math.max(camera + half, x));
    },
    /** The point above the figure's head. */
    head() {
      const { x, y } = this.walker;
      return [x, y - FIGURE[1] * scaleAt(this.scene.depth, y)];
    },
    walk(point, run = false) {
      this.walker = walkTo(this.walker, this.area, point, run);
      if (!isWalking(this.walker)) { this.$emit('settle'); return; }
      if (this.instant) {
        this.walker = advance(this.walker, this.scene.depth, 1e6);
        this.camera = cameraTarget(this.camera, this.walker.x, this.view, this.scene);
        this.draw();
        this.$emit('settle');
      } else this.animate();
    },
    /** Shows where the figure is going. */
    mark() { this.showRing(this.walker.path.at(-1) ?? [this.walker.x, this.walker.y]); },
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
      this.camera = follow(this.camera, cameraTarget(this.camera, this.walker.x, this.view, this.scene), ms);
      const blending = this.draw();
      const moving = isWalking(this.walker) || this.camera !== cameraTarget(this.camera, this.walker.x, this.view, this.scene);
      this.frameId = moving || blending ? requestAnimationFrame(this.frame) : 0;
      if (wasWalking && !isWalking(this.walker)) this.$emit('settle');
    },
    /** Writes the current state to the page. True while the figure still blends into standing. */
    draw() {
      if (!this.view) return false;
      const { walker, camera, view, scene } = this;
      const { x, y, facing, travelled, running } = walker;
      const walking = isWalking(walker);
      this.$refs.world.style.setProperty('--unzoom', 1 / view.zoom);
      this.$refs.world.style.transform = `scale(${view.zoom}) translate3d(${-camera}px, ${-topOf(view, scene)}px, 0)`;
      const figure = this.$refs.figure.style;
      const scale = scaleAt(scene.depth, y);
      figure.transform = `translate(${x}px, ${y}px) scale(${scale})`;
      figure.zIndex = this.layerAt(x, y, ...FIGURE.map((size) => size * scale));
      if (this.overlay) this.drawPath();
      this.report({ walking, running: walking && running, x: Math.round(x), y: Math.round(y), facing, camera: Math.round(camera) });
      return this.$refs.mannequin.pose({ facing, travelled, walking, running });
    },
    layerAt(x, y, halfWidth, height) {
      return layerAmong(this.pieces, [x, y], [x - halfWidth, y - height, x + halfWidth, y]);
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
.background, .piece, .figure, .ring, .overlay { position: absolute; display: block; }
.background { left: 0; top: 0; width: 100%; height: 100%; }
.figure { left: 0; top: 0; transform-origin: 0 0; will-change: transform; }
.ring { box-sizing: border-box; border: 4px solid #fff; border-radius: 50%; box-shadow: 0 0 6px #000a; opacity: 0; }
.overlay { left: 0; top: 0; z-index: 100000; pointer-events: none; fill: none; stroke-width: 3; }
.floor { fill: #3ad07a26; stroke: #3ad07a; }
.footprint { fill: #ff5a5a40; stroke: #ff5a5a; }
.clearance { stroke: #ffd23f; stroke-dasharray: 14 8; }
.path { stroke: #4fc3ff; stroke-width: 5; }
.world :slotted(.pinned) { position: absolute; z-index: 100001; transform: translate(-50%, -100%) scale(var(--unzoom)); transform-origin: 50% 100%; }
</style>
