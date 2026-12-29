/**
 * Depth in a painted scene: whoever stands further up in the picture is further away. `depth` comes from the scene:
 * `{ far: { y, scale }, near: { y, scale }, foreshortening }`. The scale runs evenly between the two and beyond them.
 * `foreshortening` says how much longer a step into the picture is than it looks.
 */
export function scaleAt({ far, near }, y) {
  return Math.max(.05, far.scale + (near.scale - far.scale) * (y - far.y) / (near.y - far.y));
}

/**
 * The order in which pieces and figures are drawn, back to front. A piece stands where its `baseline` meets the floor,
 * a figure where its feet are. On the same line the figure is in front.
 */
export const layerOf = (y) => Math.round(y * 2);
export const figureLayer = (y) => layerOf(y) + 1;
