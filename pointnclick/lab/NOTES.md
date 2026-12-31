# Animation lab: notes

Which way gives the most lively figure for work we can afford: frames, joints or both? Pictures made with Codex are counted at the end.
Owner's decision (2026-12-30): joints first, for all figures. The game draws them now (`player/Puppet.vue`); see [PAINTING.md](../PAINTING.md).

## Tools

- `npm run dev:pnc:lab`: the lab on port 4405. `npm run build:pnc:lab`: one HTML file in `dist-pnc/lab` for a private link.
- `node pointnclick/lab/tools/guides.mjs <folder> [figure] [frames]`: pose guides, one phase each and all on one sheet.
- `node pointnclick/lab/tools/record.mjs <file.png|.gif|.mp4> [state] [selector] [seconds]`: a picture or a film of the lab.
- `node pointnclick/lab/tools/paint-walk.mjs`: single frames of a walk with Codex. `guides-saw.mjs`: guides for sawing.
- `python3 pointnclick/lab/tools/align.py|parts.py|work.py` with a file from `plans/`: frames, puppet pieces and phases of work
  from the painted pictures. They need Pillow, numpy and scipy. The line to call each of them is at its top.
- `python3 pointnclick/lab/tools/head.py`: one head for all frames of a walk, with hair that swings. `contact.py`: lays
  finished frames out as a sheet to be repainted.
- `rig.js` holds the mannequin's geometry as pure functions for a figure of any build. Guides, grey frames and painted
  joints all come from it. `SpriteFigure.vue` plays frames and keeps the mannequin's contract (`pose`, `step`).

## How many frames a walk needs (grey figure, no paint)

A double step is 260 px long and takes 0.8 s at walking speed. `Slide` is how far a planted foot drifts before it jumps back
while the body moves evenly. If the body moves only with the frame, the foot never slides, but the whole figure jerks by the same way.

| Frames | Pictures per second | Slide or jerk |
| --- | --- | --- |
| 6 | 7.6 | 43 px |
| 8 | 10.2 | 33 px |
| 12 | 15.2 | 22 px |
| 16 | 20.3 | 16 px |

The owner judges which one looks right. First answer (2026-12-29): a body that jumps with the frame looks jerky even with 16
frames, so all figures now move evenly from the start; the jump stays as a checkbox.

Measured in the page on 2026-12-29, walking: a planted foot moves at most 32 px with 8 frames and 16 px with 16. Running, with
its longer stride, 57 px and 29 px. Whether such a slide disturbs is for the owner's eye.

## For the coordinator

- `player/Mannequin.vue`: the upper body moved against the hips, by up to 12 px, because `bob` had the wrong sign. Changed on
  this branch with the owner's yes (2026-12-29); it is the one line outside the lab's folders.

## Codex pictures

| # | Picture | Attached | Result | Usable |
| --- | --- | --- | --- | --- |
| 1 | [Design A](prompts/design-a.txt), broad old master | none | 1024×1536, clean cut from magenta | yes, first attempt |
| 2 | [Design B](prompts/design-b.txt), tall thin apprentice | none | 1024×1536, clean cut; sleeves came out short instead of too short long ones | yes, first attempt |
| 3 | [Design C](prompts/design-c.txt), small traveller with a cloud of hair | none | 1024×1536, clean cut | yes, first attempt |
| 4 | [Side, front and back](prompts/views.txt) of C | design C | 1672×941, matches the design | yes, first attempt |
| 5 | [Sheet](prompts/walk-sheet.txt), phases 1, 3 … 15 | pose sheet, side view | 1536×1024, all eight poses right, no legs mixed up | yes, first attempt |
| 6 | [Sheet](prompts/walk-sheet-between.txt), phases 2, 4 … 16 | pose sheet, side view | poses right, but head and body in other proportions than in 5 (25 px in height) and simpler shading | not together with 5 |
| 7–22 | [Single frames](prompts/walk-frame.txt) 1 to 16 | one pose, side view | 1024×1536 each; no legs mixed up; steps a little longer than the guide, no rise and fall of the body | yes, all 16 at the first attempt |
| 23 | [Puppet pieces](prompts/parts.txt) | side view | nine pieces; wooden balls painted at the joints, thigh and shin more slender than the design | yes, after cutting the balls off |
| 24 | [Saw, middle](prompts/saw-middle.txt) | pose, side view | saw, grip and knee right; head 20 to 26 px higher than in the phases beside it | replaced by 28; still gives the bench |
| 25 | [Saw, set down](prompts/saw-set.txt) | pose, side view, 24 | a pale smear below the belly; the handle lies over the far hand | yes, after erasing |
| 26 | [Saw, out](prompts/saw-out.txt) | pose, side view, 24 | a third hand below the belly; head about 6 % smaller | yes, after erasing |
| 27 | [Saw, pulled](prompts/saw-pulled.txt) | pose, side view, 24 | clean | yes, first attempt |
| 28 | [Saw, between](prompts/saw-between.txt) | pose, side view, 27 | head within 1 px of 27 | yes, first attempt |
| 29 | [Sheet, fitted](prompts/walk-sheet-fit.txt), phases 2, 4 … 16 | 5, pose sheet | size, colours and shading like 5, but its poses copied too: feet moved half as far as needed or not at all | no |
| 30 | [Sheet, repainted](prompts/walk-sheet-repaint.txt), phases 2, 4 … 16 | frames of 7–22 laid out by `contact.py`, 5 | all eight poses right, painted like 5 | yes, first attempt |

30 of 30 used, no failed call. codex-cli 0.180.0. All 30 together took about 5 % of the weekly allowance; a picture takes about
50 s, and up to five calls ran at the same time. Originals: `assets-src/pointnclick/raw/` on the owner's laptop, outside Git.
A transparent background was not tried: the cut from magenta was clean every time.

## Comparison for the walk to the side

| | Sheet | Single frames | Joints |
| --- | --- | --- | --- |
| Pictures for the walk, usable at the first attempt | 1 for 8 phases, 1 of 1; two sheets do not fit together | 16 for 16 phases, 16 of 16 | 1, after cutting |
| Hand work for each frame | none, by tool | none, by tool | none for each frame; outlines and turning points of 8 pieces once |
| Drift | within the sheet 3 px in the head's height; about 5 % smaller head than the design | height 420 to 424 px, head within 4 px, colour within 7 of 255 | none; knee seam visible, trousers do not swing |
| Largest slide of a flat foot, measured | 31 px (8 phases) | 26 px (16), 35 px (every second frame) | 0 in theory, it follows the way without frames |
| Sharp at double density | no, painted at 1.06; would need enlarging | yes, painted at 3.2 | yes, about 2 |
| Pictures and memory for the whole list | about 20 to 25 pictures; memory as single frames | about 150 pictures, about 260 MB in all, 29 MB for each walk of 16 | about 10 to 15 pictures, about 1.2 MB for each view |

The last row is an estimate: 1.8 MB for each unpacked frame at double density, 16 phases for a walk or run in three views, 4 for a piece of work.
Only the movements in use may be loaded. Codex's allowance is enough: 150 pictures are about a quarter of a week.

## What we learned

- One pose and the approved side view for each call give steady frames. Frames from different calls fit together, different sheets do not.
- Codex keeps the head at the same height in every phase. `align.py` brings the rise and fall back (`bob`, 10 px).
- Work with a tool needs the neighbouring phase as a third picture, or the head jumps. This departs from the brief, which
  asks never to attach another frame; for the walk that rule held.
- Look at every picture of hands in full size: a third hand does not show in a thumbnail.
- Everything that stands still comes from one picture (`still` in `plans/saw.json`), so bench and standing leg never flicker.

- The owner liked the sheet best (2026-12-29), asked for 16 frames, less flicker and hair that moves. The hair was stiff because
  of us: the guides draw it as one fixed ellipse, the prompts ask for the same hair in every frame, and `align.py` lays all heads
  on each other.
- Two sheets do fit together if the second is a repaint: painted figures in the right poses and in the proportions of the first
  sheet as the drawing, the first sheet as the manner. With a grey dummy for the poses Codex copies the poses of the first sheet.
- Hair painted anew in each frame flickers. `head.py` takes one painted head and bends its hair by up to about 6 px, later the
  further out it is, twice in a double step as the body rises and falls.
- What flickers shows when the mean of the even frames is taken from that of the odd ones. That way we found the button 4 px, the
  collar 5 px and the hem 5 px off; the rest is 1 to 2 px at the chest and small differences in the folds.

Sheet of 16 (`compare/traveller-sheet-16`, plans `walk-16.json` and `head-16.json`): a flat foot slides 25 px at most. It is painted
at 1.06 pixels for each pixel of the figure and sharpened, so on a tablet with double density it is softer than the single frames.

Not tried: front and back, turning, standing, blinking, speaking, `SpriteFigure` in the game's own stage, a real tablet.

## Painted poses lit by code (`lab/styles`, 2026-12-31)

One bedroom in eleven manners to switch between. `npx vite --config pointnclick/lab/styles/vite.config.js` (port 4406), the same with `build` for one
HTML file. `cut.py` cuts the sheets, `rooms.js` holds what each picture needs, `?debug` draws those shapes over it.

- How the poses of a film frame move: eight poses of *one* movement on one sheet, the frame as the manner. Played with hard cuts, 130 to
  170 ms for a movement and long holds, plus a small squash on arrival, it reads as a cartoon. Nothing is blended between drawings.
- The walk is the puppet's own walk repainted on two sheets of eight. It advances with the distance walked, 232 units a cycle.
- Walk and poses differ in colour from sheet to sheet. `tuned` evens out hair, jacket, trousers, boots and skin one by one.
- Two waves on one sheet used different hands. Ask for one hand by name, or turn the forearm by code as here.
- Light: the blurred outline gives a relief, the relief a direction. The beam is geometry: a point is lit if the light passing it reaches the
  lit floor. The shadow uses the same direction and starts from a line through both soles. New rooms need a few points, no picture.
- Costs per movement: one sheet, one call. The puppet needs none, but shows its joints next to a painted room.
