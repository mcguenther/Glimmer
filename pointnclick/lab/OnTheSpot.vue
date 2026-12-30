<template>
  <!-- One figure walking on the spot; the floor passes below it, so a sliding foot shows against the marks. -->
  <div ref="view" class="spot" :class="ground" :style="{ height: `${470 * size}px`, '--size': size }">
    <div ref="marks" class="marks" />
    <div class="origin">
      <component :is="variant.component" ref="figure" v-bind="options" />
      <div v-if="anchor" class="anchor" />
    </div>
  </div>
</template>

<script>
/** Distance between two marks on the floor. */
const MARK = 65;

export default {
  name: 'OnTheSpot',
  props: {
    variant: { type: Object, required: true },
    options: { type: Object, required: true },
    size: { type: Number, required: true },
    ground: { type: String, required: true },
    anchor: Boolean,
  },
  methods: {
    /** True while the figure still fades from standing into walking. */
    pose(state) {
      const way = (state.facing === 'left' ? 1 : -1) * state.travelled * this.size;
      const mark = MARK * this.size;
      this.$refs.marks.style.transform = `translateX(${(way % mark).toFixed(2)}px)`;
      return this.$refs.figure.pose(state);
    },
  },
};
</script>

<style scoped>
.spot { position: relative; overflow: hidden; }
.light { background: #e9e4da; color: #5b5347; }
.dark { background: #272b33; color: #a9b0bd; }
.colour { background: linear-gradient(#f0a878, #c78295 85%, #7d6a80 85%); color: #fff; }
.origin { position: absolute; left: 50%; bottom: calc(26px * var(--size)); width: 0; height: 0; transform: scale(var(--size)); }
.marks { position: absolute; left: -200px; right: -200px; bottom: 0; height: calc(26px * var(--size)); border-top: 2px solid;
  background: repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px calc(65px * var(--size))); background-position-x: calc(50% + 0px); opacity: .7; }
.anchor { position: absolute; left: -20px; top: -20px; width: 40px; height: 40px;
  background: linear-gradient(#e0245e, #e0245e) 50% 50% / 100% 2px no-repeat, linear-gradient(#e0245e, #e0245e) 50% 50% / 2px 100% no-repeat; }
</style>
