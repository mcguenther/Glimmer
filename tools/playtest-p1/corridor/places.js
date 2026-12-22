/**
 * Where things are in the painted lower corridor (`lower.webp`). All coordinates are pixels of that
 * picture; the helpers turn them into percentages, so everything stays aligned at every size.
 */
const width = 1672;
const height = 941;
const round = (value) => Math.round(value * 1000) / 1000;

/** `[x0, y0, x1, y1]` in pixels as `[left, top, width, height]` in percent of the picture. */
export const percentBox = ([x0, y0, x1, y1]) => [x0 / width, y0 / height, (x1 - x0) / width, (y1 - y0) / height]
  .map(value => round(value * 100));

/**
 * The outline of a painted object as a closed SVG path in percent of its own box. The curve runs
 * through the middle of each side and rounds the corners, so few points follow a painted shape.
 */
function outline([x0, y0, x1, y1], points) {
  const at = points.map(([x, y]) => [(x - x0) / (x1 - x0) * 100, (y - y0) / (y1 - y0) * 100]);
  const write = ([x, y]) => `${round(x)} ${round(y)}`;
  const middle = index => at[index].map((value, axis) => (value + at[(index + 1) % at.length][axis]) / 2);
  return `M${write(middle(at.length - 1))}` + at.map((point, index) => `Q${write(point)} ${write(middle(index))}`).join('') + 'Z';
}

/** A door with its clickable outline and its name plate (`sign`: centre and width in pixels). */
function door({ box, shape, gap, sign: [x, y, signWidth] }) {
  const [left, top, w, h] = percentBox(box);
  return {
    box: [left, top, w, h],
    style: { left: left + '%', top: top + '%', width: w + '%', height: h + '%' },
    shape: outline(box, shape),
    gap: gap ? outline(box, gap) : null,
    sign: {
      left: round((x - signWidth / 2 - box[0]) / (box[2] - box[0]) * 100) + '%',
      top: round((y - box[1]) / (box[3] - box[1]) * 100) + '%',
      width: round(signWidth / (box[2] - box[0]) * 100) + '%',
    },
  };
}

/** In the order the corridor lists its rooms: the wooden door on the left, the metal door on the right. */
export const doors = [
  door({
    box: [255, 48, 548, 941],
    shape: [
      [258, 300], [256, 130], [280, 66], [330, 40], [385, 48], [440, 92], [474, 180], [496, 310], [512, 440], [526, 570], [540, 730], [550, 866],
      [546, 882], [440, 938], [404, 940], [396, 880], [374, 796], [330, 768], [300, 758], [290, 700], [272, 560],
    ],
    gap: [[257, 200], [262, 110], [284, 80], [290, 300], [312, 500], [330, 765], [296, 755], [270, 520]],
    sign: [172, 252, 262],
  }),
  door({
    // The box is that of `core-door-open.webp`, so the open door covers it exactly.
    box: [1172, 179, 1445, 725],
    shape: [
      [1208, 340], [1222, 268], [1262, 228], [1330, 208], [1384, 202], [1416, 232], [1424, 300], [1414, 420], [1392, 500], [1372, 560],
      [1370, 660], [1352, 702], [1310, 696], [1220, 662], [1194, 630], [1196, 520],
    ],
    sign: [1470, 340, 150],
  }),
];
