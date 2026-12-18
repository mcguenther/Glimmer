# Stillgrund — Act I adventure revision

**Review proposal · updated 2026-12-18 following owner feedback · no implementation dispatch**

References: [#17](https://github.com/mcguenther/Glimmer/issues/17), [story flow and Windturm backstory](STILLGRUND-STORY-FLOW.md), [character cards](STILLGRUND-CHARACTERS.md), P5.2 [fixture](../tools/playtest-p1/fixture.json), [owner requirements](REQUIREMENTS.md). This is a revised creative design for Act I, not an instruction to rewrite the current experiment. Do not start implementation, generate assets, change main or deploy. The running minimal multiple-choice prototype and the blocked #18 remain separate.

## 1. Owner feedback and design principles

- Keep two independently pursueable repair paths: prepare the greeting's sound and repair the transmitter. Start in a small lower-deck tutorial; the upper deck may initially be inaccessible, provided a comprehensible adventure puzzle opens the lift. **Do not require completion of the sound path before opening the lift.**
- Hidden-object searches are a core Glimmer mechanic, not just individual pickups of quest inventory. Several objects per search should matter. A character can reasonably request help tidying, sorting, locating scattered supplies or clearing access before offering an important clue. A complete search may be a meaningful prerequisite. Do not impose identical full-list gates on all rooms.
- Combine searches with point-and-click inspection, conversations, applying objects to physical targets, showing objects to characters without consumption, inventory combinations and compact puzzles. Some knowledge comes through choices, but a player who understands an action may legitimately perform it directly.
- German terminology: avoid player-facing **„Lied stimmen“** and prefer **„Klangkonsole“** rather than „Liedkonsole“. The overall goal is „Die Begrüßung vorbereiten“; the technical task is „Klang einstellen“ / „Klangkonsole kalibrieren“. The tuning fork supplies a reference tone. Internal existing IDs (e.g. `song-console`, `tuning`) need not change.
- **Creative script work is German only for now.** Draft all spoken dialogue, player choices, object responses and story clues in natural German. Do not translate each draft into EN in parallel; the game still requires both playable languages later, and existing approved technical prototype's language scope is unchanged. Repository planning prose stays English per AGENTS.md. Avoid constant short portentous lines; the first-act cliffhanger is an intentional exception.
- Ranke's watering-can/lantern-bloom puzzle is worth testing. Both corridors should eventually have distinct coherent illustrations matching the existing five room scenes. Prototype with existing geometry/art and temporary hotspots first; no generation in this planning pass.
- The initial greeting's first sentence is fixed. The previous working continuation „Diesmal waren wir dran“ does not sound natural to the owner and is **not approved**. See alternatives in section 5 before writing the final line.

Preserve the five rooms, existing case and interactions, concealed painted targets, removal masks/patches, music, hint conventions and optional puzzle assistance. The [release requirements](REQUIREMENTS.md) still call for 10–12 painted items per room. Shorter contextual searches may operate on subsets; do not quietly change the room counts. The new small corridor tutorial is a suggested exception in a navigation scene; explicitly review its final count rather than changing the general requirement. No random reset of found objects or saved milestones. No premature Act II letter, garden tag or archive evidence.

## 2. Spatial layout

The lower corridor is the first playable location after the short introduction. It connects the Cabinet and Core and a visibly disabled lift. The upper corridor connects the Workshop, Arboretum and Observation Deck. The lift connects the two; all visited rooms remain returnable, except the already agreed brief Act II conversation with Schwelle.

```mermaid
flowchart BT
  subgraph U[Upper deck — after the lift puzzle]
    G[Arboretum: Ranke] --- UH[Upper corridor]
    UH --- D[Observation Deck]
    UH --- W[Workshop: Flick]
  end
  subgraph L[Lower deck — start]
    K[Cabinet: Register] --- LH[Lower corridor — tutorial with Pip]
    LH --- C[Core: Klangkonsole]
  end
  LH --- E[[Lift: initially locked for maintenance]]
  E --- UH
```

Prototype already has both corridor views, but uses `tools/playtest-p1/corridor.svg` for them. Final design proposal: two separate hand-painted backgrounds with consistent materials/proportions, light, palette and recognisable door/lift language matching Glimmer's existing art.

- **Lower corridor:** a welcoming entry/transfer area, visitor shelf or luggage/maintenance station, visible Pip, door to Cabinet, Core entrance (Schwelle), lift and accessible maintenance grille/panel. More cozy clutter for the mini search; no clutter obscuring navigation.
- **Upper corridor:** lighter and more purposeful passage to the garden, observatory and workshop, with distinctive doors/signals and the same lift appearance. Make directions intuitive; no requirement for another full search here.
- Use current corridor art and labeled overlays in the prototype. New painted props/masks/patches (scanner cell and service key, small tutorial items, any newly visible target) need later approved artwork; geometry and accessibility need visual review. Not a request for paid generation now.

## 3. Revised quest beats

### I-01 — Invitation in the lower corridor

Stillgrund's independent musical beacon is received. Include a recurring unusual whistle/motif, without saying it is the Windturm. The ship feels familiar unease but expects contact with an unknown society. It wants to answer with its song, yet the transmitter lens is disassembled. The visitor is available because everyone else is engrossed in a project. No first-contact claim about the Stillsänger never having met *anyone* before.

**DE opening example (not a locked script):**

> **Schiff:** „Wir haben ein Signal von einem Planeten namens Stillgrund empfangen. Normalerweise stellen sich die Leute vor, bevor sie anfangen zu musizieren, aber die Stillsänger haben das offenbar andersherum gemacht. Sie laden uns ein, zu antworten. Ich würde ihnen gern mein eigenes Lied vorspielen.“
>
> **Pip:** „Eine ausgezeichnete Idee. Nur fehlt uns seit heute Morgen ein ziemlich wichtiges Teil vom Sender.“
>
> **Schiff:** „Eine kleine Störung, Pip. Nichts, was wir nicht beheben könnten.“
>
> **Pip:** „Ich untersuche das schon. Hat sich sonst niemand gemeldet?“
>
> **Schiff:** „Ich habe herumgefragt. Register ist mit seinem Kabinett beschäftigt, Flick arbeitet an irgendeiner Kollektion. Und irgendwo strickt jemand etwas von bemerkenswerten Ausmaßen. Du hast nicht zufällig ein bisschen Zeit?“

Possible choices: ask about the signal, the missing item, who is knitting what (optional funny reply and return), or close the conversation and explore. The player speaks only after selecting an explicit choice. Pip initially suspects sabotage; the ship is evasive about current disassembly, not knowingly hiding erased memories.

### I-02 — Mini tutorial: get Pip's scanner working (lower corridor)

**New working puzzle proposal:** Pip has opened a maintenance kit (or unpacked the contents of a visitor shelf) to prepare for the investigation. A number of scattered objects need to be found and sorted. His scanner's small power cell is also missing. Pip can talk and move independently while his scanner is unpowered; ordinary assistance remains accessible during the tutorial.

> **Pip:** „Bevor wir loslegen, brauche ich eigentlich meinen Scanner. Ich hatte die Energiezelle vorhin zum Laden herausgenommen, und jetzt ist sie zwischen all den Sachen verschwunden. Daran erkennt man einen guten Ermittler: Er beginnt direkt am eigenen Tatort.“

- Mini hidden-object search, roughly 3–4 carefully painted targets in the corridor shelf area (provisional: cloth, brush, screwdriver and energy cell). The other items are the things Pip is retrieving/sorting, and the needed cell appears in the case after the short search. No lone obvious item masquerading as a hidden-object game.
- Open the tool case, choose/carry the energy cell, apply it to Pip's identifiable scanner spot, using existing mouse/touch interaction conventions; one-time install. Pip's scanner lights up; it can now comment on and scan things. Teach one optional hint, not a compulsory hint click. Non-punitive wrong-target feedback and a retry.
- Lower-deck navigation becomes the next clear activity. Cabinet and Core both available; lift is visibly out of service. Tutorial uses the two fundamental gameplay modes in a small context. Preserve completed state when revisiting.

Alternative if changing Pip's scanner state proves expensive: use the same search to recover a missing removable door-control piece and insert it in the corridor's access panel. Decide only after seeing the simplest preview. The Pip variant has the advantage of introducing the companion and item-on-character interaction with humour.

### I-03 — Register and the lower-deck search (Cabinet)

Register is halfway through cataloguing a set of objects and cannot find several. Help complete a meaningful Wimmelbild task (proposed 5–7 targets, chosen from actual painted objects). The search and discussion can be started whether the visitor first inspects Core, lift or Cabinet. Register can then lend the needed objects or offer a related clue.

Examples to check against existing actual art:
- `tuning-fork` (reference tone for Core)
- `monocle` (detachable brass ring for lens, purpose not yet apparent)
- `lodestone` (existing painted inventory item, useful to recover the lift key)
- `quill`, `clockwork-beetle`, `fossil-shell` or similar unrelated catalogue objects (go back to the curator, not everything belongs in the case).

The reason for a search may be that Register wants to finish recording the loans before handing over the tools. Find and acknowledge all selected objects as actual help, not an arbitrary extra reward. Preserve already removed items. Decide whether items enter the case immediately or are formally loaned together after the search; either can work if the narrative matches. Do not require the player to know what they need before the first visit.

> **Register:** „Ich muss die Stücke noch einmal mit meinem Verzeichnis abgleichen. Jemand hat nach Material sortiert. An sich keine schlechte Methode, nur habe ich leider nach Herkunft sortiert. Wenn du mir beim Suchen hilfst, können wir das gleich erledigen.“

A small choice list allows asking about the Stimmgabel, the lift, or Register's peculiar filing practices. Give accurate but non-spoiling hints. The Act II letter, plant/maintenance keys and sealed record are not exposed by this search.

### I-04 — The lift has a missing service key (lower corridor)

**New working puzzle:** the lift is in maintenance mode, and its removable service key has slipped behind a small metal grille/maintenance opening. It is visibly there but out of reach; no inaccessible door is arbitrarily dependent on a memory or unrelated item.

- Inspect lift panel and grille. Pip hints something small and magnetic might help, with progressively explicit optional hints, not an immediate full solution.
- Get the existing `lodestone` (Magnetstein) from the Cabinet search. Carry it onto the grille to draw out the service key. The magnet is a non-consuming tool (retained; never silently respawns). The service key is granted once.
- Use the recovered key at the lift's labeled control. The lift is now available in both directions. The visual panel status persists.

The key is a new quest object/overlay in the corridor; do not repurpose the existing `music-box-key` in the Cabinet in a way that creates a duplicate or changes the unrelated keepsake. A minimal placeholder suffices to test the logic. If the magnet retrieval is more complexity than needed, the smaller fallback is an ordinary service key held by Register after its cataloguing search. Recommendation: test magnet because it makes a useful intermediate inventory action, rather than a key simply appearing.

**Critical:** the visitor may unlock the lift immediately after the Cabinet search, before calibrating the Klangkonsole. The upper repair path and lower tone path are not a strict sequence. The mandatory tutorial gates only the start, not the following act's room order.

### I-05 — Sound path: calibrate the Klangkonsole (Core)

The ship's greeting needs a clean reference tone. Core is a cluttered personal space; the existing console cover is blocked by objects from the ship's preparation/keepsakes. A meaningful contextual Wimmelbild search (existing `prototype-wing`, `folded-map`, `origami-star`, possibly more if the actual art supports it) clears the work area. This is a perfectly reasonable mandatory room search, provided the picture and dialogue support the obstruction. Pip directs the player to help clear it, not to click arbitrary unrelated distant items for a magic reward.

> **Schiff:** „Irgendetwas stimmt heute mit dem Klang meiner Begrüßung nicht. Ich würde gern mit einem sauberen Referenzton anfangen. Im Kabinett müsste die passende Stimmgabel liegen.“

Use the fork on the cleared console. It stays installed. Keep the existing wave/three-slider calibration puzzle (pitch, warmth, loudness), partial progression and optional assistance. Use the German objective „Klang einstellen“ rather than „Lied stimmen“. This solves only the sound path.

An optional existing pairing with Pip's monocle can reveal the fork's engraving; not mandatory if the player already knows where it belongs. After calibration, an old winding key in the Cabinet may resonate, inviting a later return for the unrelated `shard.name` anecdote (the older, overly loud greeting two hundred years ago). It humanizes the ship without revealing Stillgrund. The lift no longer depends on finding this key. If someone skips the detour, the final conversation still makes sense.

### I-06 — Sender path: inspect the Workshop and Observation Deck

The lift accesses all three upper rooms. The visitor can inspect the sender in the Workshop before obtaining the needed parts, or come to the Observation Deck or Arboretum first. Flick's visible reader is a local conversation/inspection target. It is engrossed in miniature hats, not routine repairs.

The sender visibly has an empty mount; the focusing prism and supporting ring are missing. Flick can point towards the deck where the ship last worked on the prism. The ship lowered the shutters because looking at the planet made it uneasy; it downplays this as glare. The player sees a reflection in a genuinely dark part of the Observation Deck. The ship consents to a small local light and mentions that Ranke knows about portable lights. Do not require the player to inspect one specific spot before accepting a sensible item use.

Both Wimmelbilder and tools can coexist here:
- Flick may reasonably request help finishing its pile of misplaced props/tools before it can examine the mount or the visitor's find. Use a short themed workshop search (e.g. `tiny-top-hat`, `oil-can`, `spanner`, `measuring-tape`, `sorry-card`), not necessarily the same mandatory list if the current art/obstruction differs.
- On the Observation Deck, illumination can reveal a smaller search grouping (prism plus a few actually relevant scattered things in the illuminated area) or directly reveal the prism. Check mask positions, do not claim distant items are in the dark region. Not every scene needs a full mandatory list; the other required searches supply the Wimmelbild core.

### I-07 — Ranke's light and a real plant-care action (Arboretum)

Ranke is rearranging the care station and has trouble locating a few things. Integrate a contextual Wimmelbild task (roughly 4–6 existing painted items; watering can, trowel, some fallen/lost objects such as pear and sandal, if appropriate to the visible scene). The reason is to put away what has accumulated near the bed, find the actual gardening tools and get the portable light ready. Not a requirement to find every decoration, and the garden gnome remains available for B4. Actual search grouping should be reviewed against existing art; prototype asset reuse only.

> **Ranke:** „Ich habe ein paar sehr schöne Laternenblüten. Bei der hier müsste ich allerdings noch ein bisschen nachhelfen, bevor sie dir draußen nützt. Die Erde ist in der neuen Ecke ziemlich trocken geworden. Wenn du irgendwo meine Gießkanne siehst, darfst du sie gerne gleich mitnehmen; ich stecke hier gerade mitten in der Bewässerungsanlage.“

- Locate the existing `watering-can`; it becomes a retained carryable tool.
- Use it at the plant/care target; bloom lights up and can be collected once Ranke agrees. No unnecessary fill-the-can subtask for the first experiment. Other search objects go to care, not to the player's case.
- Carry `lantern-bloom` to the Observation Deck and place it in the dark corner. It illuminates the prism permanently; find/take `focusing-prism` (possibly with the small context search described above). Keep the glow and removal patches on reentry.
- The original plant stays unharmed; the bloom is a loaned light, not a destroyed sentient plant. If watering turns out to be a redundant errand, keep the cross-room bloom-to-prism use and simplify, rather than dropping the hidden-object portion.

### I-08 — Assemble and restore the sender (Workshop)

Flick can have a separate conversation and be shown the prism directly via the case (non-consuming use). It recognizes the part and provides a useful clue.

> **Flick:** „Ja, genau das ist es. Ich habe die Fassung damals so gebaut, dass man sie abnehmen konnte. Ich fürchte nur, die ist nirgends zu sehen. Wenn du etwas Ringförmiges findest, könnte es trotzdem gehen. Der Durchmesser ist nämlich gar nicht so ungewöhnlich.“

Flick's tip should not spell out the monocle solution by default; Pip can offer a more specific optional hint. A clever player can directly combine the prism and monocle in the case without showing it first. Pip permits borrowing the detachable rim. Preserve existing lens recipe, mount it and solve the existing conduit/power puzzle. The original frame of the disassembled lens is not an extra fetch. The lens stays mounted. If the Klangkonsole has not yet been calibrated, the remaining task points back downstairs.

### I-09 — The ship consents, then the mysterious reply

Both technical paths must be ready: calibration and power/restored lens. The ship's current self-sabotage is resolved in a natural conversation. It admits it dismantled the lens to delay the greeting. It does not understand why this particular welcome felt so overwhelming. No memory, Tamu, Windturm, council dispute or deletion spoilers.

> **Pip:** „Das ist mir alles etwas unheimlich. Die Stimmgabel war im Kabinett, das Prisma lag in der dunklen Ecke auf dem Aussichtsdeck, und vom Rahmen fehlt jede Spur. Ich glaube, irgendjemand wollte ganz bewusst verhindern, dass wir diesen Gruß senden.“
>
> **Schiff:** „Pip, ich habe die Linse auseinandergebaut. Ich hatte mir vorgenommen, sie noch einmal ordentlich zu prüfen, und dann habe ich das Prüfen irgendwie immer weiter aufgeschoben. Wenn sie nicht fertig war, konnte ich den Gruß auch nicht senden. Warum mir das ausgerechnet heute so schwerfällt, weiß ich selbst nicht.“
>
> **Pip:** „Dann kann ich zumindest die Ziege von meiner Liste streichen. Es war eine ziemlich schlechte Liste, wenn ich ehrlich bin.“

Optional brief numbered choice (selected visitor reply only): listen again, offer to wait until the ship is ready, or suggest the goat as an expert (funny reaction and same list). Do not duplicate the long supportive conversation from B1. The ship chooses to send. The visitor explicitly activates the sender; completing either puzzle does not send automatically. Show the outgoing song and the incoming reply as visual/text cues independent of voice or sound. End on the short greeting in section 5 and a surprised response, not mission completion.

## 4. Dependency and Wimmelbild overview

```mermaid
flowchart TD
  Start[Invitation at lower corridor]
  Start --> Tutorial[Mini search: kit / cell]
  Tutorial --> Activate[Use cell on Pip]
  Activate --> Cabinet[Register: cataloguing search]
  Activate --> Core[Core: clear console]
  Cabinet --> Fork[Loan fork]
  Cabinet --> Magnet[Loan magnet]
  Cabinet --> Ring[Loan monocle]
  Core --> Sound[Insert fork and calibrate Klangkonsole]
  Fork --> Sound
  Magnet --> Lift[Retrieve service key; use on lift]
  Lift --> Garden[Ranke: garden search and watering]
  Lift --> Deck[Inspect dark corner]
  Lift --> Workshop[Inspect / clear sender with Flick]
  Garden --> Light[Place lantern bloom on deck]
  Deck -. clue .-> Light
  Light --> Prism[Find prism]
  Prism --> Lens[Combine with monocle]
  Ring --> Lens
  Workshop --> Install[Mount lens; reconnect power]
  Lens --> Install
  Sound --> Ready[Both tasks ready]
  Install --> Ready
  Ready --> Consent[Ship admits current sabotage and consents]
  Consent --> Send[Player sends the greeting]
  Send --> Reply[Cryptic reply — Act I ends]
```

| Scene | Wimmelbild task / purpose | Inventory/action outcome |
| --- | --- | --- |
| Lower corridor | 3–4 targets: Pip's scattered kit, mini tutorial | Cell installed on Pip; scanner ready |
| Cabinet | 5–7 missing objects in Register's catalogue | Fork, monocle, magnet loaned; lookup/clues |
| Core | Short meaningful clearing of the console area | Access to reference slot and calibration |
| Lift | Direct targeted action, no obligatory Wimmelbild here | Magnet retrieves key, key unlocks passage |
| Arboretum | Several misplaced garden/care items | Watering can and use; portable bloom |
| Observation Deck | Optional or small contextual search after local illumination | Prism uncovered |
| Workshop | Themed hats/tools or clearing actual physical working area | Hint from Flick and accessible sender |

Numbers are experimental active-list sizes, not a lowering of the 10–12 painted-item production requirement. Production artwork needs coherent grouping at both scales, meaningful search variety, and preserved finds; do not count inactive painted clutter as the sole answer to the Wimmelbild pacing question. Aim for more than merely finding one key per room. Exact target lists and whether some rewards appear on individual find vs. upon a completed motivated search are review topics.

**Legal path examples:** after tutorial, Cabinet-first or Core-first. Obtain fork and magnet through the Cabinet search. (a) Clear Core and calibrate → unlock lift → garden/deck/workshop → send. (b) Unlock lift first → garden/deck/workshop → return to Core and calibrate → return to Workshop and send. (c) Explore upper rooms in any order; make an additional lower-deck trip for the monocle/fork only if necessary. No story/room gate depends on the unrelated winding key or arbitrary failure to inspect the prism. Previously solved minigames and installations persist.

## 5. A6 — reply alternatives for owner choice

The initial sentence is agreed. The old second sentence is retired as working wording pending the owner's selection. Six German alternatives, deliberately brief:

1. „Schön, dass du wieder da bist. Jetzt sind wir so weit.“
2. „Schön, dass du wieder da bist. Hat etwas länger gedauert als gedacht.“
3. „Schön, dass du wieder da bist. Wir haben es geschafft.“
4. „Schön, dass du wieder da bist. Wir haben unser Versprechen gehalten.“
5. „Schön, dass du wieder da bist. Jetzt können wir dich endlich selbst erreichen.“
6. „Schön, dass du wieder da bist. Wir haben dich nicht vergessen.“

Recommendation for review: 1 (cryptic pact hint) or 2 (natural, warm understatement). 4 and 5 are more explicit, 6 more emotional. Do not use any as a locked continuation until the owner selects/refines it. Do not expose Tamu's identity at A6. Keep the reply on its own and let the silence/surprise have space; longer conversations elsewhere.

## 6. Production and sequencing review

- Creative next work: establish actual German dialogue and exact search/item lists for the tutorial and lower deck, then the upper path. Check motivations, physical placement, allowed alternative orders and clue quality. Draft the two illustrated corridor layouts before any generation approval. Reserve all B2/B4/B5 evidence for Act II.
- The first technical slice specific to this revision should be **small**: tutorial search with one item-on-target action plus the existing lower room entrances, or test a simple isolated magnet/lift puzzle using placeholder markers. Do not combine a wholesale new Act I, all character dialogue and new art into one initial dispatch. Existing choice prototype can be reviewed independently first. #18 remains blocked and its original technical scope is not silently replaced.
- Once interaction and layout are demonstrated, validate both repair orders and deliberately motivated Wimmelbild lists, then integrate consent/explicit send and the chosen reply. Owner review before widening into Act II. Existing release item-count/layout/replay requirements remain binding until explicitly renegotiated; no uncontrolled scope increase.
- Reuse the initial P5.2 geometry as reference, existing room sprites, fork/monocle/lodestone, watering can, bloom, prism and panels. No new portrait or planet level needed. Plan separate lower/upper corridor final art, existing room variations and new target masks only after the layout and puzzles are approved. Artwork quality is not inferred from placeholder positions.

**Verification:** this is a paper design based on the referenced prototype, not an implementation. The exact tutorial and lift props, active lists, geometry, target bounds, final greeting and artwork still require review. No new game tests, media generation, localisation or code performed; no production/other branch change.
