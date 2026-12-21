<template>
  <section class="hall" :aria-label="label">
    <div class="passage" :class="{ upper }">
      <slot />
    </div>
  </section>
</template>

<script>
export default {
  name: 'CorridorScene',
  props: { label: { type: String, required: true }, upper: Boolean },
};
</script>

<style scoped>
.hall {
  container-type: size; display: grid; place-items: center;
  background: radial-gradient(ellipse, #305359, #061218);
}
.passage {
  position: relative; width: min(100cqw, 177.777cqh); aspect-ratio: 16/9;
  background: url('./corridor.svg') center / contain no-repeat; container-type: inline-size;
}
.upper { background-blend-mode: soft-light; background-color: #427976; }
:deep(.door) {
  position: absolute; top: 23.333%; left: 12%; width: 22.875%; height: 57.222%;
  border-radius: 22% 22% 4% 4%; cursor: pointer; transition: box-shadow .18s;
}
:deep(.door.resonating) {
  box-shadow: inset 0 0 2.5cqw #f7bd5977, 0 0 1.4cqw #f7bd5966;
  outline: 2px solid #ffd88b;
}
:deep(.door.resonating)::after {
  content: '♫'; position: absolute; top: 26%; left: 44%; color: #ffe4a3;
  font-size: 3cqw; text-shadow: 0 0 .45em #ffae48, 0 2px 3px #20150a;
}
:deep(.door + .door) { left: 65.125%; }
:deep(.door:hover), :deep(.door:focus-visible) { box-shadow: inset 0 0 3cqw #91ffeb99, 0 0 1.4cqw #a9fbf988; outline: 2px solid #ffdc97; }
:deep(.door > .door-sign) {
  position: absolute; top: 8.75%; left: 14%; width: 72%; height: 11.7%;
  display: grid; place-items: center; text-align: center; color: #fff2c0;
  font-size: 1.45cqw; font-weight: 700; line-height: 1.05; text-shadow: 0 1px 3px #000;
}
</style>
