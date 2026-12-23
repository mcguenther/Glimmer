# Reactions to items that lead nowhere

What Pip says when two items in the tool case do nothing together, and what a figure says when shown an item. It makes
trying things out worthwhile. Nothing is used up and no hint is required to continue.

**Owner decisions, 2026-12-23:** use the full set for now. Keep the [small set](#small-set-fallback) as a fallback. The
ship may sound embarrassed about the prism and the lens before its confession, without an ellipsis in the lens line.

## In the preview

The lines are in [reactions.json](../tools/playtest-p1/reactions.json), German and English, unvoiced. Edit them there
or in the script reader. They are recorded with everything else in [#55](https://github.com/mcguenther/Glimmer/issues/55).

- `pairs`: one remark for the first attempt at a pair, in either order.
- `retry`: six remarks in turn for every further failed attempt, and for a pair without a remark of its own.
- `shown`: per figure one answer per item. `default` answers any item without its own line, so a new item needs no text
  to work. A list is spoken in order.

An item must exist in the preview's inventory before it can have a line. Pip can be shown an item everywhere, Register
in the Cabinet, Ranke in the Arboretum, Flick in the Workshop, the ship at its horn in the corridor and at the crystal in
the Core. Flick's answers to the prism and the monocle are script lines in [upperDeck.json](../tools/playtest-p1/upperDeck.json).

The answers of Pip and Register to the tuning fork and the lodestone are script lines, so their text is in
[lowerDeck.json](../tools/playtest-p1/lowerDeck.json). While the service key still lies behind the grille, Pip answers to
the lodestone with a clue instead.

`tuning-fork` never meets `monocle` or `resonance-lens`: it is used up for the sound, and only the sound brings the
monocle to light. `lift-service-key` never meets the items of the upper deck, because it is used up at the lift.

## Waiting for items or figures

Approved German lines that the preview cannot use yet. Move a line to `reactions.json`, with its English version, when
its item or figure arrives. Then remove it here. Schwelle comes to the corridor with Act II
([#18](https://github.com/mcguenther/Glimmer/issues/18)), which is parked.

| Figure | Item | Line |
| --- | --- | --- |
| Schwelle | default | Sehr nett von dir. Ich kann leider nichts annehmen. Ich habe nur eine Klinke. |
| Schwelle | second time | Zeig es mir ruhig trotzdem. Die meisten tragen ihre Sachen einfach an mir vorbei. |

Schwelle's second line needs a small extension, because an answer does not depend on earlier ones today. Tamu is only
heard by radio and is never shown anything.

## Small set (fallback)

If the full set is too much to record or read:

- all remarks for pairs in the case, including the six varied ones;
- per figure only `default`;
- the answers from the script draft: Register and Pip to `tuning-fork`, `lodestone` and `monocle`; Flick to `monocle`
  and `focusing-prism`.

To switch, delete the other entries under `shown` in `reactions.json` together with their `lines`, and adjust the
tests that name them. The game needs no other change.
