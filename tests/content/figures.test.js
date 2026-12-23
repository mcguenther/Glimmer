import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { describe, expect, test } from 'vitest';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
import { arms, canvas, neck, parts, placed, poses, onArm } from '../../tools/playtest-p1/figures/flick.js';
import { guests, places, residents, shot, transformOf } from '../../tools/playtest-p1/figures/stage.js';

const { fixture } = loadFixture();
const { examples, lines } = fixture.dialogue;

/** Everyone but the visitor who says something in a conversation. */
const speakersOf = dialogue => new Set([...JSON.stringify(dialogue).matchAll(/"([\w.-]+)"/g)]
  .map(([, id]) => lines[id]?.speaker).filter(id => id && id !== 'visitor'));

describe('figures of the preview', () => {
  test('every speaker of every conversation is visible, in the scene or as a guest', () => {
    for (const [id, dialogue] of Object.entries(examples)) {
      const speakers = [...speakersOf(dialogue)];
      expect(speakers.length, id).toBeGreaterThan(0);
      for (const speaker of speakers) {
        expect(residents[dialogue.scene]?.[speaker] ?? guests[speaker], `${id}: ${speaker}`).toBeTruthy();
      }
    }
    for (const id of Object.values(residents).flatMap(Object.values)) expect(places[id], id).toBeTruthy();
  });

  /** Which search items and devices of a room a painted part lies on. `at` turns its pixels into fractions of the picture. */
  async function coveredBy(roomId, picture, at) {
    const room = fixture.rooms[roomId];
    const areas = [...room.items, ...room.interactions].flatMap(({ id: item, bbox, patch }) => [bbox, patch].filter(Boolean)
      .map(area => ({ item, area: area.map((value, axis) => value / (axis % 2 ? room.scene.height : room.scene.width)) })));
    const covered = new Set();
    const file = fileURLToPath(new URL(`../../tools/playtest-p1/figures/${picture}.webp`, import.meta.url));
    const { data, info } = await sharp(file).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < info.height; y += 3) {
      for (let x = 0; x < info.width; x += 3) {
        if (data[y * info.width + x] < 40) continue;
        const [px, py] = at(x, y, info);
        for (const { item, area: [x0, y0, x1, y1] } of areas) if (px > x0 && px < x1 && py > y0 && py < y1) covered.add(item);
      }
    }
    return [...covered];
  }

  test.each([
    ['register', 'cabinet', ['body', 'head', 'arm-left', 'arm-right', 'rod-upper', 'rod-lower']],
    ['ranke', 'arboretum', ['body', 'head', 'arm-left', 'arm-right']],
  ])('%s covers no search item', async (id, roomId, parts) => {
    const [left, top, width, height] = places[id].box;
    for (const part of parts) {
      expect(await coveredBy(roomId, `${id}-${part}`, (x, y, info) => [left + x / info.width * width, top + y / info.height * height]), part).toEqual([]);
    }
  });

  test('flick covers no search item, whatever his arms do', async () => {
    const [left, top, width, height] = places.flick.box;
    const inRoom = ([x, y]) => [left + (x - canvas[0]) / canvas[2] * width, top + (y - canvas[1]) / canvas[3] * height];
    const covers = (part, move) => coveredBy('workshop', `flick-${part}`, (x, y) => inRoom(move([parts[part][0] + x, parts[part][1] + y])));
    for (const part of Object.keys(parts)) {
      const [, limb, side] = part.match(/^(upper|fore)-(left|right)$/) ?? [];
      if (!side) {
        const { from, at, scale } = placed[part] ?? { from: [0, 0], at: [0, part === 'head' ? neck : 0], scale: 1 };
        expect(await covers(part, point => point.map((value, axis) => at[axis] + (value - from[axis]) * scale)), part).toEqual([]);
        continue;
      }
      expect(arms[side][limb], part).toBeTruthy();
      for (const [pose, { [side]: angles }] of Object.entries(poses)) {
        // As far as the arms swing (FlickFigure.vue).
        for (const swing of pose === 'talk' ? [-6, 0, 6] : [-2, 0, 2]) {
          expect(await covers(part, point => onArm(side, limb, point, angles.map(angle => angle + swing))), `${part} ${pose} ${swing}`).toEqual([]);
        }
      }
    }
  });
});

describe('camera', () => {
  const views = {
    whole: { left: 0, top: 0, width: 1, height: 1 },
    'cropped at the sides': { left: .12, top: 0, width: .76, height: 1 },
    'cropped above and below': { left: 0, top: .08, width: 1, height: .85 },
  };

  test.each(Object.keys(views))('the picture fills a view (%s) and the face stays in it', (name) => {
    const view = views[name];
    for (const place of Object.values(places)) {
      for (const speaking of [place, null]) {
        const { x, y, zoom, tail } = shot(view, place, speaking);
        expect(zoom).toBeGreaterThan(1);
        // Edges of the picture on screen, measured like the view.
        expect(x).toBeLessThanOrEqual(view.left + 1e-9);
        expect(y).toBeLessThanOrEqual(view.top + 1e-9);
        expect(x + zoom).toBeGreaterThanOrEqual(view.left + view.width - 1e-9);
        expect(y + zoom).toBeGreaterThanOrEqual(view.top + view.height - 1e-9);
        if (speaking) {
          expect(tail).toBeGreaterThan(0);
          expect(tail).toBeLessThan(1);
        } else expect(tail).toBeNull();
      }
    }
  });

  test('it is close while the figure speaks, wider while others do, and still without a figure', () => {
    const near = shot(views.whole, places.ranke, places.ranke).zoom;
    const wide = shot(views.whole, places.ranke, null).zoom;
    expect(near).toBe(places.ranke.zoom);
    expect(wide).toBeGreaterThan(1);
    expect(wide).toBeLessThan(near);
    for (const view of Object.values(views)) expect(transformOf(shot(view, undefined, undefined))).toBe('none');
  });
});
