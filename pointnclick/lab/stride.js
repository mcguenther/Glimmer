/** The share of a double step a figure has walked. It follows the way, never the clock, and runs on when the pace changes. */
export function createStride(start) {
  let phase = null;
  let last = 0;
  return {
    /** Returns the phase and whether a foot has just come down: at the start and in the middle of each double step. */
    advance({ travelled, walking }, stride, from = start) {
      const before = phase;
      phase = before === null || !walking ? from : before + (travelled - last) / stride;
      last = travelled;
      return { phase, landed: walking && before !== null && Math.floor(phase * 2) > Math.floor(before * 2) };
    },
    reset() { phase = null; },
  };
}
