# Hidden-object collection – design decisions (draft)

Working title TBD. The game is a platform for a **collection of hidden-object missions**. The engine is generic; each mission is a
content pack (scenes, items, story, voices, music, theme). Mission 1 is sci-fi
("Merely A Small Misunderstanding"); later missions may be anything (a kitchen, a children's world, …).

## Engine vs. content

- The engine knows only generic concepts: mission, scene, item, hint helper, story beat, mini-game, inventory.
- A mission pack is data: JSON manifest + assets. No mission-specific code in the engine.
- Language: English default; German if any browser language starts with `de`; manual switch, persisted.
- Saves: `localStorage`, versioned schema, one automatic save per mission. The adventure adds five slots of the
  player's own and takes a save to another device ([requirements](REQUIREMENTS.md#saves-adventure)).

## Hint helper (generic, themed)

Behaviour is identical in every mission; only the presentation comes from the mission theme.

| Aspect | Engine (fixed) | Theme (per mission) |
|---|---|---|
| Levels | 1: large area around the item (centre offset), 2: tighter area, 3: exact item | visual effect per level (scanner beam, lens glow, sniffing paw prints, …) |
| Recharge | cooldown after each use, short (relaxed game) | charge indicator look (battery, sand timer, …) |
| Target | first unfound item, or the item the player selected in the list | – |
| Voice | optional line per level / on success / on full charge | helper name, avatar, lines, voice |

Mission 1: helper = Pip the scanner drone. Other missions could use a magnifying glass, a sniffer dog, a parrot, …

Misclicks: no penalty, at most a gentle hint by the helper after many rapid misses.

## Devices

Target: **desktop and tablets** (landscape). Phones are explicitly out of scope for now: the scenes are too
small there and the game would need a different interaction model.

- Mouse and touch input (tablets): no hover-only interactions, tap targets ≥ 44 px.
- Click tolerance around the mask is measured in screen pixels, not image pixels: mouse 10 px, pen 12 px,
  touch 18 px.
- Optional zoom (mouse wheel / pinch) is a nice-to-have, not a requirement.
- Audio starts only after the first click/tap (browser autoplay rules).
- Assets in two sizes (e.g. 1376 / 2752 px wide, WebP/AVIF); load the matching size.
- **Installable as PWA and playable offline** once loaded.

## Assets

- **Scenes** must vary within a mission: each room has its own viewpoint (eye level, high, low, close),
  main palette and light source. A striking motif (e.g. a round window) appears at most once per mission.
  Before generating, write down per room what it shows and what it deliberately does not.
- **Item placement**: paint-in (paint the room with all items, then remove them in one edit), masks from the image
  diff ([tools](../tools/README.md#paint-in-rooms-preferred)).
- **Music**: a few tracks per mission, not one per room. Tracks play one after another with a pause between
  them in which only silence or ambience plays (as in Kronland: off / short / normal / long), at −22 LUFS.
- **Voices** are recorded last, when the texts are final (ElevenLabs, word timestamps for subtitles).

## Game state

No store library. `src/engine/save.js` holds the versioned save game (with migrations); the game uses a small
reactive module around it. Islands on static pages read the save game directly.

## Game

The game is one Vue island (`src/game/Game.vue`, mounted client-only on `/play/<id>/`). It fetches
`mission.json`, the files in `text/` (merged by `src/engine/missionText.js`) and each `room.json` at runtime from `/missions/<id>/`, applies the mission
theme to its root and loads the mission fonts from fonts.bunny.net once.

- **Stage**: fills the whole window without black bands; all sizes are in `em` of one font size derived from the
  picture width. Below 600 px width only a "turn your device / larger screen" note is shown.
- **Flow** (rules in `engine/progress.js`): mission map → intro → per room: enter lines → find items →
  mini-game → leave lines → next room → outro → epilogue. Rooms are locked until the previous one is done.
- **Room**: the 16:9 scene is as large as possible. The bar (helper, item list, inventory, counter, menu and
  settings) sits on the left or below, whichever gives the larger picture
  ([requirements](REQUIREMENTS.md#room-screen), `engine/layout.js`). Edges of the scene without items may be cut off
  (at most 20 % per side); space still left over shows an ambient light in the picture's edge colours, fading into
  the mission background (`ui/AmbientLight.vue`, also behind the mission map, mini-games and epilogue). The adventure preview
  differs: its toolbar is always at the bottom (provisional owner choice) and it cuts no edges. Its painted corridors
  fill leftover space like the game does; arrival placeholders sit on a colour gradient. Clicks are tested against the item masks (screen-pixel tolerance: mouse 10 px,
  pen 12 px, touch 18 px). Found items fade in their patch and the sprite flies to the list. An item that an interaction
  unlocks cannot be collected before the interaction was used (select the inventory item, then click the spot).
- **Helper**: three levels on the same target, then recharge (`engine/hints.js`). Target: the item selected in
  the list, else the first collectable one, else the next open interaction spot.
- **Spoken lines**: `ui/SpeechCard.vue` is the one look for everyone who speaks, in the mission and the adventure
  preview, which shows figures instead of the symbol. Colour and symbol come from `cast.<id>.look` in
  `mission.json`. `ui/StoryLines.vue` runs a list of lines
  without controls (a click, Enter or Space moves on, Escape ends the scene): over a background picture for intro and
  epilogue (`screens/Cutscene.vue`), and
  inside the room for the lines around a search, while the list and picture are inert. A single line in the room has
  no controls and lets clicks through. Word-level highlighting when `audio/voice/<lang>/<line>.words.json` and `.mp3`
  exist; otherwise the full text. Lines move on after the spoken length or a reading time from the text length
  (`engine/subtitles.js`); audio never decides game logic.
- **Mini-games**: `conduits` (rotate tiles, generator guarantees a solvable start) and `tuning` (three sliders
  match a target wave). Config comes from `room.json` `minigame.config`; an empty config uses defaults. Both can
  be skipped after 20 seconds.
  - conduits: `rows` (3–7, default 4), `cols` (3–9, default 6), optional `seed`, `source`, `target` (row index).
  - tuning: optional `target` and `start` (`pitch`, `warmth`, `volume`, each 0–1), `tolerance` (default 0.06).
- **Audio** (`engine/audio.js` + `game/audioPlayer.js`): starts after the first click or key press. Music tracks
  play in random order without immediate repeats, with a pause between them (off 2–4 s, short 20–45 s,
  normal 60–120 s, long 150–300 s). Volume curve v², music ducked under voices. Sound effects are synthesized
  chimes. Missing files are skipped silently.
- **Saves**: `game/store.js` writes the save (`engine/save.js`) on every change: current room, found items,
  inventory, used interactions, finished mini-games, seen cutscenes. Settings (volumes, music pause, mute) are
  stored once for all missions under `glimmer:settings`.
