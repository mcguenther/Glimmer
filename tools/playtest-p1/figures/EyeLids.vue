<template>
  <!-- Lids over an eye from above and below. Place it inside the clip of the glass; `size` is half its width and height. -->
  <g :transform="`translate(${at.join(' ')}) scale(${size.join(' ')})`">
    <g class="pose" :style="{ transform: `translateY(${-1.2 + 2.1 * lid}px) rotate(${slant}deg)` }">
      <path d="M-1.6-4H1.6V0Q0 .3-1.6 0Z" :fill="color" /><path d="M-1.6 0Q0 .3 1.6 0" fill="none" :stroke="edge" stroke-width=".09" />
    </g>
    <g class="pose" :style="{ transform: `translateY(${1.2 - 2.1 * low}px)` }">
      <path d="M-1.6 4H1.6V0Q0-.24-1.6 0Z" :fill="color" /><path d="M-1.6 0Q0-.24 1.6 0" fill="none" :stroke="edge" stroke-width=".07" />
    </g>
  </g>
</template>

<script>
/** The parent's `.pose` class lets the lids glide from mood to mood. */
export default {
  name: 'EyeLids',
  props: {
    at: { type: Array, default: () => [0, 0] }, size: { type: Array, default: () => [1, 1] },
    color: { type: String, required: true }, edge: { type: String, required: true },
    /** How far the eye is covered, 0–1, and the tilt of the upper lid in degrees. */
    lid: { type: Number, default: 0 }, low: { type: Number, default: 0 }, slant: { type: Number, default: 0 },
  },
};
</script>
