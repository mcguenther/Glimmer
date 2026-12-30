<template>
  <!-- Glows and drifting things of a scene. Only CSS moves them, on transform and opacity. -->
  <div v-for="(light, i) in lights" :key="`light-${i}`" class="light" :class="light.motion" :style="lightStyle(light)" />
  <div v-for="swarm in swarms" :key="swarm.key" class="particles" :style="{ zIndex: swarm.zIndex }">
    <span v-for="(style, i) in swarm.specks" :key="i" class="path" :style="style">
      <i class="speck" :class="swarm.shape" />
    </span>
  </div>
</template>

<script>
import { pieceLayer } from '../core/order.js';

/** A fixed scatter, so that nothing jumps when the scene is drawn again. */
const scatter = (i, salt) => {
  const value = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};
const zIndex = ({ baseline }) => (baseline === undefined ? 1 : pieceLayer({ baseline }));

export default {
  name: 'PointClickEffects',
  props: {
    lights: { type: Array, required: true },
    particles: { type: Array, required: true },
  },
  computed: {
    swarms() {
      return this.particles.map((set, index) => ({
        key: set.id ?? index, shape: set.shape ?? 'dot', zIndex: zIndex(set), specks: this.specks(set),
      }));
    },
  },
  methods: {
    lightStyle(light) {
      const [x, y] = light.at;
      const [rx, ry] = [light.radius].flat().length > 1 ? light.radius : [light.radius, light.radius];
      return {
        left: `${x - rx}px`, top: `${y - ry}px`, width: `${2 * rx}px`, height: `${2 * ry}px`, zIndex: zIndex(light),
        background: `radial-gradient(closest-side, ${light.color}, ${light.color}80 35%, ${light.color}00)`,
        opacity: light.strength, mixBlendMode: light.blend ?? 'screen', '--strength': light.strength,
        animationDuration: `${light.period ?? (light.motion === 'flicker' ? 3.7 : 6)}s`,
      };
    },
    specks({ box: [left, top, right, bottom], count, size, colors, drift = [0, 0], sway = 0, life = 10, opacity = 1 }) {
      const [small, big] = [size].flat().length > 1 ? size : [size, size];
      return Array.from({ length: count }, (_, i) => {
        const time = life * (.75 + .5 * scatter(i, 3));
        const width = small + (big - small) * scatter(i, 4);
        return {
          left: `${left + (right - left) * scatter(i, 1)}px`, top: `${top + (bottom - top) * scatter(i, 2)}px`,
          '--x': `${drift[0] * time}px`, '--y': `${drift[1] * time}px`, '--sway': `${sway}px`, '--opacity': opacity,
          '--size': `${width}px`, '--color': colors[i % colors.length],
          '--time': `${time}s`, '--delay': `${-time * scatter(i, 5)}s`, '--swing': `${2 + 3 * scatter(i, 6)}s`,
        };
      });
    },
  },
};
</script>

<style scoped>
.light, .particles, .path, .speck { position: absolute; pointer-events: none; }
.particles { left: 0; top: 0; }
.pulse { animation: pulse ease-in-out infinite; }
.flicker { animation: flicker linear infinite; }
.path { opacity: 0; animation: drift var(--time) linear var(--delay) infinite; }
.speck {
  width: var(--size); height: var(--size); border-radius: 50%; background: var(--color);
  animation: sway var(--swing) ease-in-out var(--delay) infinite alternate;
}
.leaf { height: calc(var(--size) * .6); border-radius: 100% 0; animation-name: tumble; }
/* Thin streaks along their fall. */
.rain { height: calc(var(--size) * 13); border-radius: 50%; rotate: 7deg; animation: none; }
.glow { box-shadow: 0 0 var(--size) calc(var(--size) / 2) var(--color); animation: sway var(--swing) ease-in-out var(--delay) infinite alternate, blink var(--swing) ease-in-out var(--delay) infinite alternate; }

@keyframes drift {
  0% { transform: translate(0, 0); opacity: 0; }
  15%, 80% { opacity: var(--opacity); }
  100% { transform: translate(var(--x), var(--y)); opacity: 0; }
}
@keyframes sway { from { transform: translateX(calc(-1 * var(--sway))); } to { transform: translateX(var(--sway)); } }
@keyframes tumble {
  from { transform: translateX(calc(-1 * var(--sway))) rotate(-50deg); }
  to { transform: translateX(var(--sway)) rotate(60deg); }
}
@keyframes blink { 0%, 30% { opacity: .1; } 100% { opacity: 1; } }
@keyframes pulse { 50% { opacity: calc(var(--strength) * .8); } }
@keyframes flicker {
  0%, 100% { opacity: var(--strength); }
  9% { opacity: calc(var(--strength) * .86); }
  13% { opacity: calc(var(--strength) * .97); }
  31% { opacity: calc(var(--strength) * .9); }
  47% { opacity: var(--strength); }
  52% { opacity: calc(var(--strength) * .8); }
  58% { opacity: calc(var(--strength) * .98); }
  78% { opacity: calc(var(--strength) * .91); }
}

@media (prefers-reduced-motion: reduce) {
  .light { animation: none; }
  .particles { display: none; }
}
</style>
