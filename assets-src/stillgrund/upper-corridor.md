# Upper corridor: concept

Not painted yet. The owner chose the direction "Sternengang" (night blue, paper lanterns, quiet) on 2026-12-22 and asked
for more dynamic views that say more about the world, the story and the ship. **Limit: five Codex pictures for now.**
Recipe and tools: [codex.md](../../tools/images/codex.md). Lower corridor: [lower-corridor.md](lower-corridor.md).

## Idea

The ship is about four hundred years old, a polite and nervous host, and rehearses its greeting for a world it believes
it has never met. So the lanterns have a reason: a reception is being prepared up here, and overprepared. A garland hangs
half finished above its ladder, and the folded chairs range from tiny to far too big because nobody knows the guests.

- Do not show the planet; the Observation Deck does. Nothing may hint at an earlier visit, which is a later reveal.
- Different from downstairs: cool instead of warm, wide instead of narrow, expectant instead of cluttered.
- Suggested use of the limit: one draft per view, then two pictures to refine the chosen one. States that need paint,
  such as an open door, need a further approval.

## What must be clickable

| Way out | In the preview |
| --- | --- |
| Garden (`arboretum`) | Always open |
| Observatory (`observation-deck`) | Always open |
| Workshop (`workshop`) | Appears once the prism is found, so it is painted closed; code can darken it until then |
| Lift | Leads down, same brass gate as downstairs |

Space for a speech card at the bottom centre and for the three name plates is needed.

## Prompts

Untested. Attach the workshop picture as painting style and a crop of the lift from `lower-corridor.png`
(x 680-870, y 200-500), in this order. Replace `[VIEW]` with one of the views.

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Wide 16:9.

Attached pictures: the first shows a room of the same game. Use it only for the painting technique: soft brush strokes, soft darker shading for edges, no black ink lines, no photographic texture. Do not copy its room, objects or composition. The second shows only the design of the lift.

World: the upper deck of a whimsical, sentient starship that is about four hundred years old and has been lived in the whole time. The ship is a cultured, slightly nervous host. It is secretly preparing a reception for guests from a world it has never met, and it has overprepared: paper lanterns in many shapes on sagging strings, a garland that is only half hung up with the ladder still standing under it, a stack of folded chairs of very different sizes, one far too big and one tiny. Everything has been repaired many times by loving hands: mismatched panels, brass patches, stitched canvas.

[VIEW]

Four ways out must be clearly visible, well separated, uncovered and large enough to click, each at least one tenth of the picture width, except the lift, which may be a little smaller:
1. The garden door: rounded weathered wood in moss green, slightly ajar, soft green daylight and a few vines and leaves creeping out through the gap.
2. The observatory door: tall and narrow, midnight blue with inlaid brass star shapes, closed, a cold violet glimmer along its edges.
3. The workshop hatch: round, heavy, blue-grey steel with scuffed orange paint, firmly closed, thin orange light in its seam.
4. The lift: a brass folding gate in a rounded arch, exactly the design shown in the attached small picture of a lift.
Beside each of the first three hangs one small empty wooden sign plate.

Light and colours: deep night blue and indigo, violet shadows, small warm pools of light from paper lanterns in honey yellow, soft coral and pale mint. Quiet, wondrous and expectant, clearly different from a warm cluttered cellar corridor. Dark areas stay readable, with soft blue reflected light and visible detail.

The lower edge and the area in front stay free of doors. No people, no animals, no robots, no lettering.
```

### A: Lantern well

```text
View: a vertiginous look from high up beside the lift into a tall round stairwell, the heart of the upper deck. The camera is tilted slightly and looks diagonally down and across. A broad wooden ramp with a worn runner spirals along the curved wall and sweeps in a big S through the picture, very close and large at the bottom left, small in the depth. The doors sit at different heights along the spiral: one large at the near right, one across the well at the middle left, one further down. In the middle of the well floats a huge slowly turning cluster of paper lanterns, the unfinished centrepiece of the reception. At the top edge, a round skylight with stars.
```

### B: Along the outer hull

```text
View: a low worm's-eye view from the floor of a passage that runs along the outer skin of the ship and curves strongly upwards and to the right, like the inside of a wave. The left wall and half the ceiling are glass between crooked brass ribs. Through the glass you see the ship itself from outside: its enormous old hull curving away into the distance, covered with mismatched patches, small balconies, chimneys with a little steam and dozens of tiny warm lit windows, a small town on the back of a whale, under a sky of stars. No planet, no nebula, no moon. The right, inner wall carries the doors, large and strongly foreshortened in front, smaller towards the bend, where the lift stands. In front, very large and partly cropped, a fallen paper lantern still glowing and a coil of garland.
```

### C: Bridge in the hull

```text
View: a dramatic diagonal look along a narrow swaying footbridge inside a large dark hall in the hull, seen from slightly above the railing, with the horizon gently tilted. The bridge starts very close at the bottom right, runs to a small round landing in the middle and forks from there to the doors, which sit in little crooked house fronts built into the curved hull wall on several levels, like a hillside village at night. Below the bridge, deep down, softly blurred, the slowly turning old machinery of the ship glimmers like water. A tiny cable basket loaded with lanterns hangs halfway along its rope across the hall. Through a few small portholes in the hull, stars; no planet.
```
