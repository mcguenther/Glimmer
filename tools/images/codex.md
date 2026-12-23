# Painting a playable background with Codex

How the two corridors were made in [#43](https://github.com/mcguenther/Glimmer/issues/43), as a recipe for the next
picture. Prompts, measurements and the lists of drafts: [lower-corridor.md](../../assets-src/stillgrund/lower-corridor.md)
and [upper-corridor.md](../../assets-src/stillgrund/upper-corridor.md).

Codex is a regular image method. The [rules](../../docs/STILLGRUND-ART-DIRECTION.md#painting-with-codex) apply: no API key,
no credits, and the owner sets a number of pictures before the first call. Failed calls count too.

## Needs

- A local session on the owner's computer with the Codex app installed and signed in with ChatGPT. A cloud session
  cannot do this.
- Git Bash and Node for `codex_image.sh`; Python with Pillow and numpy for `codex_patch.py`.
- A folder outside the repository for drafts. Only the chosen picture is committed.

## 1. The picture

```
bash tools/images/codex_image.sh <drafts>/draft-1.png <drafts>/prompt-1.txt [input-picture ...]
```

One call makes one picture in about 50 to 100 seconds and prints the used allowance before and after. The six drafts and
one edit moved the weekly window by about one percentage point.

1. Agree on the view before generating. Three drafts were lost because they copied the symmetrical placeholder. What
   worked: standing in the room, looking along it at an angle, large cropped objects in front, things people left behind.
2. Start with text only until the owner likes the layout. Then pass that draft as the layout and one or two existing
   rooms as style. Say in the prompt what each attached picture is for. For the upper corridor one room as style from
   the first call was enough: three different views, one draft each, and the owner took one unchanged.
3. Ask for more or less detail in a further call with the liked draft as its base.
4. Leave space for everything the player clicks. List every state and object the story needs **before** the picture is
   chosen; adding them later costs one call each.
5. Ask for empty sign plates and no lettering. Names are set in code, in both languages.
6. Show the drafts beside existing rooms. The owner judges the style, not the agent.

The result is about 1672×941. The tool has no size setting, and the existing rooms are 2752×1536.
Whether to enlarge it with a local model is open: [#86](https://github.com/mcguenther/Glimmer/issues/86).

## 2. States as overlays

Codex repaints the whole picture slightly on every edit. Never use an edited picture as it is; cut out the one object.

1. Decide which states need paint. Light, lamps, outlines and darkening are code. Paint only what shows new things,
   such as the room behind an open door.
2. Ask for exactly one change, say that the frame keeps its shape and position, and that everything else stays. Attach
   the original, never an earlier edit.
3. Cut and measure, with an outline just outside the object's frame:

   ```
   python tools/images/codex_patch.py <original.png> <edit.png> <output-folder> "1186,300 1206,225 ..."
   ```

   `measure.py grid` shows pixel coordinates for tracing the outline, `measure.py changes` lists what an edit changed.

4. Look at `compare.png`, then show it to the owner. Both corridor overlays had a mean seam difference of about 10 and
   showed no visible edge. `clearly changed` pixels outside the outline point to changes nobody asked for; the cut
   discards them, unless they touch the outline.
5. Save the patch as WebP. The printed patch box is its position in the picture.

For an object in a 2752×1536 room, attach an enlarged crop around it (16:9, about 1000 px wide) instead of the whole
picture. The result is then sharper than the room instead of softer, and it stays aligned
([devices.md](../../assets-src/stillgrund/devices/devices.md)).

## Light as layers

When a room goes dark or gets a new lamp, the whole picture changes, so a cut-out object is not enough. The Observation
Deck keeps its sharp original and lays only the light over it
([observation-deck.md](../../assets-src/stillgrund/observation-deck.md)):

- **Darker:** `light_layers.mjs shade` divides the repainted picture by the original and saves the result as a small
  picture for `mix-blend-mode: multiply`. It carries no objects, so it also fits every patch of a collected item.
- **Brighter:** the same trick fails for strong light. A nearly black original multiplied up to 18 times shows only its
  noise. `light_layers.mjs cover` cuts out a piece of the repainted picture with soft edges instead. It hides patches
  below it, so items that can be collected there need their own patch from a second edit.
- Check the alignment first. The dark edit had slipped by up to 6 px towards the right edge, the lit one by at most 2.
- Put the soft edge where both pictures are similar, not across a bright object.

## 3. Into the preview

- Write positions in pixels of the picture and turn them into percent in one place:
  [places.js](../playtest-p1/corridor/places.js). Then everything follows the picture at every window size.
- Click areas follow the painted outline ([DoorShape.vue](../playtest-p1/DoorShape.vue)), with at least 44 px for touch.
- Fill the space beside the picture with a blurred copy of it.
- [corridor.spec.js](../../tests/e2e/corridor.spec.js) checks labels and click areas in five window sizes. A tall door
  can lie behind the replies of a conversation, so tests must tap a visible part.

## Figures in moving parts

How Register, Ranke, Pip and the ship's horn were made: [figures.md](../../assets-src/stillgrund/figures/figures.md).

1. Sketch the figure flat, with every part where it belongs. Attach the sketch for the design and one room for the style.
2. Ask for a flat background in a colour the figure does not have (pure green or magenta), and for a visible gap between
   parts that will move. Leave out eyes, lights and mouths: they are code, so they can blink and speak.
3. Cut and split with [codex_cutout.py](codex_cutout.py). Each part keeps the size of the picture, so parts lie on top
   of each other without offsets, and a joint is one point in picture pixels.
4. Check that the figure covers no search item ([figures.test.js](../../tests/content/figures.test.js)).

## Hidden-object rooms: promising, not proven

The standard method ([paint in, take out](../../docs/LEARNINGS.md#images-paint-in-take-out)) also compares two
pictures and keeps only the changed areas, so it fits. Checked with the one existing test edit, a removed mug: the
comparison used by `paint_room.py` (blur 2, threshold 40) found changes at the mug and nowhere else in the picture.

Still open:

- **Size.** Small objects get about 37% of the pixels they have in the existing rooms.
- **Clean removal.** The area around the mug was 221×181 px, larger than the mug, because Codex also changed the cloth
  next to it. Such a patch would alter the scene when the object is collected.
- **Many objects at once** worked at the first try: the arrival airlock lost all ten search objects in one edit, with
  no other clear change ([arrival-room.md](../../assets-src/stillgrund/arrival-room.md)). One room is not yet proof.
- `paint_room.py` calls Gemini through OpenRouter. It cannot take Codex pictures yet.

A sensible test before a whole room: paint one scene with a few small objects, remove them all in one edit, then check
the masks. That is two calls. [#44](https://github.com/mcguenther/Glimmer/issues/44) is the first ticket that would need it.
