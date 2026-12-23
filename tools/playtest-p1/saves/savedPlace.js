import { fixture, revision } from 'virtual:glimmer-playtest';
import { withBase } from '../../../src/i18n/base.js';
import { corridor, vestibule } from '../arrival.js';
import { upperHall } from '../preload.js';
import { restore } from '../runs.js';
import lowerPicture from '../corridor/lower.webp?url';
import upperPicture from '../corridor/upper.webp?url';
import vestibulePicture from '../arrival/room.webp?url';
import darkness from '../deck/dark.webp?url';

const halls = { [vestibule]: vestibulePicture, [corridor]: lowerPicture, [upperHall]: upperPicture };
const known = new Map();

/** When a run was saved and where its player is, or null if this version cannot continue it. */
export function readRun(run) {
  if (!known.has(run)) {
    let info = null;
    try {
      restore(fixture, revision, run);
      const { save, upper, savedAt } = JSON.parse(run);
      info = { savedAt, place: save.location ?? (save.arrival?.inside ? vestibule : upper ? upperHall : corridor) };
    } catch { /* not from this version, or damaged */ }
    known.set(run, info);
  }
  return known.get(run);
}

export function placeName(place, lang) {
  if (place === vestibule) return fixture.arrival.ui[lang].vestibule;
  if (place === upperHall) return fixture.ui[lang].upperHall;
  return fixture.texts[lang].rooms[place];
}

export function placePicture(place) {
  if (halls[place]) return { backgroundImage: `url("${halls[place]}")` };
  const room = `url("${withBase(`/missions/${fixture.mission.id}/rooms/${place}/scene-1376.webp`)}")`;
  // The deck's dark half stays dark, or the save would show what is hidden there.
  return place === fixture.transfer.room ? { backgroundImage: `url("${darkness}"), ${room}`, backgroundBlendMode: 'multiply' } : { backgroundImage: room };
}
