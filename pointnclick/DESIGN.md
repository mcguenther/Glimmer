# Point-and-click kit: plan

Status: 2026-12-29. Sections marked *proposed* wait for the owner. Live status is in Git, not here.

## Steps

| Step | Result to try | State |
| --- | --- | --- |
| 1 Own area | Separate preview, tests and base branch | built |
| 2 Walk and scroll, 3 depth | Grey room, placeholder figure, camera with zoom by place, running | built |
| 4 Game logic | `story.json`, the rules that run it, the checker | built, a small test story uses it |
| 5 Logic viewer | Web page: chart, findings, playing through states | built, opens with *Logic* in the preview |
| 6 Acting | Hotspots, inventory, mouse and touch, run by the logic | built, waits for the owner's playtest |
| 7 Humanoid figure | Walk, turn, talk, in the chosen style | figures in moving pieces built; [Mika's pictures](PAINTING.md) to be painted |
| 8 Second scene and saves | Exits, arrival, restore | built |
| 9 Staging and dialogue | Replies to choose from, short skippable scenes | built |
| 10 Life and sound | Light, drifting things, swaying, footsteps, ambience | built, nobody has listened to it yet |
| 11 Painted scene | First real picture and figure, made with Codex | [painting](PAINTING.md) ready to start |

After every step the owner gets screenshots and, where it helps, a private link to the prototype.

## Game logic (step 4)

One file, `story.json`, says what can happen. The game runs it, the checker explores it and the viewer draws it.
There is no second description that could disagree.

```json
{
  "start": { "place": "workshop", "things": { "radio": "broken", "drawer": "shut" }, "items": [] },
  "places": { "workshop": { "exits": { "harbour": {} } }, "harbour": { "exits": { "workshop": {} } } },
  "things": { "radio": ["broken", "repaired"], "drawer": ["shut", "open"] },
  "items": ["solder"],
  "steps": {
    "open-drawer":   { "do": { "use": "drawer" }, "at": "workshop", "when": { "drawer": "shut" }, "then": { "drawer": "open", "gain": ["solder"] } },
    "repair-radio":  { "do": { "use": "radio", "with": "solder" }, "at": "workshop", "when": { "radio": "broken" }, "then": { "radio": "repaired", "lose": ["solder"] }, "required": true },
    "mira-on-radio": { "do": { "talk": "mira" }, "at": "harbour", "when": { "radio": "repaired" }, "once": true, "required": true }
  },
  "order": [["repair-radio", "mira-on-radio"]],
  "end": { "done": ["mira-on-radio"] }
}
```

- Conditions (`when`, `end`, and in a scene the `when` of pieces, hotspots and exits) name things with a state or a list of
  states, and `has`, `lacks`, `done`, `undone`. Effects (`then`) name things with their new state, and `gain`, `lose`, `go`.
- A **thing** is in exactly one of its named states. Pictures, hotspots, walk areas and exits follow that state.
- A **step** is one action of the player: where, under which conditions, with what effect. Each reply of a
  conversation is a step too: `{ "talk": "neighbour", "say": "soup" }`. The step without `say` is the greeting.
- `required` marks what the story must not lose. `order` lists steps that may never happen the other way round.
- Texts, positions and animations live elsewhere and refer to the step's ID.

### What the checker reports

It plays every possible order from the start and names the shortest list of steps that leads to each problem.

| Finding | Meaning |
| --- | --- |
| Unreachable | A step, a state of a thing or an item that no order of actions ever reaches |
| Dead end | A state from which the end can no longer be reached, such as an item used up too early |
| Skipped | The end can be reached without a `required` step |
| Wrong order | A pair in `order` can happen the other way round |
| Ambiguous | One action fits two steps at the same time |
| Useless | An item no step needs, a thing nothing asks about (a hint, not an error) |
| Broken link | An unknown ID, a missing text, a hotspot that no figure can walk to |

Independent puzzles multiply the number of states: eleven of two steps each, all open at once, make 177,000 states and
take about a second, twelve pass the limit of 200,000. Then the result says "not fully checked" and never "fine".
Exploring unrelated things separately, or a long game act by act, is not built yet; do it once a story needs it.
What it cannot judge is whether a puzzle is fun or its solution makes sense to people.

### Viewer (step 5)

The button *Logic* in the preview opens it on top of the running game (`viewer/LogicView.vue`): a dependency chart from
left to right, as [Ron Gilbert](https://grumpygamer.com/puzzle_dependency_charts) draws them, the findings with an example
route each, and a run to click through. The game can start from any state reached there. A second story with deliberate
faults shows what findings look like. A step is marked *required* (the author says so), *needed* (no way to the end
without it) or *optional*.

## Controls (step 6) — built as proposed, open to change

One main action and *look*. No verb list. The figure says in its own words what it is about to do.

| | Mouse | Touch |
| --- | --- | --- |
| Walk, run | Click, double click the floor | Tap, double tap the floor |
| What is this? | Hover: name and intended action beside the pointer | Tap: the same text with two buttons, action and look |
| Main action | Left click | Tap the action, or the thing a second time |
| Look | Right click | Tap look |
| Use an item | Drag it, or click it and then the target | The same; the target lights up and shows its text above the finger |
| Show everything | Hold Tab, or the button | Hold a finger on the picture, or the button |
| Leave quickly | Double click an exit | Double tap an exit |
| Skip | Click | Tap |

- The kind of pointer decides at each press, not the device: a tablet can have a mouse, a laptop a touchscreen.
- Nothing exists only on hover, right click or a gesture. Targets are at least 44 px, also for replies.
- A wrong combination gets an answer and costs nothing.

Models: *Return to Monkey Island* has a main and a secondary mouse button, a key that shows all hotspots, and
[tap, swipe and hold on touch, text of adjustable size, casual and hard mode](https://www.familygamingdatabase.com/accessibility/Return+to+Monkey+Island).
*The Inner World* on iPad [describes and uses with one touch, shows all hotspots while the finger rests, and combines by
dragging](https://adventuregamers.com/article/gamescom_round-up_the_raven_and_the_inner_world); its sequel lets a tap choose
between *examine* and one fitting action. We take the sequel's choice because a finger cannot hover.

## The game

A young wizard at a school of magic, in a world of our own; names can be changed; no carpentry for now (owner, 2026-12-29).
The [plot](STORY.md) is the owner's; chapter 1 is `stories/black-umbrella/`. The preview starts it, and `?story=test-story` the small test story.
Players can change names with *Names* (`core/names.js`). The kit stays free of the plot: a game lives in `stories/` and `scenes/` only.

## Look (steps 7 and 11) — proposed

High resolution, hand-painted, warm and playful, in the spirit of *The Curse of Monkey Island*, with a world and figures of
our own. From [Bill Tiller's talk](https://scummbar.com/resources/articles/BillTillerInterview/tillerconferance.html) about
its backgrounds:

- Hardly any straight line; bent, exaggerated shapes that read as silhouettes. Avoid a view straight at the back wall
  (the grey test room has one, because it is easy to measure).
- Related colours for 80–90 % of a picture, the complementary colour for the rest. Warm light, cool shadows.
- The strongest contrast where the action is. Figures stand out from the background by brightness.
- Large heads, expressive faces and hands, clear outlines of varying width.

All figures begin as painted pieces that turn at many joints, with hands, eyes and mouths to swap, because that is the most reliable way
(owner, 2026-12-30). Figures drawn frame by frame, which Codex can do ([notes of the animation lab](lab/NOTES.md)), may follow later.

A wide scene needs about 3850×1536 pixels to match the sharpness target of Act I. Codex delivers about 1672×941, so wide
pictures are painted in overlapping parts or enlarged ([recipe](../tools/images/codex.md)). The order
and the prompts are in [PAINTING.md](PAINTING.md).
