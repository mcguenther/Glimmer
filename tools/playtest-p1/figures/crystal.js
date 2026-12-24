/**
 * The light in the Core's painted crystal (CrystalLight.vue), in coordinates of the 1376 × 768 room picture. The painting
 * itself lights up: every state of the glass is blended once into a small canvas. The animation then only fades and moves
 * finished layers, which the graphics card does alone. Blend modes in the page would repaint the crystal in every frame.
 */
const scene = { x: 0, y: 0, width: 1376, height: 768 };
/** The part of the picture that holds the crystal. */
export const glass = { x: 600, y: 40, width: 176, height: 520 };

const panes = ['628,80 644,74 644,540 613,534 613,86', '654,70 724,70 724,548 654,548', '734,74 750,80 763,86 763,534 734,542'];
const facets = [
  // left pane
  '628,85 643,143 643,250 617,200 615,145', '617,200 643,250 643,310 615,330', '615,330 643,310 643,410 617,400', '617,400 643,410 643,485 630,536 617,478',
  // middle pane
  '654,70 690,70 654,140', '690,70 724,70 723,140', '690,70 723,140 722,160 693,215 655,250 654,140', '722,160 693,215 664,297 685,280 706,330 723,300', '655,250 693,215 664,297 654,330',
  '664,297 685,280 706,330 712,400 693,430 672,390 688,350', '654,330 664,297 688,350 672,390 693,430 672,458 654,450', '706,330 723,300 723,486 712,440 693,430 712,400', '672,458 693,430 712,440 723,486 690,547 654,487',
  '654,487 690,547 654,548', '723,486 724,548 690,547',
  // right pane
  '750,83 762,150 756,200 735,145', '735,145 756,200 762,310 735,310', '735,310 762,310 757,405 750,445 735,405', '735,405 750,445 762,474 750,536 734,482',
];
/** Edges of the crystal along which a short glint runs: from, to. */
const edges = [
  [654, 140, 690, 70], [690, 547, 723, 486], [693, 215, 664, 297], [615, 145, 628, 85], [630, 536, 643, 485], [750, 83, 762, 150], [734, 482, 750, 536],
];
/** Where stars sparkle: centre and size. */
const sparkles = [[690, 72, 15], [664, 297, 12], [723, 140, 10], [628, 86, 10], [750, 445, 11], [690, 545, 14], [643, 310, 9], [756, 200, 9], [693, 430, 12]];

/** Warm for the ship, violet for the small voice. `rest` colours the whole glass, `light` and `deep` its facets, blended as in `blend`. */
export const tones = {
  ship: { light: '#ffd48a', deep: '#a63f5c', rest: ['#e0a08c', .55], blend: ['color-dodge', 'multiply'] },
  whisper: { light: '#b9a0ff', deep: '#3a2aa0', rest: ['#8a70f2', .95], blend: ['source-over', 'source-over'] },
};

/** How many groups of facets light up one after the other. Neighbours are in different groups. */
export const GROUPS = 6;

/** A box in the picture as CSS, in shares of `frame`. */
export const boxStyle = ({ x, y, width, height }, frame = scene) => ({
  left: `${(x - frame.x) / frame.width * 100}%`, top: `${(y - frame.y) / frame.height * 100}%`,
  width: `${width / frame.width * 100}%`, height: `${height / frame.height * 100}%`,
});
export const starStyles = sparkles.map(([x, y, r]) => boxStyle({ x: x - r, y: y - r * 1.5, width: r * 2, height: r * 3 }, glass));
export const edgeStyles = edges.map(([x, y, toX, toY]) => ({
  ...boxStyle({ x, y, width: Math.hypot(toX - x, toY - y), height: 3.4 }, glass),
  transform: `rotate(${Math.atan2(toY - y, toX - x)}rad)`,
}));

const outline = (points) => `M${points.replaceAll(' ', 'L')}Z`;

/** Starts a canvas with the coloured glass inside `shapes`, as opaque pixels. */
function paintGlass(canvas, scale, image, { rest: [color, alpha] }, shapes) {
  canvas.width = glass.width * scale;
  canvas.height = glass.height * scale;
  const g = canvas.getContext('2d');
  g.scale(scale, scale);
  g.translate(-glass.x, -glass.y);
  g.clip(new Path2D(shapes.map(outline).join('')));
  g.drawImage(image, 0, 0, scene.width, scene.height);
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.fillRect(glass.x, glass.y, glass.width, glass.height);
  return g;
}

/** Paints the glass at rest and, on a canvas each, the groups of facets at their brightest. */
export function paintCrystal(image, tone, rest, lit) {
  // As sharp as the room picture, because the camera comes close.
  const scale = image.naturalWidth / scene.width;
  paintGlass(rest, scale, image, tone, panes);
  lit.forEach((canvas, group) => {
    const own = facets.map((points, i) => ({ points, deep: i % 3 === 1 })).filter((_, i) => i * 5 % 19 % GROUPS === group);
    const g = paintGlass(canvas, scale, image, tone, own.map(({ points }) => points));
    for (const { points, deep } of own) {
      g.globalCompositeOperation = tone.blend[deep ? 1 : 0];
      g.globalAlpha = deep ? .36 : .6;
      g.fillStyle = deep ? tone.deep : tone.light;
      g.fill(new Path2D(outline(points)));
    }
  });
}
