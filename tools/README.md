# Asset tools

Python scripts from the asset spike (see `docs/LEARNINGS.md`). They run where the OpenRouter and
ElevenLabs API keys are injected by a proxy, or with keys in the environment (adjust the headers).
Requirements: Python 3, `requests`, `Pillow`, `numpy`, `scipy`, `ffmpeg`.

| Script | Purpose |
|---|---|
| `images/paint_room.py` | **Standard:** build one hidden-object room from `plan.json` with paint-in (see below) |
| `images/build_room.py` | Old grid method; still the only script with `spots` and `cover` steps (see below) |
| `images/cutout.py` | **After every export:** cut each object cleanly out of its room for the flight and the list icon; local models, no cost (see below) |
| `images/or_image.py` | Generate or edit an image (OpenRouter, `google/gemini-nano-banana-2.1`, 2K via `--size 2K`) |
| `images/place_items.py` | Old single-item experiment. Do not use for new rooms: its vision QA is no longer allowed |
| `images/codex_image.sh`, `images/codex_patch.py` | Paint a background and its states with Codex on the ChatGPT plan; recipe in [images/codex.md](images/codex.md) |
| `images/upscale.py`, `images/upscale.html` | Enlarge Codex pictures and their patches with a local model, or compare models; needs `uv` and an Nvidia card or Apple Silicon, no cost; recipe in [images/codex.md](images/codex.md#size-measure-then-enlarge) |
| `check/picture_sizes.mjs` | Play the walkthrough and list every picture that is shown larger than its pixels allow: `node tools/check/picture_sizes.mjs` |
| `images/measure.py` | Read pixel coordinates off a grid, or list where an edit changed a picture and whether it slipped |
| `images/diff_mask.py` | Changed region between two images: heatmap, mask, sprite |
| `text/lines.js` | Print all mission lines of one character: `npm run lines -- --speaker pip [--room cabinet] [--lang de]` |
| `audio/el_design.py` | ElevenLabs voice design (v3): description → 3 preview voices |
| `audio/voice_mission.py` | Record every line of a mission (ElevenLabs v3, voices and effects from `assets-src/missions/<mission>/voices.json`); re-records only changed lines (`voices.lock.json`). `--adventure` takes the lines of Act I, `--dry-run` only counts |
| `audio/el_tts.py` | ElevenLabs speech with word timestamps → mp3 + `.words.json` subtitle cues |
| `audio/seed_voice.py` | Seed Audio voice design from a description (OpenRouter) |
| `audio/seed_clone.py` | Seed Audio: new line in the voice of a reference recording |
| `audio/or_music.py` | Lyria 3 Pro music (OpenRouter, streaming) |
| `audio/music.py` | Mission music: Lyria drafts from `assets-src/missions/<mission>/music.json`, trim/fade/normalize to −22 LUFS, install a draft as `audio/music/<track>.mp3` |
| `audio/ear.py` | Let Gemini listen to an audio file and answer a JSON question |

Rooms are built with **paint-in** (`images/paint_room.py`, see `docs/LEARNINGS.md`). The grid method is outdated.
Output goes straight into `public/missions/<mission-id>/` in the layout of `docs/STRUCTURE.md`.

## Paint-in rooms (preferred)

`python3 tools/images/paint_room.py <mission> <room> <step>`: paint the room WITH all items, remove them all in one
edit (follow-up `remove --only a,b` for missed ones), look at `raw/<room>/passN-regions.jpg`, `assign item=pass:region …`
(`--scrub pass:region` takes duplicates out of the scene), then `export`. $0.17–0.45 per shipped room, $0.30 on average. Items share style,
size and light with the scene, which `build_room.py` (separately painted sheets) could not achieve.

## Clean cut-outs: `images/cutout.py`

`export` cuts `sprite.webp` and `icon.webp` with the generous interaction mask, so they carry shelf, wall and shadow. Run
`python3 tools/images/cutout.py <mission> [<room> [<item> ...]]` after every export. It replaces only those two files,
using BiRefNet and, where a recipe asks for it, Segment Anything 2.1. Both run locally on the CPU (`pip install numpy
pillow scipy onnxruntime torch transformers`; about 10 GB of memory, a few minutes per room). Corrections per object
(prompt points, outlines, hidden parts) live in `assets-src/missions/<mission>/cutouts.json`; the script's header explains
the fields. A new painting needs new corrections, so delete the old entries of a repainted room. Compare the old and new
pictures on a plain background and let the owner approve them.

## Old grid method: `images/build_room.py`

Do not build new rooms this way: paint-in replaced it. The `spots` and `cover` steps exist only in this script and
work on its own room state, so painted rooms have no equivalent step yet. The paint-in export keeps the interaction
boxes already in `room.json`.

Builds one room of a mission from `assets-src/missions/<mission>/plan.json` with the grid approach.
Item names come from the mission's `text/names.json`; add them there first.
Every step is resumable: it skips work whose output exists (`--force` makes a new numbered version).
Prompts, chosen raw files, the item→region assignment and the money spent are stored in
`assets-src/missions/<mission>/rooms/<room>.json`; raw images go to `assets-src/missions/<mission>/raw/<room>/`
(git-ignored), review images to `raw/<room>/review/`. Helpers live in `lib/room_images.py`.

```
python3 tools/images/build_room.py <mission> <room> scene     # empty room at 2K (style + variety + brief), then LOOK at it
python3 tools/images/build_room.py <mission> <room> sheets    # item sheets (≤6 items, 3×2 grid); check review/sheetN-boxes.png
python3 tools/images/build_room.py <mission> <room> place     # one edit per sheet, diff, auto-suggested regions
python3 tools/images/build_room.py <mission> <room> review    # overlay.png, items.png, item-<id>.png, <pass>-regions.png
python3 tools/images/build_room.py <mission> <room> assign lodestone=1:2 brass-bezel=1:6+7   # fix assignments by hand
python3 tools/images/build_room.py <mission> <room> fix tuning-fork --hint "on the floor by the left cabinet"
python3 tools/images/build_room.py <mission> <room> assign --verified                        # after checking by eye
python3 tools/images/build_room.py <mission> <room> spots     # rooms with interactions: bbox per spot (see below)
python3 tools/images/build_room.py <mission> <room> export    # public/missions/<mission>/rooms/<room>/
python3 tools/images/build_room.py <mission> <room> cover     # only for the room that gives the mission cover/social image
python3 tools/images/build_room.py <mission> <room> status
```

- **place**: pass k edits [scene with the items of passes 1..k-1, sheet k]; each pass is diffed against its own
  input (max channel delta, blur 2, threshold 40, open 2, close 4, fill holes, components). Only the item regions
  are composited onto the clean scene (dilate 5 px, feather 3 px), so the re-rendering drift of each edit is dropped.
  Region numbers are 1-based by area. The automatic item→region match (colour/shape vs. the sheet) is only a
  suggestion: it is often wrong, so always check `<pass>-regions.png` and the before/after strips.
- **QA by eye** (no LLM checks): every item exactly once, plausible size, nothing existing replaced or covered,
  recognizable but not glaring. Typical failures: an item replaces an existing object, is far too big, or hides
  another item. Retry such an item alone with `fix` (it gets the scene with all other items plus its sheet cut-out);
  `--hint` steers the spot. A new fix pass is named `fix-<item>-<n>` and can be used in `assign`.
- **spots**: writes `assets-src/missions/<mission>/rooms/<room>.spots.json` as a template plus `review/scene-grid.png`
  (scene with a 100 px coordinate grid). Fill in `"<interaction-id>": [x0, y0, x1, y1]` in scene pixels (or
  `{"bbox": [...], "lineWithout": "...", "lineDone": "..."}`; default line ids are `<room>.<id>-without/-done`)
  and run `spots` again; `review/spots.png` shows the boxes. The scene prompt already asks for each spot.
- **export** writes scene.webp (2752×1536, q86), scene-1376.webp, thumb.webp, per item mask.png (1376×768,
  white = item), sprite.webp (cut-out), patch.webp (scene without the item, feathered alpha, bbox + 12 px) and
  icon.webp (cut from the sheet, max 256 px), and room.json (keeps existing `enter`/`leave`/`minigame`, defaults
  `<room>-enter`/`<room>-leave`). Item folders not in the plan are deleted.
- Cost: about $0.055 per image; a 12-item room is scene + 2 sheets + 2 edits ≈ $0.28, plus ~$0.056 per fix.
