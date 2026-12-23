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
in the Cabinet, Ranke in the Arboretum, the ship at its horn in the corridor and at the crystal in the Core.

The answers of Pip and Register to the tuning fork and the lodestone are script lines, so their text is in
[lowerDeck.json](../tools/playtest-p1/lowerDeck.json). While the service key still lies behind the grille, Pip answers to
the lodestone with a clue instead.

The remarks about the monocle and the resonance lens can only be tried from the labelled workshop entry until the
monocle can be found ([#42](https://github.com/mcguenther/Glimmer/issues/42)). `tuning-fork` + `monocle` and
`tuning-fork` + `resonance-lens` have no remark of their own yet and get a varied one.

## Waiting for items or figures

Approved German lines that the preview cannot use yet. Move a line to `reactions.json`, with its English version, when
its item or figure arrives. Then remove it here. `watering-can` as an inventory item and Flick come with
[#29](https://github.com/mcguenther/Glimmer/issues/29), Schwelle in the corridor with
[#18](https://github.com/mcguenther/Glimmer/issues/18).

### Pip: pairs in the case

| Pair | Line |
| --- | --- |
| `tuning-fork` + `watering-can` | Halt sie mal ins Wasser! Schau, lauter kleine Kringel. Von mir aus können wir das den ganzen Tag machen. |
| `monocle` + `watering-can` | In der Kanne ist etwas! Es hat ein einziges, riesiges Auge und … ach so. Das bin ich. |
| `lodestone` + `watering-can` | Klonk. Hält nicht, die ist aus Kupfer. Aber das Klonk war wirklich sehr schön. |
| `watering-can` + `lantern-bloom` | Die hat heute schon getrunken. Wenn sie noch heller wird, brauche ich eine Sonnenbrille. Mit nur einem Glas. |
| `watering-can` + `focusing-prism` | Mit Wasser und Sonne gäbe das einen Regenbogen. Moment, wir haben ja schon einen. Dann sparen wir uns das Wasser. |
| `watering-can` + `resonance-lens` | Die Linse ist frisch zusammengebaut, nicht frisch gepflanzt. Wachsen wird sie davon nicht. |

`lift-service-key` never meets the items of the upper deck, because it is used up at the lift.

### Figures

| Figure | Item | Line |
| --- | --- | --- |
| Pip | `watering-can` | Drohnen gießt man nicht. Außer am Geburtstag, sagt Flick. Ich glaube, Flick hat sich das ausgedacht. |
| Register | `watering-can` | Bitte nicht über den Karteikarten. Ich sage das ganz ruhig, aber ich meine es sehr ernst. |
| Ranke | `watering-can` | Behalt sie ruhig. Bei dir weiß ich wenigstens, wo sie ist. |
| Ship | `watering-can` | Das ist sehr aufmerksam. Aber ich bin an den meisten Stellen wasserdicht und an den übrigen empfindlich. |
| Flick | `tuning-fork` | Zwei Zinken, ein Stiel. Das ist ein Hutständer! Für zwei sehr kleine Hüte, die sich gut verstehen. |
| Flick | `lodestone` | Ein Hut, der von selbst auf dem Kopf bleibt! Man bräuchte nur einen Kopf aus Eisen. Halt, ich kenne hier doch mehrere. |
| Flick | `watering-can` | Umgedreht wäre das ein Regenhut mit eingebautem Regen. Also das Gegenteil von praktisch. Ich liebe es. |
| Flick | `lantern-bloom` | Schau dir mal diese Krempe an! Ranke züchtet heimlich Hüte und sagt mir nichts. |
| Flick | `resonance-lens` | Da ist sie ja, und so ordentlich gefasst! Ab damit in den Sender, bevor ich ihr einen Hut mache. |
| Flick | default | Schön! Und wo kommt da der Kopf rein? |
| Schwelle | default | Sehr nett von dir. Ich kann leider nichts annehmen. Ich habe nur eine Klinke. |
| Schwelle | second time | Zeig es mir ruhig trotzdem. Die meisten tragen ihre Sachen einfach an mir vorbei. |

The [script draft](stillgrund-script/act-i.de.json) already holds Flick's answers to `monocle` and `focusing-prism`.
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
