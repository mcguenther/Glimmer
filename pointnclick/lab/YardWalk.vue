<template>
  <!-- The variants cross the yard together and come back. -->
  <div ref="root" class="yard" :style="{ aspectRatio: `${scene.width} / ${scene.height}` }">
    <div class="world" :style="{ width: `${scene.width}px`, height: `${scene.height}px`, transform: `scale(${zoom})` }">
      <img class="full" :src="pictures[scene.background]" alt="">
      <img v-for="piece in scene.pieces" :key="piece.id" :src="pictures[piece.src]" :style="pieceStyle(piece)" alt="">
      <div v-for="(slot, i) in slots" :key="slot.key" :ref="`place-${i}`" class="place">
        <component :is="slot.variant.component" :ref="`figure-${i}`" v-bind="slot.options" />
      </div>
    </div>
  </div>
</template>

<script>
import { lightAt, lightFilter } from '../core/light.js';
import { layerAmong, pieceLayer } from '../core/order.js';
import { scaleAt } from '../core/perspective.js';
import scene from '../scenes/yard/scene.json';

const files = import.meta.glob('../scenes/yard/*.svg', { eager: true, query: '?url', import: 'default' });
const pictures = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').at(-1), url]));

/** Where the figures walk: height in the picture, both ends and the distance between two of them. */
const LANE = { y: 700, from: 150, to: 1450, apart: 280 };

export default {
  name: 'YardWalk',
  props: { slots: { type: Array, required: true } },
  data: () => ({ scene, pictures, zoom: 1 }),
  mounted() {
    this.observer = new ResizeObserver(([{ contentRect }]) => { this.zoom = contentRect.width / scene.width; });
    this.observer.observe(this.$refs.root);
  },
  beforeUnmount() { this.observer.disconnect(); },
  methods: {
    pieceStyle: ({ box: [left, top, right, bottom], baseline }) => ({
      left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px`, zIndex: pieceLayer({ baseline }),
    }),
    pose(state) {
      const scale = scaleAt(scene.depth, LANE.y);
      const range = LANE.to - LANE.from - LANE.apart * (this.slots.length - 1);
      const way = state.travelled * scale;
      const back = Math.floor(way / range) % 2 !== 0;
      const along = way - Math.floor(way / range) * range;
      // Named one by one: Vue does not keep a list of references in the order of the slots.
      return this.slots.map((_, i) => {
        const x = LANE.from + LANE.apart * i + (back ? range - along : along);
        const { style } = this.$refs[`place-${i}`][0];
        style.transform = `translate(${x}px, ${LANE.y}px) scale(${scale})`;
        style.zIndex = layerAmong(scene.pieces, [x, LANE.y], [x - 90 * scale, LANE.y - 430 * scale, x + 90 * scale, LANE.y]);
        style.filter = lightFilter(lightAt(scene.effects.figureLight, [x, LANE.y]));
        return this.$refs[`figure-${i}`][0].pose({ ...state, facing: back ? 'left' : 'right' });
      }).some(Boolean);
    },
  },
};
</script>

<style scoped>
.yard { position: relative; width: 100%; overflow: hidden; }
.world { position: absolute; left: 0; top: 0; transform-origin: 0 0; isolation: isolate; }
.world > * { position: absolute; }
.full { left: 0; top: 0; width: 100%; height: 100%; }
.place { left: 0; top: 0; transform-origin: 0 0; }
</style>
