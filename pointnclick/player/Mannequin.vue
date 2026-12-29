<template>
  <!-- Origin between the feet; 420 px tall. -->
  <svg class="mannequin" width="320" height="520" viewBox="-160 -460 320 520" aria-hidden="true">
    <ellipse class="shadow" cx="0" cy="0" rx="62" ry="12" />
    <g ref="body">
      <g ref="farArm" class="limb">
        <path class="edge upper" /><path class="edge lower" /><path class="upper" /><path class="lower" /><circle class="hand" r="10" />
      </g>
      <g ref="farLeg" class="limb leg">
        <path class="edge upper" /><path class="edge lower" /><path class="upper" /><path class="lower" /><path class="shoe" />
      </g>
      <g ref="nearLeg" class="limb leg">
        <path class="edge upper" /><path class="edge lower" /><path class="upper" /><path class="lower" /><path class="shoe" />
      </g>
      <g ref="trunk">
        <rect class="skin" x="-9" y="-368" width="18" height="24" rx="6" />
        <path ref="coat" class="coat" />
        <path ref="seam" class="seam" />
        <g ref="side">
          <ellipse class="skin" cx="2" cy="-388" rx="25" ry="29" />
          <path class="hair" d="M-23-392C-27-427 27-430 28-398L46-394Q47-388 40-388L4-391Q-2-380-6-366Q-22-370-23-392Z" />
        </g>
        <g ref="toward">
          <ellipse class="skin" cx="0" cy="-388" rx="25" ry="29" />
          <path class="hair" d="M-26-397C-28-430 28-430 26-397Q0-407-26-397Z" />
          <path class="brim" d="M-27-398Q0-410 27-398Q0-392-27-398Z" />
        </g>
        <g ref="away">
          <ellipse class="skin" cx="0" cy="-388" rx="25" ry="29" />
          <path class="hair" d="M-26-392C-30-430 30-430 26-392Q24-368 12-364Q0-360-12-364Q-24-368-26-392Z" />
        </g>
      </g>
      <g ref="nearArm" class="limb">
        <path class="edge upper" /><path class="edge lower" /><path class="upper" /><path class="lower" /><circle class="hand" r="10" />
      </g>
    </g>
  </svg>
</template>

<script>
import { gaitAt, kneeOf } from '../core/gait.js';

const WALK = { stride: 260, lift: 26, planted: .6 };
const RUN = { stride: 460, lift: 78, planted: .35 };
/** The stride starts as one foot passes the other, so the planted foot starts where it stood. */
const START = WALK.planted / 2;
/** How far a running body leans, in degrees, and how high it jumps. */
const LEAN = 9;
const JUMP = 12;
const BLEND_MS = 150;
const THIGH = 102;
const SHIN = 102;
const ANKLE = 12;
/** Height of the hip above the ankles when lowest; `BOB` more when highest, and when standing. */
const HIP = 188;
const BOB = 11;
/** Standing still, the legs are nearly straight. */
const STRETCH = 4;
const HEM = -124;
/** How much shorter a step into the picture looks. */
const DEPTH = 1 / 2.2;
const SHOE = {
  side: 'M-12-5L8-6Q31 0 31 8V12H-12Z',
  toward: 'M-12-5H12L15 9Q0 16-15 9Z',
  away: 'M-11-5H11L13 12H-13Z',
};

const mix = (a, b, share) => a + (b - a) * share;
const at = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;

function limb(element, root, joint, end) {
  const [edgeUpper, edgeLower, upper, lower, tip] = element.children;
  const first = `M${at(...root)}L${at(...joint)}`;
  const second = `M${at(...joint)}L${at(...end)}`;
  edgeUpper.setAttribute('d', first);
  upper.setAttribute('d', first);
  edgeLower.setAttribute('d', second);
  lower.setAttribute('d', second);
  return tip;
}

export default {
  name: 'PointClickMannequin',
  /** `step`: a foot has touched the floor. Every figure drawing owes this event. */
  emits: ['step'],
  created() {
    /** Shares of walking against standing and of running against walking. */
    this.weight = 0;
    this.haste = 0;
    this.phase = START;
    this.time = null;
    this.travelled = 0;
  },
  mounted() {
    this.pose({ facing: 'right', travelled: 0, walking: false, running: false });
  },
  methods: {
    /** Draws the figure. True while it is still blending between standing, walking and running. */
    pose({ facing, travelled, walking, running }) {
      if (!this.weight) this.phase = START;
      const before = this.phase;
      this.phase += (travelled - this.travelled) / mix(WALK.stride, RUN.stride, this.haste);
      // The feet come down at the start and in the middle of each double step.
      if (walking && Math.floor(this.phase * 2) > Math.floor(before * 2)) this.$emit('step', { running });
      this.travelled = travelled;

      const now = performance.now();
      const step = this.time === null ? 0 : Math.min(now - this.time, 100) / BLEND_MS;
      const towards = (value, goal) => (value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step));
      this.weight = towards(this.weight, walking ? 1 : 0);
      this.haste = towards(this.haste, walking && running ? 1 : 0);
      const blending = this.weight !== (walking ? 1 : 0) || this.haste !== (walking && running ? 1 : 0);
      this.time = blending || walking ? now : null;

      const w = this.weight;
      const h = this.haste;
      const [walk, run] = [gaitAt(this.phase, WALK), gaitAt(this.phase, RUN)];
      const feet = walk.feet.map(({ ahead, up }, i) => ({
        ahead: mix(ahead, run.feet[i].ahead, h) * w, up: mix(up, run.feet[i].up, h) * w,
      }));
      const rise = 1 + (mix(walk.rise, run.rise, h) - 1) * w + run.rise * h * w * JUMP / BOB;
      const arms = mix(walk.arms, run.arms, h) * w;
      const view = facing === 'left' || facing === 'right' ? 'side' : facing;
      const hipY = -ANKLE - HIP - BOB * rise - STRETCH * (1 - w);
      // The upper body goes up and down with the hips; down is positive.
      const bob = hipY + ANKLE + HIP + BOB;

      this.$refs.body.setAttribute('transform', facing === 'left' ? 'scale(-1 1)' : '');
      const lean = `rotate(${(view === 'side' ? LEAN * h * w : 0).toFixed(2)} 0 ${hipY.toFixed(1)})`;
      this.$refs.trunk.setAttribute('transform', `${lean} translate(0 ${bob.toFixed(1)})`);
      for (const arm of [this.$refs.nearArm, this.$refs.farArm]) arm.setAttribute('transform', lean);
      for (const name of ['side', 'toward', 'away']) this.$refs[name].style.display = name === view ? '' : 'none';
      if (view === 'side') this.poseSide(feet, arms, hipY, bob, h * w);
      else this.poseDeep(view, feet, arms, hipY, bob, h * w);
      return blending;
    },
    poseSide(feet, swing, hipY, bob, haste) {
      const { nearLeg, farLeg, nearArm, farArm, coat, seam } = this.$refs;
      const hemY = HEM + bob;
      let back = -28;
      let front = 28;
      [nearLeg, farLeg].forEach((leg, i) => {
        const hip = [0, hipY];
        const foot = [feet[i].ahead, -ANKLE - feet[i].up];
        const knee = kneeOf(hip, foot, THIGH, SHIN);
        const shoe = limb(leg, hip, knee, foot);
        shoe.setAttribute('d', SHOE.side);
        shoe.setAttribute('transform', `translate(${at(...foot)})`);
        leg.classList.toggle('far', i === 1);
        // The hem gives way to the thighs.
        const x = knee[0] * Math.min(1, (hemY - hipY) / (knee[1] - hipY));
        back = Math.min(back, x - 15);
        front = Math.max(front, x + 15);
      });
      [nearArm, farArm].forEach((arm, i) => {
        const upper = (i ? 1 : -1) * swing * mix(.4, .8, haste);
        const lower = upper + mix(.22 + Math.max(0, upper) * .5, 1.4, haste);
        const shoulder = [-2, -326 + bob];
        const elbow = [shoulder[0] + 68 * Math.sin(upper), shoulder[1] + 68 * Math.cos(upper)];
        const hand = [elbow[0] + 62 * Math.sin(lower), elbow[1] + 62 * Math.cos(lower)];
        const tip = limb(arm, shoulder, elbow, hand);
        tip.setAttribute('cx', hand[0].toFixed(1));
        tip.setAttribute('cy', hand[1].toFixed(1));
        arm.classList.toggle('far', i === 1);
      });
      coat.setAttribute('d', `M-16-350Q2-358 18-348Q30-330 27-296L23-235L${front.toFixed(1)} ${HEM}Q0 ${HEM + 7} ${back.toFixed(1)} ${HEM}L-23-235L-27-305Q-29-340-16-350Z`);
      seam.setAttribute('d', 'M-23-235Q0-230 23-235');
    },
    poseDeep(view, feet, swing, hipY, bob, haste) {
      const { nearLeg, farLeg, nearArm, farArm, coat, seam } = this.$refs;
      // Towards the viewer, ahead is down in the picture.
      const sign = view === 'toward' ? 1 : -1;
      [nearLeg, farLeg].forEach((leg, i) => {
        const side = i ? 1 : -1;
        const depth = sign * feet[i].ahead * DEPTH;
        const hip = [17 * side, hipY];
        const foot = [20 * side, -ANKLE - feet[i].up + depth];
        const knee = [19 * side, (hip[1] + foot[1]) / 2 - feet[i].up * .2];
        const shoe = limb(leg, hip, knee, foot);
        shoe.setAttribute('d', SHOE[view]);
        shoe.setAttribute('transform', `translate(${at(...foot)})`);
        leg.classList.toggle('far', depth < -4);
      });
      [nearArm, farArm].forEach((arm, i) => {
        const side = i ? 1 : -1;
        const forward = (i ? 1 : -1) * swing;
        const shoulder = [34 * side, -328 + bob];
        const elbow = [46 * side, -263 + bob - Math.abs(forward) * 3];
        const hand = [mix(47, 38, haste) * side, -204 + bob - Math.abs(forward) * 9 + sign * forward * 8 - haste * 46];
        const tip = limb(arm, shoulder, elbow, hand);
        tip.setAttribute('cx', hand[0].toFixed(1));
        tip.setAttribute('cy', hand[1].toFixed(1));
        arm.classList.toggle('far', sign * forward < -.3);
      });
      coat.setAttribute('d', `M-36-338Q-26-352 0-353Q26-352 36-338L28-240L40 ${HEM}Q0 ${HEM + 8}-40 ${HEM}L-28-240Z`);
      seam.setAttribute('d', view === 'toward' ? `M-13-351L0-322L13-351M0-322V${HEM + 4}` : `M0-240V${HEM + 4}M-27-240Q0-233 27-240`);
    },
  },
};
</script>

<style scoped>
.mannequin { position: absolute; left: -160px; top: -460px; overflow: visible; pointer-events: none; }
.shadow { fill: #0000004d; }
path { stroke-linecap: round; stroke-linejoin: round; }
.limb path { fill: none; }
.upper, .lower { stroke: #868c94; }
.upper { stroke-width: 20; }
.lower { stroke-width: 17; }
.leg .upper { stroke: #747a82; stroke-width: 24; }
.leg .lower { stroke: #747a82; stroke-width: 21; }
.edge.upper, .leg .edge.upper, .edge.lower, .leg .edge.lower { stroke: #34383e; }
.edge.upper { stroke-width: 25; }
.edge.lower { stroke-width: 22; }
.leg .edge.upper { stroke-width: 29; }
.leg .edge.lower { stroke-width: 26; }
.limb .shoe { fill: #4a4e55; stroke: #34383e; stroke-width: 3; }
.hand { fill: #b9bdc3; stroke: #34383e; stroke-width: 2.5; }
.far .upper:not(.edge), .far .lower:not(.edge) { stroke: #5d626a; }
.far .shoe { fill: #383b41; }
.far .hand { fill: #8b9097; }
.coat { fill: #9aa0a8; stroke: #34383e; stroke-width: 3; }
.seam { fill: none; stroke: #5d626a; stroke-width: 3; }
.skin { fill: #c3c7cc; stroke: #34383e; stroke-width: 2.5; }
.hair { fill: #53575f; stroke: #34383e; stroke-width: 2.5; }
.brim { fill: #34383e; }
</style>
