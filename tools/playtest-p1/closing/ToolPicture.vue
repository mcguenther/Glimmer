<template>
  <img v-if="tool.whole" :src="tool.whole.src" alt="" draggable="false" />
  <!-- The same cut out of the painting as in ArrivalScene.vue, at its true proportions. -->
  <svg v-else :viewBox="`0 0 ${width * 16} ${height * 9}`" aria-hidden="true">
    <g :transform="`scale(${width * .16} ${height * .09})`">
      <clipPath :id="uid"><path :d="tool.shape" /></clipPath>
      <image :href="painting" preserveAspectRatio="none" :clip-path="`url(#${uid})`" :x="-left / width * 100" :y="-top / height * 100"
        :width="10000 / width" :height="10000 / height" />
    </g>
  </svg>
</template>

<script>
import { useId } from 'vue';
import { tools } from '../arrival/places.js';
import painting from '../arrival/room.webp?url';

/** One of Pip's things from the airlock. They have no icon file, so it comes out of the painting. */
export default {
  name: 'ToolPicture',
  props: { id: { type: String, required: true } },
  data() {
    const tool = tools[this.id];
    const [left, top, width, height] = ['left', 'top', 'width', 'height'].map(side => parseFloat(tool.style[side]));
    return { uid: useId(), tool, painting, left, top, width, height };
  },
};
</script>
