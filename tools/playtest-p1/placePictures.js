/**
 * The pictures a place shows as soon as it opens, for loading ahead (`preload.js`). The URLs must match
 * what the place itself asks for: tests/e2e/p1-preload.spec.js checks that entering asks for nothing new.
 */
import { roomForVisit } from '../../src/engine/roomVisit.js';
import { corridor, vestibule } from './arrival.js';
import { upperHall } from './preload.js';
import { partsOf } from './figures/art.js';
import { guests, residents } from './figures/stage.js';
import vestibulePainting from './corridor.svg';
import lowerPainting from './corridor/lower.webp';
import upperPainting from './corridor/upper.webp';
import liftGateOpen from './corridor/lift-open.webp';
import deckLampOff from './deck/lamp-off.webp';
import deckLit from './deck/lit.webp';
import deckPrismGone from './deck/prism-gone.webp';
import deckDark from './deck/dark.webp';

const figuresIn = (place) => Object.values(residents[place] ?? {});
/** Speakers without a figure of their own can join anywhere. */
const guestParts = () => Object.values(guests).flatMap((id) => partsOf[id]);

function roomPictures(id, { asset, rooms, save, sizes, lights }) {
  const room = roomForVisit(rooms[id], save);
  const found = save.found[id] ?? [];
  const items = [...room.items, ...(room.handoverItem ? [room.handoverItem] : [])];
  const file = (name) => asset(`rooms/${id}/${name}`);
  const itemFile = (item, name) => file(`items/${item.id}/${name}`);
  const small = file('scene-1376.webp'), large = file('scene.webp');
  return [
    // The same choice between both sizes as the room's own picture, and the small one for the light around it.
    { srcset: `${small} 1376w, ${large} 2752w`, sizes },
    small,
    // The crystal lights up a copy of the large picture.
    ...(figuresIn(id).includes('crystal') ? [large] : []),
    ...figuresIn(id).flatMap((figure) => partsOf[figure] ?? []),
    ...(lights[id] ? [deckLampOff, deckLit, deckPrismGone, deckDark] : []),
    ...items.map((item) => itemFile(item, 'patch.webp')),
    ...room.items.map((item) => itemFile(item, 'mask.png')),
    // The list and the tool case show an icon only for what has been found.
    ...items.filter((item) => found.includes(item.id)).map((item) => itemFile(item, 'icon.webp')),
  ];
}

/**
 * @param {string} place a room ID, the vestibule or one of the corridors
 * @param {object} view `asset(path)`, the run's `rooms`, `save` and `lights`, the arrival's `tools`,
 *   `liftOpen`, and `sizes`: how wide the room picture is on screen
 */
export function placePictures(place, view) {
  const { asset, tools, liftOpen } = view;
  if (place === vestibule) {
    return [vestibulePainting, ...guestParts(), ...tools.flatMap(({ sprite }) => (sprite ? [asset(`rooms/${sprite}`)] : []))];
  }
  if (place === corridor) {
    return [lowerPainting, ...(liftOpen ? [liftGateOpen] : []), ...figuresIn('hall').flatMap((figure) => partsOf[figure] ?? []), ...guestParts()];
  }
  if (place === upperHall) return [upperPainting, ...guestParts()];
  return [...roomPictures(place, view), ...guestParts()];
}
