<template>
  <svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path :d="paths[name]" /></svg>
</template>

<script>
const PATHS = {
  required: 'M4 14V2.5h8l-2 3 2 3H4',
  needed: 'M2.5 8h10M9 4l4 4-4 4',
  optional: 'M8 3.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9',
  done: 'M2.5 8.5l3.5 3.5 7.5-8',
  open: 'M5 3l8 5-8 5z',
  error: 'M8 2L15 14H1zM8 6.5v3.5M8 11.8v.4',
  good: 'M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M5 8.2l2 2 4-4.4',
  unsure: 'M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M6 6a2 2 0 1 1 2.8 1.8c-.6.3-.8.7-.8 1.4M8 11.6v.4',
  close: 'M3.5 3.5l9 9M12.5 3.5l-9 9',
};
export default {
  name: 'LogicIcon',
  props: { name: { type: String, required: true } },
  data: () => ({ paths: PATHS }),
};
</script>

<style scoped>
.icon { flex: none; width: 1em; height: 1em; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
</style>
