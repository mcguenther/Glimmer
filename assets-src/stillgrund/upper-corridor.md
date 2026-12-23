# Upper corridor: "Sternengang"

[upper-corridor.png](upper-corridor.png) is the draft the owner chose on 2026-12-22, view B along the outer hull. It is
the unmodified tool output. The adventure preview uses a WebP copy of it (`tools/playtest-p1/corridor/upper.webp`).
That copy is enlarged to 2752×1549 with `tools/images/upscale.py --apply plksr`
([#86](https://github.com/mcguenther/Glimmer/issues/86), 2026-12-23).
Whether it is good enough for a release is a separate owner decision, as for the [lower corridor](lower-corridor.md).
Recipe and tools: [codex.md](../../tools/images/codex.md).

## Idea

The ship is about four hundred years old, a polite and nervous host, and rehearses its greeting for a world it believes
it has never met. So the lanterns have a reason: a reception is being prepared up here, and overprepared. A garland hangs
half finished on its ladder, and the folded chairs range from tiny to far too big because nobody knows the guests.

- Do not show the planet; the Observation Deck does. Nothing may hint at an earlier visit, which is a later reveal.
- Different from downstairs: cool instead of warm, wide instead of narrow, expectant instead of cluttered.

## Drafts and usage

The owner allowed five pictures. **Three were used**, one per view. Every call succeeded and returned one picture of
1672×941. The owner took B as it is; two pictures of the limit are unused.

| Draft | View | Result |
| --- | --- | --- |
| A | Lantern well, from high up | Not chosen |
| B | Along the outer hull, from the floor | **Chosen**, no refinement |
| C | Bridge in the hull | Not chosen |

Drafts A and C are not in the repository. A call took about 100 seconds, including the two readings of the allowance.

| Allowance | Before | After three drafts |
| --- | --- | --- |
| 5-hour window | 12% | 16% |
| Weekly window | 73% | 73% |

The display only shows whole percent and may include other use of the account.

## Ways out

Positions are pixels of the picture; sizes on screen are those at the smallest tested window, 1024×768.

| Way out | Click area in the picture | At 1024×768 | In the preview |
| --- | --- | --- | --- |
| Garden (`arboretum`) | 864, 330 – 1090, 694 | 138×223 | Always open |
| Observatory (`observation-deck`) | 1146, 232 – 1276, 710 | 80×293 | Always open |
| Workshop (`workshop`) | 1328, 192 – 1660, 660 | 203×287 | Unlit and without a name until the prism is found |
| Lift | 615, 474 – 736, 664 | 74×116 | Leads down |

- Doors and hatch follow the painted outline. They are placed in `tools/playtest-p1/corridor/places.js`, the lift in the
  styles of `Playtest.vue`. The lantern in front of the hatch is not part of its click area.
- The painted plates hang at an angle and are too small for the room names. The plates set in code cover them.
- The dark hatch is code: a multiplied blue over the painted one, which puts out the light in its seam.
- The lift gate is painted closed and stays closed. An open gate, open doors or other states that need paint would each
  cost a call and need the owner's approval.

## Prompt

Attached in this order: `rooms/workshop/scene.webp` of the mission as painting style, saved as PNG, and a crop of the lift
from `lower-corridor.png` (x 680–870, y 200–500).

### B (chosen)

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Wide 16:9.

Attached pictures: the first shows a room of the same game. Use it only for the painting technique: soft brush strokes, soft darker shading for edges, no black ink lines, no photographic texture. Do not copy its room, objects or composition. The second shows only the design of the lift.

World: the upper deck of a whimsical, sentient starship that is about four hundred years old and has been lived in the whole time. The ship is a cultured, slightly nervous host. It is secretly preparing a reception for guests from a world it has never met, and it has overprepared: paper lanterns in many shapes on sagging strings, a garland that is only half hung up with the ladder still standing under it, a stack of folded chairs of very different sizes, one far too big and one tiny. Everything has been repaired many times by loving hands: mismatched panels, brass patches, stitched canvas.

View: a low worm's-eye view from the floor of a passage that runs along the outer skin of the ship and curves strongly upwards and to the right, like the inside of a wave. The left wall and half the ceiling are glass between crooked brass ribs. Through the glass you see the ship itself from outside: its enormous old hull curving away into the distance, covered with mismatched patches, small balconies, chimneys with a little steam and dozens of tiny warm lit windows, a small town on the back of a whale, under a sky of stars. No planet, no nebula, no moon. The right, inner wall carries the doors, large and strongly foreshortened in front, smaller towards the bend, where the lift stands. In front, very large and partly cropped, a fallen paper lantern still glowing and a coil of garland.

Four ways out must be clearly visible, well separated, uncovered and large enough to click, each at least one tenth of the picture width, except the lift, which may be a little smaller:
1. The garden door: rounded weathered wood in moss green, slightly ajar, soft green daylight and a few vines and leaves creeping out through the gap.
2. The observatory door: tall and narrow, midnight blue with inlaid brass star shapes, closed, a cold violet glimmer along its edges.
3. The workshop hatch: round, heavy, blue-grey steel with scuffed orange paint, firmly closed, thin orange light in its seam.
4. The lift: a brass folding gate in a rounded arch, exactly the design shown in the attached small picture of a lift.
Beside each of the first three hangs one small empty wooden sign plate.

Light and colours: deep night blue and indigo, violet shadows, small warm pools of light from paper lanterns in honey yellow, soft coral and pale mint. Quiet, wondrous and expectant, clearly different from a warm cluttered cellar corridor. Dark areas stay readable, with soft blue reflected light and visible detail.

The lower edge and the area in front stay free of doors. No people, no animals, no robots, no lettering.
```

### A and C (not chosen)

The same prompt with another view.

```text
View: a vertiginous look from high up beside the lift into a tall round stairwell, the heart of the upper deck. The camera is tilted slightly and looks diagonally down and across. A broad wooden ramp with a worn runner spirals along the curved wall and sweeps in a big S through the picture, very close and large at the bottom left, small in the depth. The doors sit at different heights along the spiral: one large at the near right, one across the well at the middle left, one further down. In the middle of the well floats a huge slowly turning cluster of paper lanterns, the unfinished centrepiece of the reception. At the top edge, a round skylight with stars. The lift stands on its own small landing in the upper middle, across the well, fully visible.
```

```text
View: a dramatic diagonal look along a narrow swaying footbridge inside a large dark hall in the hull, seen from slightly above the railing, with the horizon gently tilted. The bridge starts very close at the bottom right, runs to a small round landing in the middle and forks from there to the doors, which sit in little crooked house fronts built into the curved hull wall on several levels, like a hillside village at night. Below the bridge, deep down, softly blurred, the slowly turning old machinery of the ship glimmers like water. A tiny cable basket loaded with lanterns hangs halfway along its rope across the hall. Through a few small portholes in the hull, stars; no planet. The lift stands on the round landing in the middle, fully visible.
```
