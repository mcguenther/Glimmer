# Painted devices: Codex trial

2026-12-23, part of the [Codex trial](../../../docs/STILLGRUND-ART-DIRECTION.md#codex-trial-issue-43). The song console in
the Core and the transmitter in the Workshop had covers, a mount and parts drawn in code. Now their states are painted
into the picture. Only the adventure preview uses them ([devices.js](../../../tools/playtest-p1/devices/devices.js)).
Whether they are good enough for a release is a separate owner decision.

## Pictures

The owner approved five. Four were used, and every call succeeded at the first attempt. The files are the unmodified
tool output (1672×941), made with the ChatGPT plan, without API key or credits. The allowance went from 11% to 15% of
the 5-hour window and stayed at 79% of the week.

| File | Input | Used for |
| --- | --- | --- |
| [console-cover.png](console-cover.png) | Core crop | Cover over the controls until the Core is tidy |
| [console-fork.png](console-fork.png) | Core crop, icon of the tuning fork | Fork in its socket on the left facet, clear of controls and crystal |
| [transmitter-open.png](transmitter-open.png) | Workshop crop | Open hatch with the empty mount. Closed, the painted scene needs no overlay |
| [transmitter-lens.png](transmitter-lens.png) | transmitter-open.png, sketch of the lens | Lens in the mount |

The input was an enlarged crop around the device, not the whole room: 1008×567 px of the scene, scaled to 1680×945.
So the paintings have 1.66 times the resolution of the scene instead of 0.61. The crops start at 911,900 (Core) and
880,500 (Workshop).

## Cutting

`<core>` and `<workshop>` are the scaled crops. Outlines are pixels of the scaled crop; one is 0.6 px of the scene.
Each `patch.png` became a WebP in `tools/playtest-p1/devices/` (quality 90). The lens was cut from the patched hatch
(`patched.png`) with a circle of 36 points around 869,470 with radius 160.

```
python tools/images/codex_patch.py <core> console-cover.png <out> "588,412 600,408 950,408 962,414 996,648 988,662 550,664 546,652"
python tools/images/codex_patch.py <core> console-fork.png <out> "394,236 404,226 422,228 430,240 432,330 438,240 446,228 462,230 468,246 468,385 452,412 456,448 478,466 480,490 462,506 430,508 406,498 400,470 412,452 422,446 422,408 400,388"
python tools/images/codex_patch.py <workshop> transmitter-open.png <out> "490,606 500,556 512,500 540,430 590,368 660,316 740,288 960,284 1064,316 1126,380 1156,470 1164,560 1160,632 1150,660 1010,775 960,798 640,776 336,752 308,735 310,690 400,645"
```

| Patch | Box in the scaled crop | Mean seam difference |
| --- | --- | --- |
| console-cover | 538,400 – 1005,672 | 7.7 |
| console-fork | 386,219 – 489,516 | 23.8, because its outline runs along the fork itself |
| transmitter-open | 300,277 – 1173,806 | 13.0 |
| transmitter-lens | 701,303 – 1038,638 | 7.3 |

- The hatch includes the flat lid below it. Codex moved a line of the lid by a few pixels, which showed at a tighter cut.
- The fork picture also widened the facet a little. The tight cut leaves that out.

## Everything else is code

- The cover slides down behind the lower edge of the console, the hatch opens upwards: `Room.vue`.
- The glow of the running transmitter: `playtest.css`.
- Outlines for marks and clicks: `shape` in `room.json` and `fixture.json`, drawn by `SpotShape.vue`.

## Prompts

### console-cover.png

```text
Edit the attached painting. It shows the console of a whimsical spaceship below a glowing crystal. Make exactly ONE change.

The change: the sloping front panel with the two round knobs and the three vertical sliders is now closed by a sturdy sliding metal cover. The cover fills exactly the area inside the existing raised frame of that front panel, from the frame's upper edge to its lower edge and from its left edge to its right edge, lying slightly recessed in the frame. No knob and no slider is visible any more. The raised frame around it keeps its exact shape and position.

The cover: one slightly curved plate made of the same warm reddish-brown copper as the console, a little darker, with three broad horizontal ribs that follow the perspective of the panel, soft worn highlights on the upper edge of each rib, a few small rivets in the corners and one small recessed oval finger grip in the middle of the lowest third. It catches the warm glow of the crystal from above and has a thin dark gap along the frame. It looks like it has always belonged to the console.

The small facet at the right with the four golden buttons, the crystal, the striped pebble, the star, the shelf, the walls and the floor stay untouched.

The picture must stay exactly as it is everywhere else: same crop, same camera, same scale, same position of every edge, same brushwork, same colours, same light. Do not re-frame, do not zoom, do not add or remove anything else. Landscape format 16:9. No text, no letters, no labels, no numbers, no symbols, no hazard stripes, no light effects, no people.
```

### transmitter-open.png

```text
Edit the attached painting. It shows a big friendly rounded machine in a blue-grey spaceship workshop. Make exactly ONE change.

The change: the arched hatch in the upper front of the machine, the one with the small grip at its lower edge, is now open. Its panel has slid away out of sight. Behind it there is a shallow recess with exactly the arched outline of the hatch. The arched frame around it and the flat silver lid below it keep their exact shape and position.

Inside the recess: a dark steel-blue back wall with soft shadow below the upper edge of the arch, and a few neatly bundled cables and copper pipes at the left and right sides. In the middle stands an EMPTY round lens mount: a sturdy ring of aged brass, seen straight from the front, about half as wide as the recess and nearly as high as the recess, held by a short brass foot, with three small brass claws on its inner edge which are waiting to hold a round lens. Through the empty ring one sees only the dark back wall. No lens, no glass, no glow, no lamp, no screen.

Light: the same cool blue-grey light as the rest, with a small warm orange reflection on the right side of the brass ring from the glowing pipe above.

The picture must stay exactly as it is everywhere else: same crop, same camera, same scale, same position of every edge, same brushwork, same colours, same light. Do not re-frame, do not zoom, do not add or remove anything else. Landscape format 16:9. No text, no letters, no labels, no numbers, no symbols, no hazard stripes, no light effects, no people.
```

### console-fork.png

```text
Edit the first attached painting. It shows the console of a whimsical spaceship below a glowing crystal. Make exactly ONE change.

The second attached picture only shows what the tuning fork looks like: a two-pronged silver tuning fork.

The change: on the plain, empty, sloping copper facet at the LEFT side of the console, left of the front panel with the knobs and sliders, a small round brass socket is now mounted in the middle of that facet. The silver tuning fork stands upright in it, its stem firmly in the socket and its two prongs pointing straight up. The whole fork with socket is about as high as the front panel with the knobs and sliders is wide at half its size: the socket sits in the middle of the left facet, and the prongs end a little above the lower tip of the crystal, in front of the wooden box in the background, clearly to the left of the crystal column. The fork does not cover the crystal, the knobs, the sliders or the striped pebble.

The fork is painted in the same soft painterly brushwork as the console: polished silver with warm golden reflections of the crystal on its right side, a darker left side, and a small soft shadow of the socket on the facet.

The picture must stay exactly as it is everywhere else: same crop, same camera, same scale, same position of every edge, same brushwork, same colours, same light. Do not re-frame, do not zoom, do not add or remove anything else. Landscape format 16:9. No text, no letters, no labels, no numbers, no symbols, no hazard stripes, no light effects, no people.
```

### transmitter-lens.png

```text
Edit the first attached painting. It shows a big friendly rounded machine in a blue-grey spaceship workshop. Its arched hatch is open and shows an empty round brass lens mount with three small claws. Make exactly ONE change.

The second attached picture is only a flat sketch of the lens: round blue-green glass in a slim brass ring, with a clear triangular glass prism in its middle. Take only this design from it and replace the flat look completely with rich painting.

The change: the round lens now sits in the brass mount. It fills the opening of the ring completely, and the three claws hold its edge. The glass is thick and slightly domed, deep teal at the edge and lighter towards the middle, with one soft curved highlight at the upper left. In its middle a clear three-sided crystal prism, point up, with softly painted facets in pale ice blue, violet and mint. The lens is NOT switched on: no glow, no rays, no sparkle stars, only calm glass that reflects the cool light of the workshop and a touch of the warm orange pipe on the right.

The brass mount, its foot, the cables, the copper pipes and the arch stay exactly the same.

The picture must stay exactly as it is everywhere else: same crop, same camera, same scale, same position of every edge, same brushwork, same colours, same light. Do not re-frame, do not zoom, do not add or remove anything else. Landscape format 16:9. No text, no letters, no labels, no numbers, no symbols, no people.
```
