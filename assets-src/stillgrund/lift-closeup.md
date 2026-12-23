# Lift close-up: painted with Codex

Close-up of the lift in the lower corridor for [I-04](../../docs/STILLGRUND-ACT-I-REVISION.md) (#28), 2026-12-22.
[lift-closeup.png](lift-closeup.png) is the picture the owner chose. It is the unmodified tool output.
The adventure preview shows it in `tools/playtest-p1/LiftCloseup.vue`. The panel's lamp and the glint of the key are
light drawn in code; the positions are in `tools/playtest-p1/corridor/places.js`.
Steps and tools: [codex.md](../../tools/images/codex.md).

## Tool and size

- Codex CLI 0.167.0-alpha.3.2 from the Codex desktop app, built-in `image_gen` tool, signed in with ChatGPT.
  No API key, no credits.
- Picture size: **1672×941**. Edits 10–12 came back as 1671×941 and `codex_patch.py` scaled them; edit 13 had the full
  size.

## Calls

**13 calls: 11 pictures and 2 failures.** The owner allowed three drafts and three edits, approved six more
draft calls during the session and allowed further pictures for the correction of the key.

| Call | Input pictures | Result |
| --- | --- | --- |
| 1 | lower corridor, workshop, cabinet | First layout. Key much smaller than the keyhole, leaning lever, confused space behind the grille |
| 2–3 | the same, given as relative paths | Failed without a picture |
| 4 (version A) | lower corridor, workshop, cabinet | Liked; the opening behind the grille looked empty and like a puzzle |
| 5 (version B) | lower corridor, workshop, cabinet | Not chosen |
| 6 (machinery) | version A, cabinet, lower corridor | Liked; the key looked free to take |
| 7 (fuse box and lost things) | version A, cabinet, lower corridor | Not chosen |
| 8 (**chosen**: key on a cogwheel) | machinery | Original of all states |
| 9 (key wedged in the cogs) | machinery | Not chosen |
| 10–12 | chosen picture, one edit each | key gone, key in panel, gate open. The key in the panel came in from the right; the owner rejected that |
| 13 | chosen picture | key in panel, coming from the left; used |

Calls 2 and 3 failed with `AbsolutePathBuf deserialized without a base path`: Codex runs in a temporary folder.
Pass absolute paths to `codex_image.sh`.

The other pictures are not in the repository. Version A and the machinery picture were inputs on the way to the
chosen one, so it cannot be regenerated from here.

The weekly allowance went from 74% before the first call to 77% after the last one (whole percent only, may
include other use of the account).

## Files and patch positions

Positions are pixels of the picture, as `x0, y0 – x1, y1` with the right and bottom edge excluded. All WebP files
use quality 92, like the corridor.

**The preview ships an enlarged copy** ([#86](https://github.com/mcguenther/Glimmer/issues/86), 2026-12-23): the picture
is 2752×1549 and the patches are larger by the same factor, WebP quality 86. Positions and sizes here stay in pixels of
the original. The patches at their original size are in git history (commit `8a51657`); enlarge from those or from a
new cut, never from the shipped files:

```
uv run tools/images/upscale.py assets-src/stillgrund/lift-closeup.png --apply plksr --out <folder> --patch <original-size>/lift-gate-open.webp@275,113 --patch <original-size>/lift-key-gone.webp@1140,625 --patch <original-size>/lift-key-in-panel.webp@1010,313
```

| File in `tools/playtest-p1/corridor/` | Position | Size | Seam difference (mean / 95th percentile) |
| --- | --- | --- | --- |
| `lift-closeup.webp` | whole picture | 1672×941 | — |
| `lift-key-gone.webp` | 1140, 625 – 1308, 706 | 168×81 | 22.2 / 68 |
| `lift-key-in-panel.webp` | 1010, 313 – 1161, 425 | 151×112 | 10.0 / 26 |
| `lift-gate-open.webp` | 275, 113 – 816, 903 | 541×790 | 28.6 / 84 |

The patches do not overlap. The higher seam values belong to outlines that cross grille bars and brass edges; no
seam was visible in the enlarged key-gone and gate edges.

Outlines used with `codex_patch.py`:

```
key-gone      1148,658 1170,650 1236,642 1250,632 1286,636 1300,652 1292,672 1270,680 1224,680 1200,692 1190,698 1162,696 1148,676
key-in-panel  1018,366 1028,350 1050,343 1068,345 1080,328 1103,320 1130,327 1146,345 1152,375 1142,397 1124,408 1096,406 1078,408 1064,416 1046,416 1028,406 1018,386
gate-open     287,175 353,143 453,125 553,120 653,128 740,147 807,190 807,845 727,873 633,890 553,895 453,887 353,872 283,848
```

## Outlines of the clickable objects

Points in picture pixels, measured on the chosen picture by eye and checked by drawing them on it.

| Object | Bounding box |
| --- | --- |
| Lift gate | 296, 134 – 800, 882 |
| Control panel | 1004, 136 – 1350, 438 |
| Keyhole (round brass plate) | 1067, 325 – 1140, 399 |
| Maintenance grille (outer frame) | 885, 464 – 1484, 880 |

```
gate      296,182 353,155 453,138 553,134 653,142 740,162 800,195 800,852 727,868 633,878 553,882 453,878 353,866 296,846
panel     1004,188 1024,166 1204,148 1218,137 1262,137 1278,142 1322,136 1344,156 1350,414 1326,438 1024,432 1004,408
keyhole   1103,325 1129,336 1140,362 1129,388 1103,399 1077,388 1067,362 1077,336
grille    890,500 908,473 945,464 1045,466 1445,468 1473,485 1484,515 1484,850 1464,874 1430,880 1020,846 920,828 892,808 885,775
```

The hole inside the plate is about 1093, 342 – 1112, 384. The key behind the grille lies at about
1163, 643 – 1288, 686.

## Known limits

- One grille bar crosses the shaft of the key behind the grille.
- With the key in the lock, the lower slot of the keyhole stays visible below it.
- The faint teal shimmer of the glass tube behind the grille is painted in. All lamps stay code.
- The grille reaches down to about 93% of the picture height. The owner accepted this.

## Prompts

These are the calls that led to the chosen picture, and the three edits.

### Call 4: version A

Images: lower corridor, workshop, cabinet.

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, warm cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Wide 16:9.

Image 1 is the lower corridor of a whimsical, lived-in spaceship. Paint a close-up of the small cage lift at its far end: same brass gate, same materials, same petrol and honey colour mood.
Images 2 and 3 are other rooms of the same ship. Use image 2 only for the way it is painted and image 3 only as the measure for richness of detail and depth of shadow. Do not copy their objects, layout or colours.

The lift of image 1, seen from close: a folding brass gate of upright bars crossed by diamond-shaped lattice, set in a rounded brass frame with a curled ornament on top, in a curved petrol-green wall with copper-trimmed ribs.

View: standing right in front of the wall beside the lift, slightly to one side, looking at it at a gentle angle. Eye level above the control panel, so one looks slightly DOWN into the opening below it. Asymmetrical, with real depth. One consistent perspective for the wall, the panel, the grille and the compartment behind it.

Three clearly separated places:
- Left third, partly cropped by the picture edge: the closed folding brass gate of the lift, the cabin behind it dark.
- Right of centre, in the upper half, about a quarter of the picture wide: an old brass control panel on the curved petrol wall, an upright rectangle with rounded corners. It has one EMPTY keyhole in a round brass plate, one unlit round glass lamp and one worn lever. The lever stands straight upright in a vertical slot, mounted square to the panel, parallel to the panel's sides.
- Directly below the panel, about a quarter of the picture wide: a maintenance opening behind a sturdy metal grille of a few VERTICAL bars with very wide gaps. Behind the bars is a simple, clean, shallow box-shaped compartment: one flat level floor of riveted metal covered in dust, two plain side walls and a plain back wall, all following the same perspective. No pipes, no machinery, nothing else inside. The floor is clearly visible as a broad surface. On it lies one old steel key with a round bow, flat on the floor, catching a glint of warm light: easy to spot, clearly out of reach. A narrow slot between panel and grille shows how it slipped down.

Scale, very important: the key and the keyhole belong together. The key is a big, sturdy old key, clearly the largest thing inside the compartment. The keyhole is small and slim, made exactly for this key: barely wider than the key's shaft and only as tall as the key's teeth. The key's round bow is bigger than the whole keyhole.

The key is pale silvery steel, so it stands out against the dark floor and the brass, and lies completely visible in one wide gap of the grille, not crossed by any bar.

The grille and the key stay above the bottom quarter of the picture. The bottom quarter is quiet, with nothing important in it. Calm wall around panel and grille.
Life at the edges only: a folded blanket on a crate, a coat sleeve, a mug on a ledge, a coil of cable, copper pipes, a corner of the patched rug.
Light: one honey-coloured lamp from the upper right, deep petrol and teal shadows, dusty muted red and mustard textiles.

Painting: broad soft visible brush strokes, matte surfaces, warm islands of light in deep shadows. Edges come from darker shades of the same colour.

Avoid: a second key, magnets, flat frontal view, symmetry, windows, view into space, plants, black ink lines, flat vector shapes, photorealism, 3D render look, interface elements, frames, borders, characters.
```

### Call 6: machinery

Images: version A, cabinet, lower corridor.

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, warm cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Wide 16:9.

Image 1: the base. A close-up of a small cage lift on a whimsical, living, lived-in spaceship, with a brass control panel and a barred maintenance opening with an old steel key in it. Keep its camera, composition, painting style, colour mood and light, and keep the lift gate, the control panel with its keyhole, unlit lamp and upright lever, the blanket on the crate, the coat, the mug, the pipes and the wall lamp in the same position, size and shape.
Image 2: another room of the same ship. Use it only as the measure for richness of detail and depth of shadow. Do not copy its objects, layout or colours.
Image 3: the corridor this lift stands in. Use it only for the world of the ship. Do not copy its layout.

Change only the maintenance opening below the panel. It may be slightly larger. Its empty box becomes the working heart of the lift, an open service bay that tells how this old living ship works:
- two or three large old brass and copper cogwheels of different sizes meshing with each other at the back and side, one with a mended tooth;
- a heavy drive chain over a sprocket running off towards the lift on the left, and a small cable drum;
- a few cloth-wrapped cables in dusty red and mustard, a copper pipe with a small valve wheel;
- one small glass tube with a very faint soft teal shimmer, like something alive;
- signs of long care: a patch of cloth tied around a leaking joint, a small oil can, a rag.
The machinery sits behind and beside the key, deeper in shadow, and reads as a few clear shapes, not as a tangle.

The one old steel key with a round bow lies flat on the dusty floor at the front of the bay, on a calm, uncluttered patch, pale silvery so it stands out, completely visible in one wide gap of the grille and crossed by no bar. It stays as big as in image 1 and clearly belongs to the small keyhole.
The grille in front is sturdy, with only three vertical bars and very wide gaps.
Add a narrow open brass slot in the wall between panel and grille that shows how the key slipped down.

The opening and the key stay well away from the picture edges.

Painting: broad soft visible brush strokes, matte surfaces, warm islands of light in deep shadows. Edges come from darker shades of the same colour.

Avoid: a second key, magnets, flat frontal view, symmetry, windows, view into space, plants, black ink lines, flat vector shapes, photorealism, 3D render look, interface elements, frames, borders, characters.
```

### Call 8: key on a cogwheel (chosen)

Image: machinery.

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, warm cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Wide 16:9.

Image 1: the base. Keep its camera, composition, painting style, colour mood and light. Keep the lift gate, the control panel with its keyhole, unlit lamp and upright lever, the brass slot, the outer frame of the maintenance opening, the blanket on the crate, the coat, the mug, the pipes and the wall lamp in the same position, size and shape.

Change only what is inside the maintenance opening, and its grille. Now it must be obvious at a glance that nobody can simply take the key: it lies far too deep inside.

- The service bay is visibly DEEP, much deeper than it looked: its side walls and floor run far back into the wall in clear perspective, getting darker towards the back.
- The front part of the floor is missing: just behind the grille there is a dark drop into the lift pit, with a chain hanging down into it.
- Far at the back, across the dark gap, one large old brass cogwheel lies HORIZONTALLY like a round table. The key lies flat on top of this cogwheel, caught against one of its teeth, in a small pool of warm light.
- The other machinery of image 1 stays around it, at the sides and back: upright cogwheels, chain, cable drum, pipe with the small valve wheel, the faint teal glass tube, oil can.
- The grille has five sturdy vertical bars, fixed with screws. The gaps are clearly too narrow for a hand, but wide enough to see everything.

There is exactly one old steel key with a round bow, pale silvery so it stands out, seen completely between two bars and crossed by no bar. It is not smaller on the picture than in image 1.

The opening and the key stay well away from the picture edges.

Painting: broad soft visible brush strokes, matte surfaces, warm islands of light in deep shadows. Edges come from darker shades of the same colour.

Avoid: a second key, magnets, a key lying at the front, flat frontal view, symmetry, windows, view into space, plants, black ink lines, flat vector shapes, photorealism, 3D render look, interface elements, frames, borders, characters.
```

### Edit: key gone

```text
Edit the attached picture. Change only one thing: remove the small pale steel key that lies on the flat horizontal cogwheel behind the grille. Where it was, continue the top of that cogwheel with a little dust, in the same warm light, and continue the upright brass bar of the grille in front of it, unbroken, straight and of the same width.

Same hand-painted style: soft painterly brush strokes, soft darker shading for edges, no black ink lines, no photographic texture.

Keep everything else exactly as it is: same framing, size, colours, brightness, brush strokes, objects and positions, including the cogwheel, the other bars and the keyhole on the control panel. Do not repaint, sharpen, recolour or improve any other part. No people, no text, no new objects.
```

### Edit: key in the panel

```text
Edit the attached picture. Change only one thing: a small old steel key with a round bow is now stuck in the keyhole of the round brass plate on the control panel.

Direction, very important: the key comes from the LEFT. Its round bow is to the left of the keyhole and a little below it, outside the lock. From the bow the short shaft runs to the right and slightly upwards, away from the viewer, into the keyhole, where its end and teeth are hidden inside the lock. No part of the key is to the right of the keyhole.

The bow is seen at the same angle as the panel, with a small soft shadow on the plate. It is the same pale silvery steel as the key behind the grille, and its bow is clearly bigger than the keyhole.

Same hand-painted style: soft painterly brush strokes, soft darker shading for edges, no black ink lines, no photographic texture.

Keep everything else exactly as it is: same framing, size, colours, brightness, brush strokes, objects and positions, including the round brass plate, the unlit glass lamp, the lever and the grille with what is behind it. Do not light the lamp. Do not repaint, sharpen, recolour or improve any other part. No people, no text, no other new objects.
```

### Edit: gate open

```text
Edit the attached picture. Change only one thing: the folding brass gate of the lift on the left is now open.

The upright bars and their lattice are pushed together into a narrow bundle at the left side of the round cage, so you look into the empty little lift cabin: a simple small round cabin with warm honey light, a wooden back wall and a plain floor, inviting to step in. The light has no visible lamp. The round brass frame, its two side posts, the curled ornament on top and the base ring keep exactly their present shape, size and position.

Same hand-painted style: soft painterly brush strokes, soft darker shading for edges, no black ink lines, no photographic texture.

Keep everything else exactly as it is: same framing, size, colours, brightness, brush strokes, objects and positions. Do not repaint, sharpen, recolour or improve any other part. No people, no text, no new objects.
```
