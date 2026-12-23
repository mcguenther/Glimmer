/**
 * Where things are in the painted corridors (`lower.webp`, `upper.webp`) and the lift close-up, all the same size. All
 * coordinates are pixels of the picture; the helpers turn them into percentages, so everything stays aligned at every size.
 */
const width = 1672;
const height = 941;
const round = (value) => Math.round(value * 1000) / 1000;

/** `[x0, y0, x1, y1]` in pixels as `[left, top, width, height]` in percent of the picture. */
export const percentBox = ([x0, y0, x1, y1], pictureWidth = width) => [x0 / pictureWidth, y0 / height, (x1 - x0) / pictureWidth, (y1 - y0) / height]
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

/** A door with its clickable outline and its name plate (`sign`: centre, width and least height in pixels). */
function door({ box, shape, gap, sign: [x, y, signWidth, signHeight = 0] }) {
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
      minHeight: round(signHeight / (box[3] - box[1]) * 100) + '%',
    },
  };
}

/** Lower corridor, in the order it lists its rooms: the wooden door on the left, the metal door on the right. */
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

/**
 * Upper corridor, in the order it lists its rooms: the green garden door, the star door of the observatory.
 * The name plates are tall enough to cover the tilted empty ones in the picture.
 */
export const upperDoors = [
  door({
    box: [864, 330, 1090, 694],
    shape: [
      [866, 560], [878, 470], [900, 404], [944, 356], [1000, 334], [1052, 340], [1080, 390], [1088, 460], [1084, 550],
      [1066, 640], [1046, 694], [1030, 692], [880, 670], [866, 668],
    ],
    sign: [990, 318, 170, 72],
  }),
  door({
    box: [1146, 232, 1276, 710],
    shape: [
      [1151, 520], [1150, 340], [1160, 286], [1186, 246], [1220, 232], [1252, 250], [1266, 300], [1268, 420], [1271, 600],
      [1274, 708], [1262, 706], [1166, 696], [1154, 692],
    ],
    sign: [1190, 212, 198, 88],
  }),
];

/** The round workshop hatch, without the lantern that lies in front of it. */
export const hatch = door({
  box: [1328, 192, 1660, 660],
  shape: [
    [1332, 450], [1336, 390], [1352, 330], [1380, 280], [1420, 240], [1470, 208], [1530, 194], [1585, 206], [1625, 250], [1650, 310],
    [1657, 380], [1648, 450], [1624, 512], [1590, 568], [1550, 618], [1500, 612], [1474, 648], [1440, 656], [1400, 634], [1365, 588], [1340, 520],
  ],
  sign: [1470, 136, 230, 126],
});

/** `[x0, y0, x1, y1]` in pixels as CSS position and size. */
export function placed(box, pictureWidth) {
  const [left, top, w, h] = percentBox(box, pictureWidth);
  return { left: left + '%', top: top + '%', width: w + '%', height: h + '%' };
}
/** A painted object that can be clicked: its position and its outline. */
export const area = (box, shape, pictureWidth) => ({ style: placed(box, pictureWidth), shape: outline(box, shape) });

/** The lift close-up (`lift-closeup.webp`): what can be clicked, by the fixture's ID. */
export const liftSpots = {
  'lift-gate': area([296, 134, 800, 882], [
    [296, 182], [353, 155], [453, 138], [553, 134], [653, 142], [740, 162], [800, 195], [800, 852], [727, 868], [633, 878], [553, 882],
    [453, 878], [353, 866], [296, 846],
  ]),
  'lift-panel': area([1004, 136, 1350, 438], [
    [1004, 300], [1006, 172], [1024, 166], [1204, 148], [1240, 134], [1278, 142], [1336, 138], [1346, 156], [1350, 414], [1334, 438], [1180, 436], [1022, 432], [1006, 420],
  ]),
  'lift-grille': area([885, 464, 1484, 880], [
    [890, 500], [908, 473], [945, 464], [1200, 466], [1445, 468], [1473, 485], [1484, 515], [1484, 850], [1464, 874], [1430, 880], [1020, 846],
    [920, 828], [892, 808], [885, 775],
  ]),
};

/** Boxes of the painted states that lie over the close-up, of the key's glint and of the panel's glass lamp. */
export const liftParts = {
  keyGone: placed([1140, 625, 1308, 706]),
  keyInPanel: placed([1010, 313, 1161, 425]),
  gateOpen: placed([275, 113, 816, 903]),
  glint: placed([1130, 600, 1320, 730]),
  lamp: placed([1070, 219, 1138, 291]),
};
