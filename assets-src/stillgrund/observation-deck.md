# Observation Deck: light made with Codex

2026-12-22, part of the [Codex trial](../../docs/STILLGRUND-ART-DIRECTION.md#painting-with-codex). The dark corner was a
blurred dark box. Now the far half of the deck is dark with the rear lamp off, until the lantern bloom stands on the
table and lights it. Only the adventure preview uses this ([DeckLight.vue](../../tools/playtest-p1/DeckLight.vue)). The
released mission keeps its scene. Whether the pictures are good enough for a release is a separate owner decision.

## Pictures

The owner approved three. Every call succeeded. The files are the unmodified tool output, made with the ChatGPT plan,
without API key or credits. The allowance went from 20% to 24% of the 5-hour window and stayed at 74% of the week.

| File | Input | Size | Shift against the original (px of 2752) |
| --- | --- | --- | --- |
| [dark.png](observation-deck/dark.png) | Original scene | 1672×941 | 0 at the left, up to 6 at the right |
| [lit.png](observation-deck/lit.png) | Original scene, icon of the lantern bloom | 1678×937 | at most 2 |
| [taken.png](observation-deck/taken.png) | lit.png | 1678×937 | none visible; mean difference around the prism 5 of 255 |

## Layers

From the repository root. [layers.json](observation-deck/layers.json) holds the settings. The two pieces that brighten
are cut from enlarged copies of their pictures ([#86](https://github.com/mcguenther/Glimmer/issues/86), 2026-12-23):
`upscale.py` writes them into a work folder `W` outside the repository. `cover` prints each piece's box for
`DeckLight.vue`.

```
S=public/missions/small-misunderstanding/rooms/observation-deck/scene.webp
A=assets-src/stillgrund/observation-deck
D=tools/playtest-p1/deck
node tools/images/light_layers.mjs shade $S $A/lit.png $D/lamp-off.webp $A/layers.json
node tools/images/light_layers.mjs shade $S $A/dark.png $D/dark.webp $A/layers.json $D/lamp-off.webp
uv run tools/images/upscale.py $A/lit.png --apply plksr --out $W
uv run tools/images/upscale.py $A/taken.png --apply plksr --out $W
node tools/images/light_layers.mjs cover $S $W/lit.webp $D/lit.webp $A/layers.json
node tools/images/light_layers.mjs cover $S $W/taken.webp $D/prism-gone.webp $A/layers.json
```

| Layer | Purpose | When |
| --- | --- | --- |
| `lamp-off` | Switches off the rear lamp and its reflection | always |
| `lit` | Right part of lit.png with a soft left edge, with the plant | after the bloom is placed |
| `prism-gone` | The table without the prism | after the prism is collected |
| `dark` | The remaining darkness | until the bloom is placed; the carried bloom opens a hole in it |

## Limits

- `lit.png` has 61% of the original's resolution in each direction. The enlargement sharpens it; it adds no detail that
  the painting did not suggest.
- The preview only hides the prism on the deck. `lit` also covers the marble and the glasses on the front table.
  Before they can be collected there, they need patches made from the lit picture.

## Prompts

dark.png:

```
Edit the attached picture. Change only the light in the rear and right part of the room. It is now dark there.

1. The small table lamp in the background, beside the tufted armchair under the shelves, is switched off. Its shade is a dull, unlit grey-blue. Its warm glow is gone from the shelves, the wall, the little table, the armchair and the floor around it, and its small reflection in the big window is gone too.
2. The whole rear and right half of the room, from the shelves behind that lamp to the right edge of the picture and up to the ceiling, lies in deep night-blue darkness. Everything is still there, but only as faint soft silhouettes: armchairs, telescopes on tripods, the side table with the glass pyramid, the doorway far back. The windows on the right are very dim, with only a few faint stars.
3. The darkness begins very gradually, without any visible edge: the armchair with the knitted blanket in the middle still catches light from the large lamp in front on its left side and fades into shadow on its right side.

The left part stays exactly as bright as it is: the large glowing table lamp in front, the desk, the big window with the planet, the telescope at the window. The table at the bottom right with the glass marble, the open book and the glasses stays dim but recognisable.

Keep everything else exactly as it is: same framing, size, brush strokes, objects, shapes and positions. Add nothing, remove nothing, move nothing. Same hand-painted style: soft painterly brush strokes, no black ink lines, no photographic texture. No people, no text.
```

lit.png:

```
Edit the first attached picture. Change only the light in the rear and right part of the room, and add one glowing plant.

1. The small table lamp in the background, beside the tufted armchair under the shelves, is switched off. Its shade is a dull, unlit grey-blue, and its small reflection in the big window is gone.
2. On the small side table on the right, directly behind the glass pyramid and the little brass-framed lens, now stands the luminous flower shown in the second attached picture: a pale pink bell-shaped blossom hanging from a curved green stem above a low cushion of leaves, standing firmly on the table top, about twice as tall as the glass pyramid. The blossom glows softly from inside like a lantern. The glass pyramid and the brass-framed lens stay fully visible in front of it, unchanged.
3. The flower lights up this formerly dark half of the room, clearly and beautifully: warm golden light with a touch of pink on the side table, the armchair with the cloth beside it, the telescopes and tripods, the globe and the books at the right edge, the floor, and fading out along the corridor into the depth, so that the armchairs, shelves and doorway at the far end become visible. Soft long shadows point away from the flower. The ceiling catches a faint glow. The windows on the right keep their deep blue night sky with stars, not brighter than before.

The left part stays exactly as it is: the large glowing table lamp in front, the desk, the big window with the planet, the telescope at the window.

Keep everything else exactly as it is: same framing, size, brush strokes, objects, shapes and positions. Add nothing else, remove nothing, move nothing. Same hand-painted style: soft painterly brush strokes, no black ink lines, no photographic texture. No people, no text.
```

taken.png:

```
Edit the attached picture. Change only one small thing: remove the small glass pyramid standing on the side table at the right, to the left of the little round brass-framed lens and in front of the glowing flower. Where it stood, continue the wooden table top, its left edge, the floor behind it and the lowest leaves of the plant, in the same painting style and the same warm light.

Keep everything else exactly as it is: same framing, size, colours, brightness, brush strokes, objects and positions, including the brass-framed lens, the glowing flower and the table. Do not repaint, sharpen, recolour or improve any other part. No text, no new objects.
```

## Shutters

The rear windows are painted open. `DeckLight.vue` draws shutters over them until the ship opens them for its greeting
([#29](https://github.com/mcguenther/Glimmer/issues/29)). They are a temporary drawing.
