/**
 * Who is visible while someone speaks, where the figures stand and what the camera shows. Pure data and geometry.
 * All positions are fractions of the scene picture, so they hold at every size.
 */
const inPicture = (width, height) => ({
  box: ([x, y, w, h]) => [x / width, y / height, w / width, h / height],
  point: ([x, y]) => [x / width, y / height],
});
const room = inPicture(1376, 768);
const corridor = inPicture(1672, 941);

/**
 * `box`: left, top, width, height. `focus`: the face, which the camera frames and the card points at.
 * `zoom`: the close-up. `at`: where the face goes in the view.
 */
export const places = {
  register: { box: room.box([415.9, -19.4, 247.3, 370.9]), focus: room.point([535, 140]), zoom: 1.75 },
  // Stands clear of the watering can; the arm leaves need a few pixels to sway.
  ranke: { box: room.box([587, 307.7, 280.2, 420.3]), focus: room.point([724, 430]), zoom: 1.75 },
  // On the bench between the search items. His arms stay above those beside him (flick.js).
  flick: { box: room.box([863.7, 212.8, 253.2, 253.2]), focus: room.point([982, 280]), zoom: 1.75 },
  crystal: { box: [0, 0, 1, 1], focus: [.5, .36], zoom: 1.35, at: [.5, .34] },
  schwelle: { box: corridor.box([1160, 170, 300, 570]), focus: corridor.point([1330, 325]), zoom: 1.6, at: [.66, .3] },
  // Exactly over the small horn in the corridor picture, so the close-up stays sharp.
  ship: { box: corridor.box([868, 240, 160, 240]), focus: corridor.point([945, 339]), zoom: 2.4 },
};

/** The figure a speaker has in a scene. Everyone else joins at the left of the card. */
export const residents = {
  cabinet: { register: 'register' },
  arboretum: { ranke: 'ranke' },
  workshop: { flick: 'flick' },
  core: { ship: 'crystal', 'small-voice': 'crystal' },
  hall: { ship: 'ship', schwelle: 'schwelle' },
};
export const guests = { ship: 'horn', 'small-voice': 'horn', pip: 'pip' };

/** How much of the close-up remains while someone other than the figure in the picture speaks. */
const wide = .3;
const clamp = (value, max) => Math.min(Math.max(value, 0), max);

/**
 * The camera for a conversation about `subject` while `speaking` (a place or null) has the word.
 * `view` is the visible part of the picture without a camera. The picture always fills the view.
 * Returns the picture's shift in fractions of its own size, its scale and `tail`, the position of the
 * speaking face across the view.
 */
export function shot(view, subject, speaking) {
  const zoom = !subject ? 1 : speaking === subject ? subject.zoom : 1 + (subject.zoom - 1) * wide;
  let { left, top } = view;
  if (subject) {
    const [x, y] = subject.at ?? [.5, .32];
    left = clamp(subject.focus[0] - x * view.width / zoom, 1 - view.width / zoom);
    top = clamp(subject.focus[1] - y * view.height / zoom, 1 - view.height / zoom);
  }
  return {
    zoom,
    x: view.left - left * zoom,
    y: view.top - top * zoom,
    tail: speaking ? (speaking.focus[0] - left) * zoom / view.width : null,
  };
}

/** The shot as a CSS transform for a picture whose transform origin is its top left corner. */
export const transformOf = ({ x, y, zoom }) => (zoom === 1 ? 'none' : `translate(${x * 100}%, ${y * 100}%) scale(${zoom})`);

export const styleOf = ([left, top, width, height]) => ({
  left: `${left * 100}%`, top: `${top * 100}%`, width: `${width * 100}%`, height: `${height * 100}%`,
});
