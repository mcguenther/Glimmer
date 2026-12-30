# Point-and-click kit

The mechanics of a classic point-and-click adventure, independent of any story and of Act I. A new game will bring its
own scenes, figures and texts. Work here starts from `dev-pointnclick` and goes back to it, never to `dev`
(owner decision, 2026-12-29).

- The [plan](DESIGN.md) says what comes next and how logic, controls and look are meant to work.
- After every finished step or interim result show the owner screenshots and, where it takes little extra work, a private
  link to the prototype (owner decision, 2026-12-29).
- Work on alone as far as possible. Collect decisions and put them to the owner in the briefing
  (owner decision, 2026-12-29).
- `core/`: rules as pure functions, without Vue, DOM or names from a game. `player/`: what is on screen.
  `viewer/`: the view of a story's logic. `App.vue` puts both together.
  `scenes/<id>/`: data and pictures only, never code. `checkScene.js` is the contract for `scene.json`.
- `stories/<id>/`: `story.json` is the logic, `texts.json` every word in both languages, `items/` the pictures of the items,
  `staging.json` (optional) when figures walk, turn or wait between the lines of a step, and when its effect shows.
  `checkStory` checks the logic, `checkGame` whether story, texts and scenes fit together. A place has the name of its scene.
  `node pointnclick/tools/check-story.mjs [story.json]` prints findings with an example route. It takes up to half a minute.
- Steps with `do: { auto: true }` happen by themselves, once, as soon as their condition holds in their place. `use`, `talk` and `with` may be lists.
  Such a step may have no lines if `staging.json` shows something. `on` lets *Skip* run on into the next step.
  A line with `when` is only said if the condition held before the step. `tasks` and `map` fill the notes the player can open.
- A chapter is a chain of stories: `next` names the following part, `start.carry` the things and items it takes over.
- In `scene.json`, `signs` are places for words from `texts.json` (never paint words into a picture), `closeup` is a view without a figure,
  and `whole` shows the entire scene even if bars remain. A close-up can have a camera: `view` is where it looks first, the stage direction `film`
  moves it, `voice` is where the player's figure is heard, and `voices` where others are who cannot be seen. Pictures of people are shared and lie in `people/`.
- A stage direction `moment` names something passing, such as a lamp that goes on: pieces, effects and signs ask for it with
  `when: { moment: … }`, and it is never saved. `pose` gives figures a gesture; `wave` and `wave-2` swing, `idle` lists what somebody does while
  waiting. A piece may `appear` slowly and has a `blend`; the effect `turn` swings it once. A sign with `written` is written by finger
  (`core/handwriting.js` has the letters). A hotspot with `direct` acts at the first tap. `skipped: [step]` in a condition knows what was skipped.
- After every new or changed scene run `node pointnclick/tools/check-layers.mjs`: it finds places where a figure would
  jump in front of a picture. Split what hangs over people, such as a tree's crown, into a piece of its own.
- `figures/<id>/figure.json`: people made of pieces that turn at their joints (`core/puppet.js`, `player/Puppet.vue`). They stand in for the
  fixed pictures they name in `replaces`. All figures are made this way for now (owner decision, 2026-12-30). `lab/` is the workbench for them.
- Nothing in the site imports from here. From the rest of the project the kit uses only what `KIT_SHARED` in
  [groups.js](../tests/groups.js) lists; a test guards that.
- `npm run dev:pnc` starts the preview on port 4403, `npm run build:pnc` makes one HTML file for a private link. `npm run test:pnc` runs all tests of the kit; `npm run check` runs
  only these when nothing else has changed. Keep tests few for now (owner decision, 2026-12-29): one for a rule that is
  easy to break, one browser walk. Look at screenshots for the rest.
- Figures walk by distance, not by time, so a planted foot never slides. Values that change with every frame stay
  outside Vue's reactivity, and the frame loop runs only while something moves.
- `core/order.js` decides what is in front of a figure, along the front edge of a footprint and not by a single line.
  `walkAreaOf` keeps half a figure's width free round every footprint, so nobody touches a picture while changing sides.
  A picture may therefore not be wider at the floor than its footprint.
- `effects` in `scene.json` bring a scene to life: `particles`, `light`, `sway` and `figureLight`, which tints whoever stands
  there. They run in CSS alone. Every drawing of a figure owes the event `step` when a foot lands; the sound hangs on it.
- `player/synth.js` computes all sounds; there are no sound files. New names also go into `checkScene` or `checkGame`.
- `zoom` in `scene.json` brings the camera nearer depending on where the figure is: 1 shows the whole height, 1.3 is near.
  In conversations it comes nearer by itself. A picture shown at 1.3 needs 1.3 times the pixels to stay sharp.
- Every text a player sees exists in German and English.
- Painted pictures are made with Codex on the owner's laptop, up to about 30 for each chat without asking (owner decision,
  2026-12-29), after the [order for painting](PAINTING.md). Until then scenes are simple shapes.
  A painted scene needs an empty background and one transparent picture for each thing a figure can walk behind.
