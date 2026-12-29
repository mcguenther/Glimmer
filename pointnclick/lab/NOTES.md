# Animation lab: notes

Order and questions: [ANIMATION-LAB.md](../ANIMATION-LAB.md). Pictures made with Codex are counted at the end.

## Tools

- `npm run dev:pnc:lab`: the lab on port 4405. `npm run build:pnc:lab`: one HTML file in `dist-pnc/lab` for a private link.
- `node pointnclick/lab/tools/guides.mjs <folder> [figure] [frames]`: pose guides, one phase each and all on one sheet.
- `node pointnclick/lab/tools/record.mjs <file.png|.gif|.mp4> [state] [selector] [seconds]`: a picture or a film of the lab.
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

- `player/Mannequin.vue`: the upper body moves against the hips. `bob` has the wrong sign, so with the hips at their lowest
  the trunk rises by 11 px, and with them at their highest while running it sinks by 12 px. `rig.js` moves both together.
  Not changed here, because `player/` is outside this task.

## Codex pictures

| # | Picture | Attached | Result | Usable |
| --- | --- | --- | --- | --- |
| 1 | [Design A](prompts/design-a.txt), broad old master | none | 1024×1536, clean cut from magenta | yes, first attempt |
| 2 | [Design B](prompts/design-b.txt), tall thin apprentice | none | 1024×1536, clean cut; sleeves came out short instead of too short long ones | yes, first attempt |
| 3 | [Design C](prompts/design-c.txt), small traveller with a cloud of hair | none | 1024×1536, clean cut | yes, first attempt |

3 of about 30 used. codex-cli 0.180.0; the three calls ran at the same time, took under a minute and used about 2 % of the five-hour window.
Drafts lie in `assets-src/pointnclick/raw/` on the owner's laptop, outside Git. All three wait for the owner's choice.

What the designs mean for the walk, judged from the drawings and not tried:

- **A:** short legs under an apron give a short, waddling stride. Hands hide the hips. Little leg to draw wrongly.
- **B:** long thin limbs and bare shins show every fault of the pose, and also every success. Easiest to split into joints.
- **C:** wide trousers hide the knees and swing with each step. Frames can show that, stiff joints hardly. The hair has the most detail to repeat.
