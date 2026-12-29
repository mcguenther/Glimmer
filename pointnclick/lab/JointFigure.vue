<template>
  <!-- Painted limbs moved by the geometry of the pose guides. Same contract as the mannequin. -->
  <div class="puppet">
    <div ref="body" class="body">
      <div class="shadow" />
      <img
        v-for="{ key, part, far } in pieces" :key="key" :ref="key" :class="{ far }" :src="figure.joints[part].file"
        :style="shape(figure.joints[part])" alt="" draggable="false"
      >
    </div>
  </div>
</template>

<script>
import { strideAt, WALK } from './rig.js';
import { createStride } from './stride.js';

/** From back to front. Both sides use the same pictures; the far one is a little darker. */
const ORDER = ['forearm:1', 'upper-arm:1', 'shoe:1', 'lower-leg:1', 'thigh:1', 'seat', 'shoe:0', 'lower-leg:0', 'thigh:0', 'head', 'jacket', 'forearm:0', 'upper-arm:0'];
const pieces = ORDER.map((key) => { const [part, side] = key.split(':'); return { key, part, far: side === '1' }; });

/** How far a bone is turned away from hanging straight down, in degrees. */
const turn = ([ax, ay], [bx, by]) => Math.atan2(ax - bx, by - ay) * 180 / Math.PI;

export default {
  name: 'JointFigure',
  props: { figure: { type: Object, required: true } },
  emits: ['step'],
  data: () => ({ pieces }),
  created() {
    this.gait = { ...WALK, ...this.figure.build.gait?.walk };
    this.stride = createStride(this.gait.planted / 2);
  },
  mounted() { this.pose({ facing: 'right', travelled: 0, walking: false, running: false }); },
  methods: {
    shape: ({ size: [width, height], pivot: [x, y] }) => ({ width: `${width}px`, height: `${height}px`, left: `${-x}px`, top: `${-y}px`, transformOrigin: `${x}px ${y}px` }),
    pose(state) {
      const { phase, landed } = this.stride.advance(state, this.gait.stride);
      if (landed) this.$emit('step', { running: state.running });
      const { build } = this.figure;
      const { hip, bob, legs, arms, head } = strideAt(phase, build);
      this.$refs.body.style.transform = state.facing === 'left' ? 'scaleX(-1)' : '';
      this.put('head', head, 0);
      this.put('jacket', [0, build.torso.top + bob], 0);
      this.put('seat', [0, build.torso.hem + bob], 0);
      legs.forEach(({ knee, foot, roll }, side) => {
        this.put(`thigh:${side}`, hip, turn(hip, knee));
        // A wide trouser leg hangs more than it follows the shin.
        this.put(`lower-leg:${side}`, knee, turn(knee, foot) * .85);
        this.put(`shoe:${side}`, foot, roll);
      });
      arms.forEach(({ shoulder, elbow, hand }, side) => {
        this.put(`upper-arm:${side}`, shoulder, turn(shoulder, elbow));
        this.put(`forearm:${side}`, elbow, turn(elbow, hand));
      });
      return false;
    },
    put(key, [x, y], degrees) { this.$refs[key][0].style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${degrees.toFixed(2)}deg)`; },
  },
};
</script>

<style scoped>
.puppet { position: absolute; left: 0; top: 0; pointer-events: none; }
.body { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.shadow { position: absolute; left: -62px; top: -12px; width: 124px; height: 24px; border-radius: 50%; background: #0000004d; }
img { position: absolute; max-width: none; }
.far { filter: brightness(.82); }
</style>
