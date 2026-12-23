# Cabinet after the resonance: painted with Codex

2026-12-23, [#44](https://github.com/mcguenther/Glimmer/issues/44). When the player returns to the Cabinet after the sound
is tuned, the room has changed: two drawers of the glass cabinet and one drawer of the chest have sprung open, a secret
door in the niche stands open, the niche shelf has slipped and its books have toppled, a roll of paper has fallen and
Register's card box lies tipped over with its index cards across the floor. This replaces the drawn cards of #42
(`scattered-cards.svg`). Only the adventure preview uses it. Whether it is good enough for a release is an owner decision.

## Pictures

The owner approved three. Two were used, both succeeded at the first attempt. Made with the ChatGPT plan, without API key
or credits. The allowance went from 6% to 9% of the 5-hour window and from 80% to 81% of the week (whole percent only).

| File | Input | Result |
| --- | --- | --- |
| [call-1-changed.png](cabinet-resonance/call-1-changed.png) | Enlarged crop of the room as the player finds it on returning | The changed state with five new small objects. 1672×941, no slip |
| [call-2-removed.png](cabinet-resonance/call-2-removed.png) | call-1-changed.png | The same without the five objects. 1671×941, five changed areas and nothing else |

Prompts: [cabinet-resonance/prompts/](cabinet-resonance/prompts/).

**Input.** The scene with the six patches of the first search applied (they are always collected before the change can
appear) and the five targets of the second search in their painted places. Crop 880,917 – 1980,1536 of the 2752×1536
scene, enlarged to 1672×941, so the painting has 1.52 times the resolution of the scene. `build.py` makes it again and
checks it against the checksum in `outlines.json`.

## Layer

```
python assets-src/stillgrund/cabinet-resonance/build.py <work folder outside the repository>
```

It writes [resonance.webp](../../tools/playtest-p1/cabinet/resonance.webp): the whole scene, 2752×1536, transparent
except for the changed region (92 kB, WebP quality 90). `Playtest.vue` passes it as the sign of the search
`stillgrund.cabinet.resonance`, which `Room.vue` already draws over the scene and its patches while that search is open
and unfinished, and fades out when it is complete (Register has tidied up). `placePictures.js` loads it ahead with the
Cabinet. No engine or room data changed.

- **Outline** (`change` in [outlines.json](cabinet-resonance/outlines.json), crop pixels): from the left side of the glass
  cabinet to the left post of the chest, from just below the fossil shelf to the floor, plus the upper left drawer of the
  chest. Blurred by 3 px.
- **Kept clear:** the layer is transparent over every patch of the five targets, grown by 8 scene pixels. It is drawn
  above the patches, so a target under it could not disappear. Measured: layer alpha over each target's mask and patch is 0.
- **Seam:** mean difference 12.4, 95th percentile 33 (crop pixels, 0–255). Visible edges: none found on screenshots.
- **First search:** the layer covers part of the patch areas of `lodestone` and `clockwork-beetle`. It shows them
  removed, as they always are when the layer appears.
- **Size:** the cut is reduced to the scene's own resolution, so it is as sharp as the room. No enlargement needed.

## The five painted extras

Not search targets yet (see below). They stay painted in the layer as part of the disorder. `build.py` also cuts their
removal patches and masks from call 2 into the work folder, so they can become targets without another Codex call.

| Extra | Mask in scene px | Patch box (scene) | Seam mean |
| --- | --- | --- | --- |
| nesting doll, middle drawer | 75×77 | 1173,1131 – 1250,1208 | 6.4 |
| carved elephant, lowest drawer | 135×95 | 1058,1284 – 1192,1382 | 5.2 |
| hourglass, secret cubby | 63×107 | 1452,1105 – 1519,1219 | 3.6 |
| tin soldier, chest drawer | 52×83 | 1747,984 – 1803,1072 | 6.2 |
| violin, floor among the cards | 194×129 | 1316,1389 – 1514,1524 | 6.4 |

Masks: difference above 20 after a blur of 2, closed and grown by 7 px; patches grown by another 7 px and blurred by 3.
A first try with the threshold of `paint_room.py` (40) left ghosts of the hourglass and the violin.

The removal changed nothing else: 0 clearly changed pixels away from the five objects. This is the second room where
removing many objects in one Codex edit worked at the first try ([codex.md](../../tools/images/codex.md#hidden-object-rooms-promising-not-proven)).
The painted doll, hourglass and soldier are smaller than their masks and below 69 px on their short side, so the
[size rule](../../docs/EXPANDED-SEARCHES.md#layered-finds) asks for a human check.

To make them targets: names in both languages, item entries the preview can select (today items come from the mission's
`room.json`), and their patches above the layer, because they lie inside it.

## Limits

- The five targets of the second search stay where the original painting has them (desk, glass cabinet, bottle shelf,
  table, tray). Moving them into the open compartments would need new item data.
- The lowest drawer's front is the carved apron of the cabinet with its leg: it reads as a drawer, but the owner should look.
- Codex's brushwork in the layer is a little smoother than the original's.
- When the search is complete, the whole layer fades away: drawers closed, cards gone. Keeping the open drawers for
  good would need a second layer and a small rule for "search open" instead of "search unfinished".
