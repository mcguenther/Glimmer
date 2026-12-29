# Paint test: one scene with Codex

Status: prepared, not started. It needs a local session on the owner's laptop. The owner allows about 30 Codex pictures for
each chat (2026-12-29); this test needs about 6. Method, limits and commands: [Painting with Codex](../tools/images/codex.md).

**Question to answer:** can we get wide pictures in the spirit of the great hand-painted cartoon adventures of the
nineties that are sharp enough, and does the figure walk in them convincingly? The yard is the test scene, because the
prototype already plays there.

## Order

1. **Layout.** Open `scenes/yard/background.svg` in a browser at 1600×768 and save it as a picture. Codex paints 16:9, so add
   132 px of sky at the top: 1600×900 with the scene at the bottom. Cut them off again afterwards.
2. **Style draft (2 pictures).** Prompt A with the layout attached. The owner picks one or asks for a change.
3. **Pieces (3 pictures).** Prompt B once each for bench, tree and neighbour, with the chosen draft attached for style.
   Cut out with `tools/images/codex_cutout.py`. The tree becomes two pictures, trunk and crown (see the kit's AGENTS.md).
4. **Sharpness.** Put the draft into the preview at the size it came. Compare it with one enlarged by `upscale.py` to 3200 px.
   Only if that is not enough, paint the left and the right half separately, overlapping by a quarter (1 more picture).
5. **Into the kit.** Save as WebP beside `scene.json`, change `src`, adjust `floor`, `footprint`, `shape` and `stand` to what
   was painted, then run `node pointnclick/tools/check-layers.mjs` and `npm run test:pnc`.

## Prompt A: background

> Hand-painted background for a 2D cartoon adventure game, high resolution, warm and playful. A small village yard at
> sunset: on the left a crooked, cosy house with an open blue door, a glowing window and a flower box; a low wooden fence and
> round hedges; soft violet hills with one odd little tower far away. The attached picture gives the layout: keep the door,
> the fence line and the large empty paved floor where they are.
> Shapes: bent, leaning and exaggerated, hardly any straight line, every object readable as a silhouette. No symmetry, no view
> straight at a wall. Paint: visible soft brushwork, rich but calm textures, no black outlines in the background.
> Colour: oranges, pinks and violets for most of the picture, small accents of blue-green. Warm light from the low sun at the
> right, long cool violet shadows across the paving. The strongest contrast around the door and the middle of the floor.
> The lower 40 percent is empty floor for walking figures: quiet, evenly lit, without objects.
> No people, no animals, no bench, no tree, no lettering, no frame, no logo.

## Prompt B: one piece

> The same world, brushwork and evening light as in the attached picture. Paint only this one object, complete and uncropped,
> seen from the same height, on a flat pure green background without a shadow on it: *(one of)*
> - an old wooden garden bench, turquoise paint flaking, slightly sagging in the middle;
> - an old apple tree with a twisted trunk and a round, dense crown with a few apples; a clear gap of trunk below the crown;
> - a stout, cheerful old neighbour in a berry-red dress with a yellow apron and a straw hat, large head, expressive hands,
>   standing, turned three quarters to the left, clean dark-brown outline of varying width.

Describe the style in words, as above. Do not name games, studios or artists in a prompt, and do not attach pictures from
other games: world and figures are to be our own.

## Judging

The owner looks at the scene in the prototype, not at single pictures: Is it lovingly playful? Does the figure stand on the
ground or float? Is it sharp on the tablet and the laptop? Note the answers and the number of pictures here.
