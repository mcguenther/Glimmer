import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { describe, expect, test } from 'vitest';
import { loadFixture } from '../../tools/playtest-p1/loadFixture.js';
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

  test.each([
    ['register', 'cabinet', ['body', 'head', 'arm-left', 'arm-right', 'rod-upper', 'rod-lower']],
    ['ranke', 'arboretum', ['body', 'head', 'arm-left', 'arm-right']],
  ])('%s covers no search item', async (id, roomId, parts) => {
    const room = fixture.rooms[roomId];
    const [left, top, width, height] = places[id].box;
    const areas = [...room.items, ...room.interactions].flatMap(({ id: item, bbox, patch }) => [bbox, patch].filter(Boolean)
      .map(area => ({ item, area: area.map((value, axis) => value / (axis % 2 ? room.scene.height : room.scene.width)) })));
    const covered = new Set();
    for (const part of parts) {
      const file = fileURLToPath(new URL(`../../tools/playtest-p1/figures/${id}-${part}.webp`, import.meta.url));
      const { data, info } = await sharp(file).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
      for (let y = 0; y < info.height; y += 3) {
        for (let x = 0; x < info.width; x += 3) {
          if (data[y * info.width + x] < 40) continue;
          const [px, py] = [left + x / info.width * width, top + y / info.height * height];
          for (const { item, area: [x0, y0, x1, y1] } of areas) if (px > x0 && px < x1 && py > y0 && py < y1) covered.add(item);
        }
      }
    }
    expect([...covered]).toEqual([]);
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
