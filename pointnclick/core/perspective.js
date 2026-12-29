/**
 * Depth in a painted scene: whoever stands further up in the picture is further away. `depth` comes from the scene:
 * `{ far: { y, scale }, near: { y, scale }, foreshortening }`. The scale runs evenly between the two and beyond them.
 * `foreshortening` says how much longer a step into the picture is than it looks.
 */
export function scaleAt({ far, near }, y) {
  return Math.max(.05, far.scale + (near.scale - far.scale) * (y - far.y) / (near.y - far.y));
}
