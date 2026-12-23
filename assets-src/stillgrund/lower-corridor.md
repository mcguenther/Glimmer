# Lower corridor: Codex trial

Steps 1 and 2 of [#43](https://github.com/mcguenther/Glimmer/issues/43), 2026-12-22.
[lower-corridor.png](lower-corridor.png) is the draft the owner chose. It is the unmodified tool output.
The adventure preview uses a WebP copy of it (`tools/playtest-p1/corridor/`). Whether it is good enough for a release is a separate owner decision.

## Tool and size

- Codex CLI 0.167.0-alpha.3.2 from the Codex desktop app, built-in `image_gen` tool, signed in with ChatGPT (Plus).
  No API key, no credits.
- Requested: 16:9, if possible 2752×1536. The built-in tool has no size setting. Actual size: **1672×941** PNG
  (draft 5: 1671×941). The existing rooms are 2752×1536, so this picture has about 37% of their pixels.
- One image took about 50 to 90 seconds.

## Drafts

The issue allowed three drafts and one test edit. The owner approved three more drafts during the session.
Every call succeeded and returned one image.

| Draft | Input | Result |
| --- | --- | --- |
| 1–3 | Text and a grey block sketch of the current layout | Rejected by the owner: frontal doors, not immersive, cosy or busy enough |
| 4 | Text only, new diagonal view | Layout liked, style too different from the rooms |
| 5 | Draft 4 as layout, workshop and core as style references | Owner asked for more detail |
| 6 | Draft 5 as base, draft 4 for detail, cabinet as measure of richness | **Chosen** |

Drafts 1–5 are not in the repository. Drafts 4 and 5 were inputs for draft 6, so it cannot be regenerated from here.

## Usage

| Allowance | Before | After six drafts and one edit |
| --- | --- | --- |
| 5-hour window | 0% | 9% |
| Weekly window | 71% | 72% |

The display only shows whole percent and may include other use of the account.

## Test edit

Task: remove only the white mug at the front left. One call, same size returned. Allowed area: x 60–245,
y 675–865 (2.2% of the picture). Differences are the largest of the three colour channels, 0–255.

| Outside the allowed area | Value |
| --- | --- |
| Pixels exactly unchanged | 1.0% |
| Mean / median difference | 5.4 / 4 |
| Pixels differing by more than 14 | 5.8% |
| PSNR | 32.4 dB |
| Shift of the picture | 0 px in all 12 tiles |

- The mug is gone and the picture stays aligned, but Codex repainted the whole image slightly.
- It also changed the cloth without being asked: the curled corner left of the mug is gone and there is a
  second red stripe.
- Copying only the edited area back into the original keeps every pixel outside the mask identical. A tight patch
  around the mug leaves a visible seam at the lost corner. A larger patch (x 0–245, y 676–886) avoids that seam
  but accepts the changed cloth.

**Assessment:** small edits are usable only if the changed area is cut out and patched into the original, and each
edit needs a check for unrequested changes. The direct output is not a clean "rest stays the same" edit.
One edit is too little to judge how reliable this is.

## Overlays for the preview (step 2)

The owner approved up to four more images. **Two were used**, one per object, both at the first attempt.
Together with the six drafts and the test edit that makes nine calls.

| Overlay | Patch in picture pixels | Difference along the seam (mean / 95th percentile) |
| --- | --- | --- |
| `core-door-open.webp`: Core door open | 1172, 179 – 1445, 725 | 10.0 / 28 |
| `lift-open.webp`: lift gate open | 696, 219 – 849, 479 | 10.1 / 35 |

**The preview ships an enlarged copy** ([#86](https://github.com/mcguenther/Glimmer/issues/86), 2026-12-23):
`lower.webp` is 3650×2054, because of the camera close-up on the ship, and both overlays are larger by the same factor,
WebP quality 86. Positions stay in pixels of the original. The overlays at their original size are in git history
(commit `8a51657`); enlarge from those or from a new cut, never from the shipped files, and copy `lower-corridor.webp`
to `lower.webp`:

```
uv run tools/images/upscale.py assets-src/stillgrund/lower-corridor.png --apply plksr --width 3650 --out <folder> --patch <original-size>/core-door-open.webp@1172,179 --patch <original-size>/lift-open.webp@696,219
```

The steps and tools are in [codex.md](../../tools/images/codex.md). The door edit came back as 1671×941 and was scaled.
It also lit the floor in front of the doorway; the cut leaves that out.

Everything else is code: the dark lift out of service, status lamps, the light in the Cabinet door, door outlines
and name plates. The painted plates are too small for the room names. The doors are placed in
`tools/playtest-p1/corridor/places.js`, in pixels of the picture; the lift, the ship and their labels are placed in
the styles of `CorridorScene.vue` and `Playtest.vue`. The left door is painted ajar, which fits: the Cabinet is
never locked in the preview.

## Not in the picture yet

The planned lift puzzle ([I-04](../../docs/STILLGRUND-ACT-I-REVISION.md), #28) needs a control panel, a small grille and
a service key behind it, in this corridor. None of them is painted. The lift is only about 150 px wide here, too small for
a key behind a grille, so a close-up of the lift is worth considering.

## Prompts

Drafts 1–3 used the same style line with a symmetrical front view: two doors and a central lift at the current
positions, varying the place of the ship's voice and the colours.

### Draft 4

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, warm cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Wide 16:9.

Scene: the lower corridor of a whimsical, sentient spaceship that has been lived in for decades; the busy, cosy passage everyone walks through and leaves their things in. It feels like the hallway of a much-loved houseboat, not like a technical facility.

View: the viewer stands inside the passage, slightly to one side and slightly low, looking along it diagonally. The corridor bends gently out of sight. Asymmetrical composition with real depth: large, partly cropped objects close to the viewer, the lived-in passage in the middle, warm light spilling around the bend. Curved ribs, a low rounded ceiling, crooked angles.

Four places that must be easy to recognise, each different in shape and clearly separated:
- Near left, seen at a steep angle in the curved side wall: a heavy rounded door with worn wood and brass, standing slightly ajar, warm golden light in the gap.
- Middle right, further away, seen at an angle in the opposite wall: a second, differently shaped sturdy metal door, closed, with a faint rose-amber glow around its edges.
- In the distance at the bend: a small old-fashioned open-cage lift with a folding brass gate.
- Between them on the right-hand wall, close enough to talk to: a snug nook with a worn cushion, where the ship speaks through a brass horn-shaped speaker with a soft teal glow.
Beside each door hangs one small blank wooden or metal sign plate, empty.

Life and clutter: coats and scarves on hooks, odd boots, stacked crates and baskets, a tool trolley, a patched rug running along the floor, tangled cables and copper pipes with a wisp of steam, washing on a line across the ceiling, mugs left on ledges, folded blankets, a half-finished repair with an open wall panel, small lamps of different kinds. Dense at the walls, with a clear winding path along the floor.

Colour and light: deep petrol and teal shadows, worn copper, honey-coloured lamps, faded textiles in muted red and mustard. Several small pools of warm light. Painterly volume and atmosphere, plausible shadows.

Avoid: flat frontal view, symmetry, doors facing the viewer straight on, windows, portholes, view into space, planets, plants dominating, hard ink outlines, flat vector shapes, photorealistic CGI, interface elements, frames, borders, characters.
```

### Draft 5

Images 1 to 3: draft 4, workshop, core.

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, warm cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Wide 16:9.

Repaint image 1 in the painting style of images 2 and 3.

Image 1: the scene and layout to keep. Same camera, same composition, same position, size and shape of everything important: the wooden door ajar on the left, the metal door on the right, the cage lift at the bend, the brass speaker horn in the cushioned nook, the two blank sign plates, the rug, the trolley, the washing line, the coats and boots.
Images 2 and 3: other rooms of the same ship. Use them only for the way they are painted: brushwork, simplification, edges, shading, surface finish. Do not copy their objects, layout or colours.

Change only the way it is painted:
- Smooth, simplified, slightly stylised shapes built from broad soft brush strokes and gentle gradients, as in images 2 and 3. Slightly rounder, friendlier forms.
- Remove photographic micro-texture: no rust speckles, scratches, wood grain, leather creases, individual threads or weave. Hint at a material with a few visible brush strokes.
- Matte surfaces with broad soft highlights instead of sharp glossy reflections. Softer local contrast.
- Edges defined by soft, darker painted shading of the same colour, never by black ink lines.
- One dominant colour mood as in the other rooms: muted petrol and teal over walls, ceiling, floor and shadows, with warm honey lamp light as the only strong accent. Reds and mustard textiles become dusty and quiet.
- Fewer tiny details and calmer surfaces, but keep the cosy, busy clutter as clear readable shapes.

Avoid: photorealism, 3D render look, HDR look, hard ink outlines, flat vector shapes, windows, portholes, view into space, writing on the signs, interface elements, frames, borders, characters.
```

### Draft 6 (chosen)

Images 1 to 3: draft 5, draft 4, cabinet.

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, warm cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Wide 16:9.

Paint a version of this corridor halfway between image 1 and image 2.

Image 1: the base. Keep its camera, composition, all objects in the same position, size and shape, its petrol and honey colour mood and its painted character. It is slightly too smooth, plain and evenly lit.
Image 2: the same corridor with too much photographic texture. Take from it only depth and a moderate part of the detail.
Image 3: another room of the same ship. Use it only as the measure for richness of detail, depth of shadow and visible brushwork. Do not copy its objects, layout or colours.

Compared with image 1, add:
- Deeper, darker shadows in corners, under furniture, behind the coats and along the ceiling, so the lamps form distinct warm pools of light.
- Visible, layered brush strokes on walls, floor and metal, with gentle colour variation instead of plain even surfaces.
- Painted detail that explains the objects: plank joints and a few broad grain strokes on the wooden door, rivets and panel seams on walls and metal door, folds and seams in the fabrics, laces on the boots, a simple woven pattern in the rug border, light wear on brass and copper edges.
- A few more small everyday things on the shelves, crates and trolley, clearly readable.

Stay clearly hand-painted: no photographic rust speckles, no scratches everywhere, no individual threads, no sharp glossy reflections. Edges come from soft darker shading of the same colour, never from black ink lines.

Avoid: photorealism, 3D render look, HDR look, cartoon simplification, hard ink outlines, flat vector shapes, windows, portholes, view into space, writing on the signs, interface elements, frames, borders, characters.
```

### Test edit

Image: draft 6.

```text
Edit the attached picture. Change only one small thing: remove the white mug standing at the front left on the cloth. Where it stood, continue the cloth and whatever is directly behind the mug, in the same painting style and light.

Keep everything else exactly as it is: same framing, size, colours, brightness, brush strokes, objects and positions, including the teal mug next to it. Do not repaint, sharpen, recolour or improve any other part. No text, no new objects.
```

### Overlay: Core door open

Image: draft 6.

```text
Edit the attached picture. Change only one thing: the grey metal door on the right now stands wide open.

It has swung inward on its left-hand hinges, so inside the existing copper-edged door frame you see the inner side of the opened door as a narrow, strongly foreshortened panel at the left, and beside it a glimpse of the room behind: soft curved walls in warm rose gold and amber, lit by a gentle glow from a crystal further inside that is itself only partly visible. The door frame keeps exactly its present shape, size and position. A little warm light falls through the doorway onto the floor directly in front of it.

Same hand-painted style: soft painterly brush strokes, soft darker shading for edges, no black ink lines, no photographic texture.

Keep everything else exactly as it is: same framing, size, colours, brightness, brush strokes, objects and positions, including the trolley in front, the small sign plate, the lamp and the nook. Do not repaint, sharpen, recolour or improve any other part. No people, no text, no new objects outside the doorway.
```

### Overlay: lift gate open

Image: draft 6.

```text
Edit the attached picture. Change only one thing: the folding brass gate of the small lift in the distance is now open.

The gate is pushed together into a narrow bundle at the left side of the lift, so you look into the empty lift cabin: a simple small round cabin with warm honey light, wooden back wall and a plain floor, inviting to step in. The outer brass frame, the domed top and the lamps of the lift keep exactly their present shape, size and position.

Same hand-painted style: soft painterly brush strokes, soft darker shading for edges, no black ink lines, no photographic texture.

Keep everything else exactly as it is: same framing, size, colours, brightness, brush strokes, objects and positions. Do not repaint, sharpen, recolour or improve any other part. No people, no text, no new objects.
```
