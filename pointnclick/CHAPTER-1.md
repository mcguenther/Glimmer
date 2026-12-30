# Chapter 1 — the scenes

Spoilers. Status 2026-12-30: **playable from beginning to end**, after the owner's revised script. Pictures are drawn shapes; painted
ones follow. The script itself is not in the repository; its words are in the `texts.json` of the three parts.

The owner asked for scenes of clearly different kinds: narrow single rooms for the tutorial, and in the middle many connected views
with puzzles that span them. The chapter runs **from the smallest room to the widest view**, and from alone to four friends.

| # | Scene | Kind | Part (`stories/`) |
| --- | --- | --- | --- |
| 0 | Above the roofs | Opening: title, a talk behind two windows, a light that searches; nothing to click, can be skipped | `black-umbrella` |
| 1–3 | Bedroom, umbrella shop, beam of light | Narrow room, second room, a walk | `black-umbrella` |
| 4 | Market of lights | Net of nine connected views, with a map | `lantern-market` |
| 5 | Lantern shelf, cable car | Close-ups without a figure | `lantern-market` |
| 6 | The door | A talk; every answer counts | `observatory` |
| 7 | The observatory | House in cross-section, all floors visible at once | `observatory` |
| 8 | The roof | A quiet picture, nothing to solve | `observatory` |

`story.next` names the part that follows; `start.carry` what the next part takes over: the deposit, the pins with their engraving, the lens.

## The market: what depends on what

- **The searchlight** on the lamp bridge changes three views. *Festive lighting* blinds the fountain lights and cuts the shadow in
  Bakery Lane. *Evening market* brings the lights to the fountain and opens the night bazaar. Mika turns the crank, Nell holds it.
- **One cinnamon bun, two halves.** Cooled at the flap in the lane or in the winter cabin, it can be shared: one half for the tin dragon,
  one to lure a fountain light. There is always another bun.
- **Juno** (stairs): the fountain light, caught with bun and net, moves into the niche. She finds her battery and gives a glow bead.
- **Tavi** (night bazaar): a snowball from the tailor's cabin ends the shadow play. Then he says something true.
- **Funzel** (shelf): she comes along with whoever likes her crack. The way over the lost property office, with a deposit and a lens of good
  taste, is a detour one may take; a kind reply does as well.
- **Four pins** need something sweet, something that glows and a true sentence. They can also be ordered for the morning; the cable
  car then leaves without them.

The deposit (patience, manners or caution) changes seven of Mika's lines until the door gives it back.

## The observatory: what depends on what

Rain pipe to the boiler (crook umbrella, or Tavi) → warm air through the flap, once the bed is off the grate → the mirror wakes. Funzel in the
brass holder and the wheel on the star → light over four beds, and the hatch to the roof springs open. The order is free.

## Decisions taken while building

- The opening follows the owner's script, version 2 (2026-12-30), word for word: a talk about the break at school, two small waves, a light that
  finds the attic window, a greeting on the pane. It ends with the first task. Whoever skips it finds the missing facts in the notes. The
  promise at the school gate is settled in `farewell`. The light has no visible source: Funkelfels is 400 km away.
- A bun never cools by itself, only at the two cold places (confirmed by the owner, 2026-12-30).
- The checker finds no dead end: 134, 128,498 and 65,538 states. The large parts take about twenty seconds, so the preview checks them
  only in part and `tools/check-story.mjs` in full.

## Further kinds for later chapters

- A room that is several at once: the tailor's cabins as four seasons, linked by what one carries between them.
- A building that rearranges itself (lessons in impossible buildings).
- A moving place: the tram through the Dusk Forest, with stops as views.
- The same place in three layers: present, shadow, forgotten past (from chapter 5, once Funzel can show it).

## Still to do

- Painted pictures: 18 places, the people and 19 items, in six [packages](PAINTING.md). The people are shared by all scenes (`people/`).
- Mika as a figure of moving pieces; the grey doll stands in. Nell already moves while standing; the others are fixed pictures.
- `pins: tomorrow` promises pins before breakfast. Chapter 2 has to keep that promise.
