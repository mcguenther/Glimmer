<template>
  <!-- Takes the mannequin's place: origin between the feet, `height` pixels tall, same `pose` and `step`. -->
  <div class="sprite">
    <div ref="body" class="body">
      <div class="shadow" />
      <template v-for="{ key, box, frames } in sets" :key="key">
        <img v-for="(src, i) in frames" :key="i" :ref="`${key}-${i}`" :src="src" :style="place(box)" alt="" draggable="false">
      </template>
    </div>
  </div>
</template>

<script>
/** Kept before the frame changes, so that rounding never shows the frame before. */
const EPSILON = 1e-6;

export default {
  name: 'SpriteFigure',
  props: {
    /** The content of `figure.json`, with addresses instead of file names. */
    figure: { type: Object, required: true },
    /** The body moves only when the frame changes, so a planted foot stands still. */
    stepped: Boolean,
    /** Lets the frame before shine through. */
    ghost: Boolean,
  },
  /** `step`: a foot has touched the floor. Every figure drawing owes this event. */
  emits: ['step'],
  computed: {
    sets() {
      return Object.entries(this.figure.movements).flatMap(([name, views]) =>
        Object.entries(views).map(([view, movement]) => ({ key: `${name}-${view}`, ...movement })));
    },
  },
  watch: {
    figure() { this.$nextTick(this.reset); },
    stepped() { this.redraw(); },
    ghost() { this.redraw(); },
  },
  created() {
    this.from = null;
    this.count = 0;
    this.shown = [];
    this.last = null;
  },
  mounted() { this.reset(); },
  methods: {
    place: ([left, top, width, height]) => ({ left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` }),
    reset() {
      this.shown = [];
      this.from = null;
      this.redraw();
    },
    redraw() { this.pose(this.last ?? { facing: 'right', travelled: 0, walking: false, running: false }); },
    /** Shows the frame for the way walked. False: nothing here changes by itself. */
    pose(state) {
      const { facing, travelled, walking, running } = state;
      const { movements } = this.figure;
      const name = !walking && movements.stand ? 'stand' : running && movements.run ? 'run' : 'walk';
      const view = facing === 'left' || facing === 'right' || !movements[name][facing] ? 'side' : facing;
      const key = `${name}-${view}`;
      const { stride, start = 0, steps = [], frames } = movements[name][view];
      const size = frames.length;
      // The way counts from the start of this walk; stopping or changing pace begins a new one.
      if (this.from === null || this.key !== key || walking !== this.last?.walking) {
        this.from = travelled;
        this.count = 0;
      }
      const way = stride && walking ? (travelled - this.from) / stride * size : 0;
      // Moving evenly, a frame fits best in the middle of its time; moving in steps, at its beginning.
      const count = Math.floor(way + (this.stepped ? EPSILON : .5));
      const wrap = (i) => ((start + i) % size + size) % size;
      if (walking) for (let i = this.count + 1; i <= count; i += 1) if (steps.includes(wrap(i))) this.$emit('step', { running });
      Object.assign(this, { key, count, last: state });

      const behind = this.stepped ? (count - way) * stride / size : 0;
      this.$refs.body.style.transform = `${facing === 'left' ? 'scaleX(-1) ' : ''}translateX(${(behind || 0).toFixed(2)}px)`;
      this.show([[key, wrap(count), 1], ...(this.ghost && walking ? [[key, wrap(count - 1), .3]] : [])]);
      return false;
    },
    show(wanted) {
      const images = wanted.map(([key, i, opacity]) => [this.$refs[`${key}-${i}`]?.[0], opacity]);
      for (const image of this.shown) if (!images.some(([other]) => other === image)) image.style.opacity = 0;
      for (const [image, opacity] of images) if (image) image.style.opacity = opacity;
      this.shown = images.map(([image]) => image).filter(Boolean);
    },
  },
};
</script>

<style scoped>
.sprite { position: absolute; left: 0; top: 0; pointer-events: none; }
.shadow { position: absolute; left: -62px; top: -12px; width: 124px; height: 24px; border-radius: 50%; background: #0000004d; }
.body { position: absolute; left: 0; top: 0; width: 0; height: 0; transform-origin: 0 0; }
img { position: absolute; max-width: none; opacity: 0; }
</style>
