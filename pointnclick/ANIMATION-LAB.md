# Animation lab: can Codex draw our figure frame by frame?

Status: ready to start (2026-12-29). For a chat of its own in a **local session on the owner's laptop**, because Codex runs
only there. Read the kit's [AGENTS.md](AGENTS.md) and [Painting with Codex](../tools/images/codex.md) first.

**Question to answer:** which way gives the most lively figure for work we can afford?

- **Frames** (the owner's favourite): every phase of a movement is a picture of its own, a sprite.
- **Joints:** painted limbs that code moves, with whole hands, heads and mouths to swap. Also fine with the owner.
- **Mixed:** frames for the body, with a head or mouth on top for speaking and blinking.

Do not decide this from single pictures. Build a small lab in which the owner sees the variants walk side by side.

## Frame of the work

- Branch `pnc/animation-lab` from `dev-pointnclick`. Push only there; the coordinator takes it over.
- Your folders: `pointnclick/lab/` (page, tools, notes) and `pointnclick/figures/<id>/` (pictures and data of a figure).
  Change `player/`, `core/` and `scenes/` only where a figure is plugged in, and name those lines in the handoff.
- About **30 Codex pictures** for this chat, failed calls included. No API key, no credits. Count in `lab/NOTES.md`:
  picture, prompt, attached pictures, result, usable or not. Stop and show the owner before going beyond.
- The lab is a preview of its own (`npm run dev:pnc:lab` on a free port) and never part of the game's build.
- Few tests: at most one for the contract of a figure's data. Look at pictures and moving previews for the rest.
- Speak German with the owner; code, notes and commits in English. End with the owner briefing from the root `AGENTS.md`.

## The test figure

Changed by the owner on 2026-12-29: no carpenter any more. The new game is about a pupil of about eleven at a school of light
magic, see the [plot](STORY.md). The figure carries a small, vain lantern. The clothes are plain and our own: no robes with
badges, no round glasses, no scar, no wand, no pointed hat. The late shadow is code, not paint. Offer three clearly different
silhouettes. World and figure are our own: describe the style in words, never name games, studios or artists in a prompt,
and attach no pictures from other games.

Style: modern, high resolution, hand-painted, lovingly playful. Large head, expressive hands and face, bent and exaggerated
shapes, clean dark outline of varying width, soft light from the upper left. Few small patterns, straps and buttons:
every detail has to look the same in every frame.

## What is known and what is not

- Codex makes still pictures. It has no animation tool that we know of, so timing, alignment and playback are our code.
- Reports from users, not tested by us: a whole sheet asked for in one go often repeats poses or mixes up left and right
  legs. One frame per call, with a picture of the pose and a picture of the figure attached, is steadier. Newer versions are
  said to manage a sheet from one reference. Note which version made the pictures.
- Our own experience: every edit repaints the whole picture slightly. Expect colours, size and details to drift from frame
  to frame. Attach the same approved figure to every call, never the previous frame.
- The figure is 420 px tall at full size and shown at up to twice the density. One call delivers about 1672×941 or 1024×1536.
  Eight figures in one picture are therefore too small and need [enlarging](../tools/images/codex.md); measure it.
- A transparent background may work now. Try it once; otherwise use flat green or magenta and `tools/images/codex_cutout.py`.

## Order

1. **Pose guides, without Codex.** `core/gait.js` and `player/Mannequin.vue` already draw an exact walk and run. Render
   them as guide pictures: one phase each, and all phases on one sheet with equal cells and a floor line. Colour near and
   far limbs clearly differently, so that left and right cannot be mistaken.
2. **The lab page.** It plays any figure on the spot and walking through `scenes/yard`, with speed, single steps, the
   previous frame shining through, the anchor point, light and dark background, and two or three variants side by side. Feed it
   with the grey mannequin's own frames first. That shows how many frames a walk needs before a single picture is painted:
   compare 6, 8, 12 and 16.
3. **Design (about 4 pictures).** Three silhouettes, then the chosen one from the side, the front and the back in one
   picture. **Show the owner and wait for the choice.**
4. **Walk to the side, three ways (about 12 pictures).**
   - A sheet of 8 phases in one picture, with the pose sheet and the figure attached; at most two attempts.
   - The same 8 phases, one call each, with one pose and the figure attached.
   - Joints: one or two pictures with separated parts, cut and moved by the mannequin's geometry.
5. **One piece of work (about 5 pictures)** with the better method: raise the lantern, two or three phases
   of casting light, lower it again. Hands holding things are the hard part.
6. **Compare and recommend.** What remains is reserve.

## Making frames usable

- **Align by tool, not by eye.** Cut out each frame, put the floor line and the hip on the anchor, correct the size by
  the height of the head, and adjust brightness and colour to the approved figure. Print the remaining differences.
- **Feet must not slide.** The frame follows the distance walked, never the time: `phase = travelled / stride`. With few
  frames a planted foot still slides between two of them, because the body moves on evenly. Compare: moving the body only when
  the frame changes, as the classics did, against moving it evenly with more frames.
- **Left and right:** mirror the side view first. A lantern that changes sides may be acceptable; show it to the owner.
- **Memory on a tablet:** a picture takes width × height × 4 bytes once it is unpacked, whatever its file size. Add it up for
  all movements in the list below, and keep only the needed ones loaded.

## Contract of a figure

A figure has to take the mannequin's place without the stage noticing: origin between the feet, 420 px tall, and
`pose({ facing, travelled, walking, running })`, which returns true while it still changes. Read the current
`player/Mannequin.vue` on the day you start: footsteps report themselves from there too. Put stride, frames, anchors
and sizes into `figures/<id>/figure.json`, not into code, so that the next figure needs only pictures and data.

## Comparison

One table and one moving preview for the owner:

| | Sheet | Single frames | Joints |
| --- | --- | --- | --- |
| Pictures needed for the walk, usable at the first attempt | | | |
| Hand work for each frame, in minutes | | | |
| Drift of face, clothes, size and colour | | | |
| Feet: largest slide in pixels | | | |
| Sharp at double density | | | |
| Pictures and memory for the whole list | | | |

The whole list: standing with a blink; walking and running to the side, towards us and away; turning; reaching high, level
and low; taking and showing something; speaking and listening with three moods; casting light with the lantern, picking up, being startled, sneaking.

The owner judges how lively it looks. Agents report measurements and do not declare a winner on looks.
