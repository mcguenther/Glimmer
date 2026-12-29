<template>
  <div ref="root" class="stage" @click="click">
    <div ref="world" class="world" :style="{ width: `${scene.width}px`, height: `${scene.height}px` }">
      <img class="background" :src="pictures[scene.background]" alt="" draggable="false">
      <img v-for="piece in scene.pieces" :key="piece.id" class="piece" :src="pictures[piece.src]" :style="pieceStyle(piece)" alt="" draggable="false">
      <div ref="ring" class="ring" />
      <div ref="figure" class="figure">
        <Mannequin ref="mannequin" />
      </div>
      <svg v-show="overlay" class="overlay" :width="scene.width" :height="scene.height">
        <polygon class="floor" :points="points(scene.floor)" />
        <template v-for="piece in scene.pieces" :key="piece.id">
          <polygon v-if="piece.footprint" class="clearance" :points="points(blockedBy(piece.footprint, scene.depth))" />
          <polygon v-if="piece.footprint" class="footprint" :points="points(piece.footprint)" />
        </template>
        <polyline ref="path" class="path" />
      </svg>
    </div>
    <button type="button" class="guides" :aria-pressed="overlay" @click.stop="toggleOverlay">{{ text.guides }}</button>
    <p v-if="hint" class="hint">{{ text.hint }}</p>
  </div>
</template>

<script>
import { detectLanguage } from '../../src/engine/language.js';
import { cameraTarget, centred, follow, topOf, viewOf } from '../core/camera.js';
import { blockedBy, walkAreaOf } from '../core/checkScene.js';
import { layerAmong, pieceLayer } from '../core/order.js';
import { scaleAt } from '../core/perspective.js';
import { advance, createWalker, isWalking, walkTo } from '../core/walker.js';
import Mannequin from './Mannequin.vue';

const TEXT = {
  en: { guides: 'Guides', hint: 'Click on the floor. Click twice to run.' },
  de: { guides: 'Hilfslinien', hint: 'Klick auf den Boden. Doppelklick zum Rennen.' },
};
const MAX_FRAME_MS = 100;
/** Width of the target ring at full size. */
const RING = 90;
/** What a figure covers at full size: half its width and its height. */
const FIGURE = [90, 430];
/** Two clicks this close in time and place make the figure run. */
const DOUBLE_MS = 400;
const DOUBLE_PX = 40;

export default {
  name: 'PointClickStage',
  components: { Mannequin },
  props: {
    scene: { type: Object, required: true },
    pictures: { type: Object, required: true },
  },
  data() {
    const language = detectLanguage(navigator.languages);
    return { language, overlay: false, hint: true };
  },
  computed: {
    text() { return TEXT[this.language]; },
  },
  created() {
    // Per-frame state stays outside Vue's reactivity.
    this.instant = new URLSearchParams(window.location.search).has('instant');
    this.area = walkAreaOf(this.scene);
    this.walker = createWalker(this.scene.start.at, this.scene.start.facing);
    this.view = null;
    this.camera = 0;
    this.frameId = 0;
    this.last = null;
    this.clicked = null;
  },
  mounted() {
    document.documentElement.lang = this.language;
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
    click(event) {
      if (!this.view) return;
      this.hint = false;
      const bounds = this.$refs.root.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / this.view.zoom + this.camera;
      const y = (event.clientY - bounds.top) / this.view.zoom + topOf(this.view, this.scene);
      this.walker = walkTo(this.walker, this.area, [x, y], this.isDouble(event));
      this.showRing(this.walker.path.at(-1) ?? [this.walker.x, this.walker.y]);
      if (this.instant) {
        this.walker = advance(this.walker, this.scene.depth, 1e6);
        this.camera = cameraTarget(this.camera, this.walker.x, this.view, this.scene);
        this.draw();
      } else if (!this.frameId) {
        this.last = null;
        this.frameId = requestAnimationFrame(this.frame);
      }
    },
    /** Whether this click follows another one closely. Touch screens don't count clicks reliably themselves. */
    isDouble({ timeStamp, clientX, clientY }) {
      const before = this.clicked;
      this.clicked = { timeStamp, clientX, clientY };
      return Boolean(before) && timeStamp - before.timeStamp < DOUBLE_MS
        && Math.hypot(clientX - before.clientX, clientY - before.clientY) < DOUBLE_PX;
    },
    frame(now) {
      const ms = this.last === null ? 16 : Math.min(now - this.last, MAX_FRAME_MS);
      this.last = now;
      this.walker = advance(this.walker, this.scene.depth, ms);
      this.camera = follow(this.camera, cameraTarget(this.camera, this.walker.x, this.view, this.scene), ms);
      const blending = this.draw();
      const moving = isWalking(this.walker) || this.camera !== cameraTarget(this.camera, this.walker.x, this.view, this.scene);
      this.frameId = moving || blending ? requestAnimationFrame(this.frame) : 0;
    },
    /** Writes the current state to the page. True while the figure still blends into standing. */
    draw() {
      const { walker, camera, view, scene } = this;
      const { x, y, facing, travelled, running } = walker;
      const walking = isWalking(walker);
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
      return layerAmong(this.scene.pieces, [x, y], [x - halfWidth, y - height, x + halfWidth, y]);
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
    toggleOverlay() {
      this.overlay = !this.overlay;
      if (this.overlay) this.drawPath();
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
  cursor: pointer;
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
.guides {
  position: absolute;
  top: max(12px, env(safe-area-inset-top));
  right: max(12px, env(safe-area-inset-right));
  min-width: 44px;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid #fff6;
  border-radius: 22px;
  background: #14161acc;
  color: #fff;
  font: inherit;
  cursor: pointer;
}
.guides[aria-pressed='true'] { background: #fff; color: #14161a; }
.hint {
  position: absolute;
  bottom: max(16px, env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  margin: 0;
  padding: 10px 18px;
  border-radius: 22px;
  background: #14161acc;
  white-space: nowrap;
  pointer-events: none;
}
</style>
