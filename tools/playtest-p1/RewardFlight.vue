<template>
  <div class="reward-flight" aria-hidden="true">
    <div ref="shade" class="reward-shade"></div>
    <div ref="feature" class="reward-feature">
      <img ref="icon" class="reward-icon" :src="entry.icon" alt="" />
      <p>{{ caption }}</p>
      <strong>{{ entry.name }}</strong>
    </div>
  </div>
</template>

<script>
export default {
  name: 'RewardFlight',
  props: {
    entry: { type: Object, required: true },
    caption: { type: String, required: true },
    source: { type: Object, required: true },
    target: { type: Object, required: true },
  },
  emits: ['approach', 'land'],
  async mounted() {
    // Cancelled flights never roll back a reward or fire in a different room.
    const { shade, feature, icon } = this.$refs;
    const center = icon.getBoundingClientRect();
    const transform = (box, scale) => {
      const dx = box.left + box.width / 2 - center.left - center.width / 2;
      const dy = box.top + box.height / 2 - center.top - center.height / 2;
      return `translate(${dx}px,${dy}px) scale(${scale})`;
    };
    this.animations = [];
    const play = (element, frames, duration) => {
      const animation = element.animate(frames, { duration: duration * 1.5, fill: 'both', easing: 'ease-in-out' });
      this.animations.push(animation);
      return animation.finished;
    };
    try {
      await Promise.all([
        play(shade, [{ opacity: 0 }, { opacity: 1 }], 300),
        play(feature, [{ opacity: 0 }, { opacity: 1 }], 350),
        play(icon, [{ transform: transform(this.source, .18) }, { transform: 'none', offset: .62 }, { transform: 'none' }], 680),
      ]);
      this.$emit('approach');
      await Promise.all([
        play(shade, [{ opacity: 1 }, { opacity: 0 }], 710),
        play(feature.querySelector('p'), [{ opacity: 1 }, { opacity: 0 }], 260),
        play(feature.querySelector('strong'), [{ opacity: 1 }, { opacity: 0 }], 260),
        play(icon, [{ transform: 'none' }, { transform: transform(this.target, .2) }], 710),
      ]);
      this.$emit('land');
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    }
  },
  beforeUnmount() { for (const animation of this.animations) animation.cancel(); },
};
</script>

<style scoped>
.reward-flight {
  position: fixed; inset: 0 0 124px; z-index: 50; display: grid; place-items: center;
  pointer-events: none; text-align: center;
}
.reward-shade { position: absolute; inset: 0; background: #04121cc9; }
.reward-feature { position: relative; color: #ffe4a8; font-size: 1.1rem; text-shadow: 0 2px 6px #000; }
.reward-icon {
  margin: 0 auto 1rem; width: min(22vh, 10rem); aspect-ratio: 1; object-fit: contain;
  filter: brightness(1.2) drop-shadow(0 0 .45rem #fff5bf) drop-shadow(0 0 1.2rem #e7a346);
}
.reward-feature strong { display: block; font-size: 1.55rem; color: white; }
</style>
