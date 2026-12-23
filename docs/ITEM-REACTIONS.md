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

The pairs of the tuning fork with the bloom and the prism are ready, but cannot occur until the lift works
independently of the sound ([#28](https://github.com/mcguenther/Glimmer/issues/28)).

## Waiting for items or figures

Approved German lines that the preview cannot use yet. Move a line to `reactions.json`, with its English version, when
its item or figure arrives. Then remove it here. `lodestone` and `lift-service-key` come with #28; `watering-can` as an
inventory item and Flick with [#29](https://github.com/mcguenther/Glimmer/issues/29); Schwelle in the corridor with
[#18](https://github.com/mcguenther/Glimmer/issues/18).

### Pip: pairs in the case

| Pair | Line |
| --- | --- |
| `tuning-fork` + `lodestone` | Silber. Da rührt sich nichts. Ich hab’s trotzdem noch mal probiert. Zweimal. |
| `tuning-fork` + `lift-service-key` | Zusammen machen die beiden ein hübsches Pling. Aufgeschlossen ist davon noch nichts. |
| `tuning-fork` + `watering-can` | Halt sie mal ins Wasser! Schau, lauter kleine Kringel. Von mir aus können wir das den ganzen Tag machen. |
| `monocle` + `lodestone` | Ich habe ihn mir ganz genau angesehen. Es ist ein Stein. Aus der Nähe ist es sogar ein sehr großer Stein. |
| `monocle` + `lift-service-key` | Mit Monokel sieht er gleich viel bedeutender aus. Das ist bei mir genauso. |
| `monocle` + `watering-can` | In der Kanne ist etwas! Es hat ein einziges, riesiges Auge und … ach so. Das bin ich. |
| `lodestone` + `lift-service-key` | Klack. Die zwei mögen sich. Den Schlüssel brauchen wir aber noch am Aufzug, also zieh ruhig ein bisschen fester. |
| `lodestone` + `watering-can` | Klonk. Hält nicht, die ist aus Kupfer. Aber das Klonk war wirklich sehr schön. |
| `lodestone` + `lantern-bloom` | Keine Anziehung. Schade, die beiden hätten ein sehr ungewöhnliches Paar abgegeben. |
| `lodestone` + `focusing-prism` | Dem Regenbogen ist der Magnet völlig egal. Ich bewundere das ein bisschen. |
| `lodestone` + `resonance-lens` | Lieber nicht. Die Linse hält gerade so schön zusammen, und der Stein hat so eine einnehmende Art. |
| `watering-can` + `lantern-bloom` | Die hat heute schon getrunken. Wenn sie noch heller wird, brauche ich eine Sonnenbrille. Mit nur einem Glas. |
| `watering-can` + `focusing-prism` | Mit Wasser und Sonne gäbe das einen Regenbogen. Moment, wir haben ja schon einen. Dann sparen wir uns das Wasser. |
| `watering-can` + `resonance-lens` | Die Linse ist frisch zusammengebaut, nicht frisch gepflanzt. Wachsen wird sie davon nicht. |

Other pairs cannot occur: an item is used up before its partner appears.

### Figures

| Figure | Item | Line |
| --- | --- | --- |
| Pip | `lift-service-key` | Der kommt ans Bedienfeld vom Aufzug. Ich würde ihn ja selbst reinstecken, aber du hast die besseren Finger. |
| Pip | `watering-can` | Drohnen gießt man nicht. Außer am Geburtstag, sagt Flick. Ich glaube, Flick hat sich das ausgedacht. |
| Register | `lift-service-key` | Ein Wartungsschlüssel. Herkunft: Aufzug. Fundort: direkt daneben. So eindeutig hätte ich es gerne öfter. |
| Register | `watering-can` | Bitte nicht über den Karteikarten. Ich sage das ganz ruhig, aber ich meine es sehr ernst. |
| Ranke | `lodestone` | Leg ihn gern kurz ins Beet. Da liegen noch drei Schrauben von Flick, und ich finde sie sonst immer erst mit den Wurzeln. |
| Ranke | `watering-can` | Behalt sie ruhig. Bei dir weiß ich wenigstens, wo sie ist. |
| Ship | `lodestone` | Könntest du damit bitte etwas Abstand halten? Ich weiß sonst kurz nicht mehr, wo Norden ist. Im Weltall ist das zum Glück selten wichtig. |
| Ship | `lift-service-key` | Der Wartungsschlüssel! Er gehört ans Bedienfeld vom Aufzug. Bitte halte ihn bis dahin von Spalten jeder Art fern. |
| Ship | `watering-can` | Das ist sehr aufmerksam. Aber ich bin an den meisten Stellen wasserdicht und an den übrigen empfindlich. |
| Flick | `tuning-fork` | Zwei Zinken, ein Stiel. Das ist ein Hutständer! Für zwei sehr kleine Hüte, die sich gut verstehen. |
| Flick | `lodestone` | Ein Hut, der von selbst auf dem Kopf bleibt! Man bräuchte nur einen Kopf aus Eisen. Halt, ich kenne hier doch mehrere. |
| Flick | `watering-can` | Umgedreht wäre das ein Regenhut mit eingebautem Regen. Also das Gegenteil von praktisch. Ich liebe es. |
| Flick | `lantern-bloom` | Schau dir mal diese Krempe an! Ranke züchtet heimlich Hüte und sagt mir nichts. |
| Flick | `resonance-lens` | Da ist sie ja, und so ordentlich gefasst! Ab damit in den Sender, bevor ich ihr einen Hut mache. |
| Flick | default | Schön! Und wo kommt da der Kopf rein? |
| Schwelle | default | Sehr nett von dir. Ich kann leider nichts annehmen. Ich habe nur eine Klinke. |
| Schwelle | second time | Zeig es mir ruhig trotzdem. Die meisten tragen ihre Sachen einfach an mir vorbei. |

The [script draft](stillgrund-script/act-i.de.json) already holds the `lodestone` answers of Pip and Register and
Flick's answers to `monocle` and `focusing-prism`. Schwelle's second line needs a small extension, because an answer
does not depend on earlier ones today. Tamu is only heard by radio and is never shown anything.

## Small set (fallback)

If the full set is too much to record or read:

- all remarks for pairs in the case, including the six varied ones;
- per figure only `default`;
- the answers from the script draft: Register and Pip to `tuning-fork`, `lodestone` and `monocle`; Flick to `monocle`
  and `focusing-prism`.

To switch, delete the other entries under `shown` in `reactions.json` together with their `lines`, and adjust the
tests that name them. The game needs no other change.
