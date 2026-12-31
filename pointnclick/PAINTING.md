# Painting chapter 1

The order for a chat in a **local session on the owner's laptop**, because Codex runs only there. One chat paints one package from
the table below. Read the kit's [AGENTS.md](AGENTS.md), [Painting with Codex](../tools/images/codex.md) and the lab's
[notes](lab/NOTES.md) first. The [scenes](CHAPTER-1.md) and the [plot](STORY.md) say what everything is for.

**Decided by the owner (2026-12-30):** paint now, and make all figures from many pieces that turn at joints. That is the most reliable
way to begin with; figures drawn frame by frame may come later. Plot and script are the owner's own and may be public.

## Rules

- Branch `pnc/painting` from `dev-pointnclick`, or continue it after merging `dev-pointnclick` into it. Push only there; the coordinator takes it over.
- About **30 Codex pictures for each chat**, failed calls included. No API key, no credits. Stop and ask before going beyond.
- Note every picture in the [log](#log): number, prompt file, result, usable or not. Prompts go to `painting/prompts/`, raw pictures to
  `assets-src/pointnclick/raw/`, which stays outside Git. Only finished WebP files are committed.
- Describe the style in words. Never name games, studios or artists in a prompt, and attach only our own pictures.
- **No words in pictures.** Signs stay empty plates; the words come from `texts.json` through `signs`.
- Light beams, glows, particles, shadows and darkness are code (`effects`) or stay SVG on top. Paint things, not light effects.
- Whatever the story changes is a piece of its own, never part of the background. `layout.json` lists the pieces and their conditions.
- Look at every picture in full size, above all at hands. Agents check facts; **the owner judges the looks**.
- Speak German with the owner. End with the briefing from the root [AGENTS.md](../AGENTS.md), with pictures before and after.

## Packages

**First a prototype** (owner decision, 2026-12-30): from the opening to the bridge of light, that is `rooftops`, `bedroom`, `umbrella-shop` and
`light-beam`. All four are painted. Now the owner tries changes of style. Do not paint anything else before that.

| # | Scenes | Figures | Pictures, estimated | State |
| --- | --- | --- | --- | --- |
| 1 | Bedroom, the roofs of the opening | Mika in all views, Bette, the man at the window | 28 | done |
| 2 | Fountain square | Nell, Juno, Tavi (also sitting and holding), conductor, presser | 30 | open |
| 3 | Umbrella shop, light beam, bakery lane, dark stairs | Baker, the man in the shop | 25 | umbrella shop and light beam done, the rest open |
| 4 | Lamp bridge, night bazaar, tailor, winter cabin | Tailor, trader | 25 | open |
| 5 | Workshop, lantern shelf, lost office, cable car | Master, clerk, Funzel | 25 | open |
| 6 | Observatory door, observatory, roof, 14 items, map | none | 25 | open |

## Order in package 1

1. **Models.** `node pointnclick/tools/layout.mjs <drafts> bedroom` writes the scene, the empty background and every piece as PNG.
2. **Look, 5 pictures.** Three clearly different silhouettes for Mika (prompt C), and the bedroom twice (prompt A): once with the
   dark outline our figures have, once without outlines, soft and painterly. **Show all five to the owner and wait for the choice.** Everything
   later follows it. Write the choice down here as *The look*.
3. **Mika.** The chosen design from the side, front and back in one picture, then the pieces (prompt D). Build the figure as below.
4. **Bedroom, then `rooftops`.** Background, then pieces on magenta sheets (prompt B). Put them into the scenes. The beams stay SVG ([light.py](painting/light.py)).
5. **Bette and the man** as figures in pieces, one view each.
6. Checks, before and after pictures, a short film of Mika walking, briefing.

Later packages start with step 1 and attach the bedroom and Mika for the manner. Show one finished scene before painting the rest.

## Scenes

- The model is 16:9 with magenta above the scene; ask for sky, ceiling or beams there and cut them off afterwards (`top` and
  `density` in `layout.json`). Keep the floor line, doors and all places where pieces stand.
- Up to a width of 1700 one picture is enough, enlarged with [upscale.py](../tools/images/upscale.py) to twice the width of the scene. The fountain
  square and the light beam are wider: paint the whole as a draft first, then the left and the right part (each 16:9 at scene height)
  with that draft attached, overlapping by a quarter, and blend them where little happens.
- Pieces that belong together fit on one magenta sheet with generous distances, the largest at least as large as it is shown at double
  density. Keep silhouettes close to the model, or adjust `box`, `baseline`, `footprint`, `shape` and `stand` to what was painted.
- Two states of one thing, such as a window shut and open, come from the same picture: attach the first to paint the second.
- Save as WebP next to `scene.json`, change `src`, delete the SVG that is no longer used. Then run
  `node pointnclick/tools/check-layers.mjs pointnclick/scenes/<scene>` and look at the scene in `npm run dev:pnc`.
- The whole game becomes one HTML file for the private link. Aim at 500 kB for a scene with its pieces.

## Figures in pieces

`figures/<id>/figure.json` describes a figure, `core/puppet.js` moves it, `player/Puppet.vue` draws it. No code is needed for a new one.
`figures/nell` is a complete drawn example of somebody who stands and talks, `figures/traveller` a painted one who walks and runs,
`figures/mika` a painted one with three views, faces, hands and gestures, built by [mika.py](painting/mika.py) from the sheets.

```json
{ "id": "mika", "name": "Mika", "height": 420, "player": true,
  "joints": { "thigh": { "file": "parts/thigh.webp", "size": [72, 112], "pivot": [36, 25] } },
  "views": { "side": { "parts": [
    { "id": "thigh-far", "picture": "thigh", "at": [0, -188], "shade": 0.82 },
    { "id": "head", "picture": "head", "at": [8, -330], "on": "neck" } ] } } }
```

- **`joints`** are the pictures: size as shown and the turning point in it. `lab/tools/parts.py` cuts them from a sheet by a plan and prints this
  block; [its plan for the traveller](lab/plans/parts.json) is the example. Density 2.
- **`parts`** lie from back to front in the resting pose. `at` is where the joint lies: origin between the feet, up is negative, 420
  tall, the side view facing right. `on` is the piece it hangs from. Thighs, shins and feet hang from nothing.
- **Names the code moves:** `thigh-`, `shin-`, `foot-`, `upper-arm-`, `forearm-`, `hand-` each with `near` and `far`, and `chest`, `neck`, `head`.
  Bones are measured from the joints. Near and far may share a picture; `shade` darkens the far one. `hang` below 1 lets a wide
  trouser leg hang.
- **`sway`** in degrees for what swings after the steps: hair, hem, scarf, lantern on a belt.
- **`show`** chooses one piece of a group: `eyes:open`, `eyes:shut`, `mouth:shut`, `mouth:small`, `mouth:open`, `hand-near:relaxed`, `hand-near:point`.
  The first of a group is the usual one. Blinking and speaking happen by themselves.
- **`poses`** name degrees for pieces and states for groups (`{"forearm-near": 44, "hand-near": "point"}`); positive is clockwise.
  `talk` lists the poses that take turns while the figure speaks.
- **Views** of the player: `side`, `toward`, `away`. For people a view stands for a fixed picture: `replaces` names it
  (`"people/nell-sit.svg"` or `"bedroom/bette.svg"`), `frame` is that picture's outline in the figure's own pixels. The scenes stay as they are.
- `gait.walk.stride`, `lift` and `roll` are optional; without them the length of the leg decides.

**Pieces of Mika, side view:** head without eyes and mouth, eyes open and shut, three mouths, hair in two pieces that swing, neck, chest, hips
with the hem in front and behind, upper arm, forearm, four hands (relaxed, holding, open, pointing), thigh, shin, foot. Front and back likewise, with
both legs and arms.

**What makes joints look good** (from the lab): every end round and painted complete under what covers it; upper arm and thigh overlap the next
piece by half their width; no knobs or balls at the joints; the same width on both sides of a joint; folds and pockets away from joints; long
hair, coats and scarves as pieces of their own. The knee seam of the traveller shows where the widths differ: avoid that.
Mika's joints show no seam: arm and leg are painted as **one straight tube each** and cut by code. The lower piece ends in a circle with
its outline, the upper one lies on top and ends in a circle without. Measure the painted width at the joint; half a pixel shows.
The shaft of a boot belongs to the shin, so that the boot bends at the ankle. In the resting pose the bones hang exactly as painted.

`npm run dev:pnc:lab` shows every figure walking, running, standing and speaking; `?figure=<id>` in the game puts any figure that can walk in the
player's place. `lab/tools/record.mjs` makes films.

## Prompts

Adapt them, keep the structure, and say what each attached picture is for.

**A, scene.** Attached: `scene.png`.

> Hand-painted background for a 2D cartoon adventure game, landscape 16:9, high resolution, warm and lovingly playful. *(What the place is, who
> lives there, what they left lying about, time of day, where the light comes from.)* The attached picture gives the layout: keep the floor
> line, the doors and windows and the empty floor where they are; the magenta strip above becomes more of the ceiling. Bent, leaning,
> exaggerated shapes, hardly any straight line, every object readable as a silhouette. *(With a clean dark brown outline of varying width, two
> or three calm tones for each area. / Without outlines, soft visible brushwork.)* Related colours for most of the picture, small accents of the
> complementary colour. Strongest contrast where the player acts. The floor is quiet, evenly lit and empty. Leave out: *(all pieces from
> `layout.json`)*. No people, no lettering, empty sign plates, no frame, no logo.

**B, pieces.** Attached: the painted background, the pieces' models.

> The same world, brushwork, outline and light as in the first attached picture. Paint only these objects, each complete and uncropped, seen as in
> the second attached picture, side by side with wide gaps: *(list)*. One completely flat, pure magenta (#FF00FF) background without shadow, gradient
> or texture; no magenta, pink or violet in the objects. No lettering.

**C, figure.** For people attach the model from `layout.mjs <folder> people/<id>.svg`: clothes, colours and hair stay as they are there.
The lab's [design prompt](lab/prompts/design-c.txt) worked at the first attempt; the owner liked its manner. Mika: about eleven, lives above an umbrella
shop, curious, quick, a little out of place; neither clearly a girl nor a boy; plain clothes of our own with one feature one
recognises from afar. No robe, no badge, no round glasses, no scar, no wand, no pointed hat. Hands free; a small lantern can hang from the belt.

**D, pieces of a figure.** Attached: the approved views. Start from the lab's [prompt for pieces](lab/prompts/parts.txt), with the list above and the
rules for good joints. Head, eyes, mouths and hands go on a sheet of their own, painted larger.

## The look

**Mika is design A** (owner decision, 2026-12-30): lanky, copper-red hair like a flame, freckles, short teal jacket with two brass buttons,
narrow dark brown trousers, far too big mustard-yellow rubber boots. The lantern is Funzel, who only joins Mika at the lantern shelf, so she
is a piece of her own and both hands stay free until then.

**Every figure has three fingers and a thumb** (owner decision, 2026-12-30), as Mika has in the chosen design. Say so in every prompt with hands.

**Scenes are painted in clear shapes, without outlines; figures keep their slim dark outline** (owner decisions, 2026-12-30). The first
painted version had soft visible brushwork; the owner found the many strokes mushy. Now every shape is big and has a crisp edge, and its
colour runs smoothly from light to shadow like airbrush, with a thin cool rim of light. No strokes, grain or paper. Night is told by two
lights: warm from lamps and doorways, cool from the sky. Pieces of a scene are painted like the scene.
[This bedroom](painting/prompts/clear/bedroom-background.txt) is the base: attach it first, for the manner, to every further scene. An older
picture of the same scene goes second, for the drawing. The prompts in `painting/prompts/clear/` are the valid ones.

**Light is never painted into a background.** Where it falls on something, that thing is shown brighter inside a crisp shape; the beam itself is
drawn. [light.py](painting/light.py) does both. Laid over the night in one half-transparent colour, a golden beam turns grey: take the blue
away first (`blend: "multiply"`), then add gold (`"screen"`). Words on a pane are strokes of a finger, never a font (`written` in `signs`).

## Trials of the way of working (2026-12-31)

The owner found all scenes cheap and suspected the pictures we attach. The trials confirm it: 40 descends from 38, 13, 9 and in the end from the
flat vector model, and each step kept its flat wall, the even spacing and the few plain objects. The same room from words alone (55) is far better; the same words with 40 attached (66)
bring the flat stage back. The new words help too: they account for the better light and the lived-in room.
**An attached picture passes on its weaknesses too.** Attach only what is good enough to be copied, and say what to take from it.

- Way of working: bold pencil layout of a *moment of the story* with the figures → painted film frame → the same picture without figures →
  one more picture for each state, such as the window open. Pieces are cut from the differences, so they share light and shadow.
- **Owner decisions, 2026-12-31:** the film frame (E), pushed a little towards the crooked, colourful manner of the third game of the old
  pirate series; B to E are liked too; the bold drawing (G) is out, too simple and its strokes too thick. Figures are lit by code.
  Which of E2, E3 and E4 becomes the manner of the game is open. Until then the game keeps its pictures.
- [lab/styles](lab/styles) shows the bedroom in all manners with Mika walking, lit by code, and compares painted poses with the puppet.
- Where a riddle fixes places, a grey 3D model gives camera and positions: `node pointnclick/painting/room/render.mjs <room.glsl> <out.png> 64 960`.
- Describe light and dark masses, depth and character before the manner. Words such as airbrushed or glowing led to plastic.

## Log

| # | Package | Picture | Attached | Result | Usable |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | [Mika A](painting/prompts/mika-design-a.txt), painted in the lab | none | 1024×1536, clean cut | yes, **chosen** |
| 2 | 1 | [Mika B](painting/prompts/mika-design-b.txt), painted in the lab | none | same | not chosen |
| 3 | 1 | [Mika C](painting/prompts/mika-design-c.txt), painted in the lab | none | same | not chosen |
| 4 | 1 | [Mika's views](painting/prompts/mika-views.txt) | 1, by a relative path | no picture: Codex wants absolute paths | failed |
| 5 | 1 | [Mika's views](painting/prompts/mika-views.txt), side, front, back | 1 | 1672×941, all three equally tall and true to the design | yes |
| 6 | 1 | [Mika's body](painting/prompts/mika-parts-body.txt): head, trunk, one trouser leg, boot | 5 | plain tubes without knobs; eye and mouth are painted into the head, which the figure needs apart | partly |
| 7 | 1 | [Mika's arms](painting/prompts/mika-parts-arms.txt): fist, relaxed and open hand, lantern lit and out | 5 | sleeves greener than the jacket and bulging at the shoulder, both to be corrected while cutting; pointing hand missing | partly |
| 8 | 1 | [Bedroom with outline](painting/prompts/bedroom-outlined.txt) | `background.png` of the model, 5 | layout kept, outline thicker than Mika's | not chosen, too heavy |
| 9 | 1 | [Bedroom without outline](painting/prompts/bedroom-painterly.txt) | `background.png` of the model | layout kept, stairs clearly lead up although the shop lies below | yes, **chosen**, to be revised |
| 10 | 1 | [Mika's head, side](painting/prompts/mika-parts-head-side.txt): bare face, hair in two pieces, eyes, three mouths, neck | head cut from 5 and enlarged, 5 | all nine pieces clean; the face is larger than the hair, evened out by code | yes, first attempt |
| 11 | 1 | [Mika's head, front](painting/prompts/mika-parts-head-front.txt), likewise | head cut from 5 and enlarged, 5 | all eight pieces clean | yes, first attempt |
| 12 | 1 | [Mika, front and back](painting/prompts/mika-parts-front-back.txt): trunks, back of the head, hips, boots, pointing arm | 5 | clean; the sleeve has no bulge and matches the jacket, so all arms use it | yes, first attempt |
| 13 | 1 | [Bedroom, background](painting/prompts/bedroom-background.txt) | 9 | boards and crooked shapes as wished; every place kept; the stairs still climb | yes, without the doorway |
| 14 | 1 | [Bedroom, window](painting/prompts/bedroom-window.txt) shut and both casements open | 13, model of the pieces | empty panes, clean holes; pulled into the painted opening by code | yes, first attempt |
| 15 | 1 | [Bedroom, things](painting/prompts/bedroom-things.txt): bed, bag, moth, cord | 13, model of the pieces | clean; a little too bright for the night, darkened by code | yes, first attempt |
| 16 | 1 | [Bedroom, doorway](painting/prompts/bedroom-doorway.txt) alone, enlarged | the doorway cut from 13 | the arch sits exactly where it was; "no steps visible, light from below" reads as stairs going down | yes |
| 17 | 1 | the same once more | the same | just as good | spare |
| 18 | 3 | [Umbrella shop, background](painting/prompts/shop-background.txt) | 13, `scene.png` empty | every place kept; a tap although forbidden, removed by code | yes, first attempt |
| 19 | 3 | [Shop, furniture](painting/prompts/shop-furniture.txt): cabinet shut and open, counter | 13, model of the pieces | both cabinets match in size and shape | yes, first attempt |
| 20 | 3 | [Shop, umbrellas](painting/prompts/shop-umbrellas.txt): tub, hook, rain, parasol, bowl, nervous one, table | 13, model of the pieces | violet and pink things need `cut_violet` in [sheets.py](painting/sheets.py) | yes, first attempt |
| 21 | 3 | [Shop, vase](painting/prompts/shop-vase.txt), flowers twice, cork with key | 13, model of the pieces | the tube in one flat colour lets code fill in water and cork: three states from one picture | yes, first attempt |
| 22 | 3 | [Black umbrella](painting/prompts/shop-black.txt) for the bag | 19 | matches the one in the cabinet | yes, first attempt |
| 23 | 1 | [Roofs](painting/prompts/rooftops-background.txt), whole | 13, `scene.png` | clean; attic about 50 px higher than in the model, `scene.json` follows it | yes, first attempt |
| 24 | 1 | [The shop from nearer](painting/prompts/rooftops-shop.txt) | cut from 23 and enlarged | lies on the original within a few pixels, adds shingles and grain | yes, first attempt |
| 25 | 1 | [Attic lit](painting/prompts/rooftops-attic-lit.txt) | cut from 24 and enlarged, 13 | the room behind the panes matches the bedroom | yes, first attempt |
| 26 | 1 | [Attic dark](painting/prompts/rooftops-attic-dark.txt) | 25 | same picture within a pixel | yes, first attempt |
| 27 | 1 | [Attic found](painting/prompts/rooftops-attic-found.txt) | 25 | same picture within a pixel | yes, first attempt |
| 28 | 3 | [Light beam, the whole](painting/prompts/light-beam-draft.txt) | 13, `scene.png` | the town fills the full height, so the draft became the right part as it is | yes, first attempt |
| 29 | 3 | [Light beam, left part](painting/prompts/light-beam-left.txt), with the whole draft attached as well | left strip of 28 on magenta, 28 | painted the whole land again with a second town | no |
| 30 | 3 | the same, without the draft and with "only sky and forest" | left strip of 28 on magenta | continues the draft without any shift; blended over the shared two fifths | yes |
| 31 | 1 | [Bette](painting/prompts/bette-design.txt), whole figure | front view cut from 5, `bette.png` | true to the model; the mug is in the other hand | yes, first attempt |
| 32 | 1 | [The little man](painting/prompts/man-design.txt), whole figure | front view cut from 5, `man-outside.png` | true to the model | yes, first attempt |
| 33 | 1 | [Bette's body](painting/prompts/bette-parts-body.txt): gown, belt ends, sleeve, three hands, hand with mug, boots | 31 | all pieces clean; the open cuff lets the hand come out without a seam | yes, first attempt |
| 34 | 1 | [The man's body](painting/prompts/man-parts-body.txt): coat, sleeve, three hands, hand with list, bag, legs | 32 | all pieces clean; the fist with the bag shows four alike knuckles | yes, first attempt |
| 35 | 1 | [Bette's head](painting/prompts/bette-parts-head.txt): face, hair in two pieces, bun, eyes, spectacles, three mouths, neck | head cut from 31 and enlarged, 31 | clean; scales differ a little, evened out by code | yes, first attempt |
| 36 | 1 | [The man's head](painting/prompts/man-parts-head.txt): face, hair, cap, moustache, eyes, three mouths | head cut from 32 and enlarged, 32 | clean; scales differ a little, evened out by code | yes, first attempt |
| 37 | 1 | [The long list](painting/prompts/man-parts-scroll.txt) in both hands, for the light beam | 32, `man.png` | clean; the wrists are cut off by code | yes, first attempt |
| 38 | 1 | [Bedroom, plain](painting/prompts/clear/bedroom-plain.txt), trial | 13 | strokes gone, but flat | not chosen |
| 39 | 1 | [Bedroom, lined](painting/prompts/clear/bedroom-lined.txt), trial | 13 | lines make the room heavy again | not chosen |
| 40 | 1 | [Bedroom, clear](painting/prompts/clear/bedroom-background.txt): lamp off with a cord, stairs with a handrail | 38 | crisp and calm, every place kept | yes, **chosen**, base of all others |
| 41 | 1 | [Window](painting/prompts/clear/bedroom-window.txt) | 40, 14 | clean holes | yes, first attempt |
| 42 | 1 | [Things](painting/prompts/clear/bedroom-things.txt), with a school satchel | 40, 15 | clean | yes, first attempt |
| 43 | 3 | [Shop](painting/prompts/clear/shop-background.txt): seven steps seen from the front, no tap | 40, 18 | stairs read at once; two umbrellas half hidden by a lamp, removed by code | yes, first attempt |
| 44 | 1 | [Roofs](painting/prompts/clear/rooftops-background.txt): moon behind a cloud, long sign, yellow parasol | 40, 23 | every place kept | yes, first attempt |
| 45 | 3 | [Light beam, right part](painting/prompts/clear/light-beam.txt) | 40, 28 | clean | yes, first attempt |
| 46–48 | 3 | [Furniture](painting/prompts/clear/shop-furniture.txt), [umbrellas](painting/prompts/clear/shop-umbrellas.txt), [vase](painting/prompts/clear/shop-vase.txt) | 40 and 19, 20, 21 | clean; the tube's colour is new in the script | yes, first attempts |
| 49 | 3 | [Light beam, left part](painting/prompts/clear/light-beam-left.txt) | left strip of 45 on magenta | no seam | yes, first attempt |
| 50 | 1 | [The shop from nearer](painting/prompts/clear/rooftops-shop.txt) | cut from 44 and enlarged | lies on the original | yes, first attempt |
| 51 | 3 | [Black umbrella](painting/prompts/clear/shop-black.txt) for the bag | 46 | clean | yes, first attempt |
| 52–54 | 1 | Attic [lit](painting/prompts/clear/attic-lit.txt), [dark](painting/prompts/clear/attic-dark.txt), [found](painting/prompts/clear/attic-found.txt) | cut from 50 and enlarged; 52; 52 | all three lie on each other | yes, first attempts |
| 55 | 1 | Trial A, [words only](painting/prompts/trials/a-words.txt) | none | depth, one path of light, a lived-in room; far better than 40 | yes |
| 56 | 1 | Trial F, [miniature set](painting/prompts/trials/f-miniature.txt) | none | convincing, but a photograph beside drawn figures | no |
| 57 | 1 | Trial D, [drawing](painting/prompts/trials/d1-drawing.txt) | none | clean pencil layout with light laid in | yes |
| 58 | 1 | Trial E, [film frame](painting/prompts/trials/e-frame.txt) | 5, 32 | room, light and figures belong together; poses act | yes |
| 59 | 1 | Trial D, [painted](painting/prompts/trials/d2-paint.txt) | 57 | follows the drawing exactly, a little tidy | yes |
| 60 | 1 | Trial C, [light sketch](painting/prompts/trials/c-light.txt) | blurred colour sketch | the pattern of light is kept, forms are free | yes |
| 61 | 1 | Trial B, [grey model](painting/prompts/trials/b-blockout.txt) | picture of the 3D model | window, door, bed and camera sit where the model has them | yes |
| 62 | 1 | Trial E, [without figures](painting/prompts/trials/e2-empty.txt) | 58 | lies on 58 within two pixels; what was hidden is completed | yes |
| 63 | 1 | Trial E, [window open](painting/prompts/trials/e3-open.txt) | 62 | only the window has changed | yes |
| 64 | 1 | Trial G, [bold drawing](painting/prompts/trials/g1-drawing.txt) with figures | 5, 32 | sweeping shapes, wit | yes |
| 65 | 1 | Trial G, [painted](painting/prompts/trials/g2-paint.txt) | 64, 5, 32 | clear shapes, closest to what the owner asks for; the stairs lead up, the cord became a rod | yes, to be revised |
| 66 | 1 | [Control](painting/prompts/trials/h-control.txt): the words of 55 with the old picture attached | 40 | better light and more life than 40, but the flat wall, pipe-like beams and centred window are back | no |
| 67 | 1 | [The film frame pushed hard: swinging wood in bands of green and violet, curled clouds](painting/prompts/trials/i1-pushed.txt) | E, Mika, the man | figures kept, every place kept | yes, E3 |
| 68 | 1 | [The same moment composed anew in that manner](painting/prompts/trials/i2-anew.txt) | Mika, the man | own room, richest of all; embroidered umbrella, ivy | yes, E4 |
| 69 | 1 | [The bold drawing without figures, thin cord](painting/prompts/trials/g3-empty.txt) | G | clean | only to compare |
| 70 | 1 | [Mika at the lamp, eight poses of one movement](painting/prompts/trials/m1-cord.txt) | E's Mika | all hands right; feet and size agree within a few pixels | yes, first attempt |
| 71 | 1 | [Mika's walk, phases 1, 3 … 15 of 16](painting/prompts/trials/m2-walk.txt) | guide from the puppet, E's Mika | every phase met; jacket greyer, evened out by code | yes, first attempt |
| 72 | 1 | [the phases between](painting/prompts/trials/m3-walk-between.txt) | guide from the puppet, the sheet before | fits the first sheet; same correction | yes, first attempt |
| 73 | 1 | [The film frame pushed a little](painting/prompts/trials/i3-between.txt) | E, Mika, the man | every place kept | yes, E2 |
| 74–76 | 1 | [E2, E3 and E4 without figures]((painting/prompts/trials/e2-empty.txt) | the frame itself | figures gone, places kept | yes |
| 77 | 1 | [The man, eight poses](painting/prompts/trials/m4-man.txt) | E's man | one wave has the cap on the head and in the hand as well | seven of eight |
| 78 | 1 | [Mika standing, blinking, waving, talking, from behind](painting/prompts/trials/m5-stand.txt) | E's Mika | the two waves use different hands; the second half of the wave is made by code | yes, first attempt |

The bedrooms were painted after the empty background instead of `scene.png`, so that the chosen one can serve as the background itself.

**One figure for several pictures:** the man has a view for each picture he `replaces` ([man.py](painting/man.py)). The replaced SVGs stay in
their scenes, because their names are the key; whoever changes a `box` changes the `frame`, unless the shape stays the same.

**Items for the bag** are cut from the same sheets by [shop.py](painting/shop.py), so that they look like the thing that was taken.

**Where the camera moves in,** paint the scene again from nearer, with the enlarged crop attached, and lay it on the wide picture
([rooftops.py](painting/rooftops.py)). That stays sharp at twice the size without the enlarging model.

**Repairing a part:** cut it out, enlarge it, have only that part painted again and set it in with [bedroom.py](painting/bedroom.py), the seam
running through something wooden. That kept the rest of the picture. The same script cuts, darkens and glazes the pieces and paints their
shadows. The background is stored at its painted size, 1672 wide, without the enlarging model.
