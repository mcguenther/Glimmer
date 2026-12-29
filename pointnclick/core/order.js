/**
 * What is in front of a figure and what is behind it. A piece with a footprint is compared along the front edge of that
 * footprint, so something standing at an angle hides a figure only where it really is behind. The clearance that
 * `walkAreaOf` keeps round footprints makes sure that no figure touches a picture while it changes sides.
 */
const LAYER = 4;

/** Pieces are drawn back to front by their baseline; between two of them there is room for figures. */
export const pieceLayer = (piece) => Math.round(piece.baseline) * LAYER;

/** The front edge of a footprint at `x`; beside the footprint, the height of its outermost corner on that side. */
function frontAt(footprint, x) {
  const xs = footprint.map(([px]) => px);
  const at = Math.min(Math.max(...xs), Math.max(Math.min(...xs), x));
  let front = -Infinity;
  footprint.forEach(([ax, ay], i) => {
    const [bx, by] = footprint[(i + 1) % footprint.length];
    if (at < Math.min(ax, bx) || at > Math.max(ax, bx)) return;
    front = Math.max(front, ax === bx ? Math.max(ay, by) : ay + (by - ay) * (at - ax) / (bx - ax));
  });
  return front;
}

/** Whether somebody standing at the point is nearer to the viewer than the piece. */
export const isInFront = ([x, y], { footprint, baseline }) => y >= (footprint ? frontAt(footprint, x) : baseline);

/** The layer for something standing at `at` that covers `box` (`[left, top, right, bottom]`) of the picture. */
export function layerAmong(pieces, at, [left, top, right, bottom]) {
  let above = 1;
  let below = Infinity;
  for (const piece of pieces) {
    const [l, t, r, b] = piece.box;
    if (l >= right || r <= left || t >= bottom || b <= top) continue;
    if (isInFront(at, piece)) above = Math.max(above, pieceLayer(piece) + 2);
    else below = Math.min(below, pieceLayer(piece) - 1);
  }
  return Math.min(above, below);
}
