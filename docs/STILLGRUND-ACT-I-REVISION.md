# Stillgrund — Act I adventure revision

**Review proposal · updated 2026-12-18 following owner feedback · no implementation dispatch**

References: [#17](https://github.com/mcguenther/Glimmer/issues/17), [story flow and Windturm backstory](STILLGRUND-STORY-FLOW.md), [character cards](STILLGRUND-CHARACTERS.md), P5.2 [fixture](../tools/playtest-p1/fixture.json), [owner requirements](REQUIREMENTS.md). This is a revised creative design for Act I, not an instruction to rewrite the current experiment. Do not start implementation, generate assets, change main or deploy. The running minimal multiple-choice prototype and the blocked #18 remain separate.

## 1. Owner feedback and design principles

- Keep two independently pursueable repair paths: prepare the greeting's sound and repair the transmitter. Start in a small arrival vestibule adjoining the lower corridor; the upper deck may initially be inaccessible, provided a comprehensible adventure puzzle opens the lift. **Do not require completion of the sound path before opening the lift.**
- Hidden-object searches are a core Glimmer mechanic, not just individual pickups of quest inventory. Several objects per search should matter. A character can reasonably request help tidying, sorting, locating scattered supplies or clearing access before offering an important clue. A complete search may be a meaningful prerequisite. Do not impose identical full-list gates on all rooms.
- Combine searches with point-and-click inspection, conversations, applying objects to physical targets, showing objects to characters without consumption, inventory combinations and compact puzzles. Some knowledge comes through choices, but a player who understands an action may legitimately perform it directly. Search completion may reveal a separate reward that was not itself a listed target. Explain the discovery in dialogue and physically reveal it (e.g. the cell beneath sorted tools), instead of an unexplained reward. A character can also grant an inventory item during dialogue, without any search preceding it. Reuse acquisition animation with the giver as origin where possible; see #20. Treat the dialogue event as the single grant source, not a simultaneous separate search reward.
- German terminology: avoid player-facing **„Lied stimmen“** and prefer **„Klangkonsole“** rather than „Liedkonsole“. The overall goal is „Die Begrüßung vorbereiten“; the technical task is „Klang einstellen“ / „Klangkonsole kalibrieren“. The tuning fork supplies a reference tone. Internal existing IDs (e.g. `song-console`, `tuning`) need not change.
- **Creative script work is German only for now.** Draft all spoken dialogue, player choices, object responses and story clues in natural German. Do not translate each draft into EN in parallel; the game still requires both playable languages later, and existing approved technical prototype's language scope is unchanged. Repository planning prose stays English per AGENTS.md. Avoid constant short portentous lines; the first-act cliffhanger is an intentional exception.
- Ranke's watering-can/lantern-bloom puzzle is worth testing. Both corridors should eventually have distinct coherent illustrations matching the existing five room scenes. See [art direction and one arrival concept brief](STILLGRUND-ART-DIRECTION.md). Prototype existing geometry/art and temporary hotspots first. One concept image may be commissioned in a future explicitly dispatched slice; no generation in this planning pass.
- Owner-approved greeting: **„Schön, dass du wieder da bist. Jetzt sind wir so weit.“**. See section 5.

Preserve the five rooms, existing case and interactions, concealed painted targets, removal masks/patches, music, hint conventions and optional puzzle assistance. The [release requirements](REQUIREMENTS.md) still call for 10–12 painted items per room. Shorter contextual searches may operate on subsets; do not quietly change the room counts. The new small corridor tutorial is a suggested exception in a navigation scene; explicitly review its final count rather than changing the general requirement. No random reset of found objects or saved milestones. No premature Act II letter, garden tag or archive evidence. The owner wants room for more extensive searches (suggested 8–12 active finds in ordinary searches and 12–16+ in suitable dense scenes) and layered/overlapping or newly revealed painted props, which need verified masks and removal priority. This is expansion potential, not a silent change to release requirements. Record local editorial opportunities in the structured script for the Workbench; #21 covers future gameplay/content exploration.

## 2. Spatial layout

A small arrival vestibule (proposed extra navigation background, or a separately framed crop of the lower corridor if it works) is the first playable location. Pip greets the visitor and helps them open the inner hatch. The ship speaks for the first time on entering the lower corridor. It connects the Cabinet and Core and a visibly disabled lift. The upper corridor connects the Workshop, Arboretum and Observation Deck. The lift connects the two; all visited rooms remain returnable, except the already agreed brief Act II conversation with Schwelle.

```mermaid
flowchart BT
  subgraph U[Upper deck — after the lift puzzle]
    G[Arboretum: Ranke] --- UH[Upper corridor]
    UH --- D[Observation Deck]
    UH --- W[Workshop: Flick]
  end
  subgraph L[Lower deck — start]
    A[Arrival vestibule — Pip tutorial] --- LH[Lower corridor]
    K[Cabinet: Register] --- LH
    LH --- C[Core: Klangkonsole]
  end
  LH --- E[[Lift: initially locked for maintenance]]
  E --- UH
```

Prototype already has both corridor views, but uses `tools/playtest-p1/corridor.svg` for them. Final design proposal: two separate hand-painted backgrounds with consistent materials/proportions, light, palette and recognisable door/lift language matching Glimmer's existing art.

- **Arrival vestibule:** small maintenance/visitor shelf area, closed hatch to the lower corridor; several naturally painted search items. Pip remains in the companion slot. Keep scope small; one concept for review.
- **Lower corridor:** entry/transfer area, door to Cabinet, Core entrance (Schwelle), lift and accessible maintenance grille/panel. No clutter obscuring navigation.
- **Upper corridor:** lighter and more purposeful passage to the garden, observatory and workshop, with distinctive doors/signals and the same lift appearance. Make directions intuitive; no requirement for another full search here.
- Use current corridor art and labeled overlays in the prototype. New painted props/masks/patches (scanner cell and service key, small tutorial items, any newly visible target) need later approved artwork; geometry and accessibility need visual review. Not a request for paid generation now.

## 3. Revised quest beats

### I-01 — Pip welcomes the visitor (arrival vestibule)

Pip establishes in his first two lines that the visitor answered the call for help while everyone else was busy with hobbies, and that the ship wants to answer a signal from a distant planet but has technical trouble. The ship itself does not speak until the visitor reaches the lower corridor. The entrance needs a visitor registration; Pip's scanner is missing its cell. Pip can talk and move without it.

The actual German draft, including dialogue, stable IDs, event order and an optional numbered conversation after the ship's welcome, lives in [act-i.de.json](stillgrund-script/act-i.de.json). It is not a runtime schema or implementation dispatch. The ship names Stillgrund once they enter the lower corridor; no prior visit or historical spoilers.

### I-02 — Mini tutorial: find tools, install Pip's cell, enter

- Four provisional search targets: screwdriver, brush, cloth, oil can. On completion the visibly cleared clutter reveals the missing cell; Pip explains why it was underneath the tools. Tools are sorted, not placed in the inventory; the cell enters the case once.
- Pip should be a persistent identifiable companion in the bottom-left control area across rooms (not overlapping scene targets). The existing preview has a Pip hint button in the instrument panel; at present clicking opens a hint modal, not a character/item target. Desired convention: normally click Pip to talk/ask for help; with a carried item selected, click Pip to apply or show it. Keep explicit optional hints accessible, separate from the carried-item action. Mouse/touch follow the established case conventions.
- Install the cell by using it on Pip, consume it once and light his scanner. It enables visitor registration and opens the inner hatch. Incorrect item use is harmless and retains the item. Most later item-show interactions simply retain the item and produce a contextual reaction; explicit installation is the exception.
- Enter the lower corridor; ship welcomes visitor, names Stillgrund and sets sound and sender goals. The optional preliminary conversation can include a silly cake question and return to choices. The visitor is silent outside explicit chosen replies. Cabinet and Core are immediately available; lift is visibly out of service. Preserve tutorial and hatch state on revisit.
- The separate compact arrival scene / cropped vestibule is an editorial suggestion, not a locked new full-size room; confirm production scope after one concept and prototype.

### I-03 — Register and the lower-deck search (Cabinet)

Register is halfway through cataloguing a set of objects and cannot find several. Help complete a meaningful Wimmelbild task (proposed 5–7 targets, chosen from actual painted objects). The search and discussion can be started whether the visitor first inspects Core, lift or Cabinet. Register can then lend the needed objects or offer a related clue.

The [German script draft](stillgrund-script/act-i.de.json) specifies six real painted item IDs: `tuning-fork`, `lodestone`, `monocle`, `quill`, `clockwork-beetle` and `fossil-shell`. Register has changed its filing system from size to provenance and cannot find the missing objects. After completing its inventory, it lends the tuning fork for the ship, and Pip asks to borrow his misplaced monocle and the magnet as investigation tools. The other three objects are filed by Register, not added to the case. Catalogue completion opens the handover dialogue; the tuning fork is granted on Register's first loan line, the other two on its agreement. All grants are once-only and do not duplicate a completion reward; preserve removal patches. Existing target boxes are known; verify visual grouping, accessibility and patch overlap against actual art.

Optional numbered dialogue offers a question about the fork, a question about the lift (once inspected), and a silly request to become an exhibit; each returns to the choices. Choosing the inventory list starts the search; the direct physical list interaction is an alternative. Reopening the conversation after completion does not repeat the search. Register and Pip have optional item-show reactions; showing does not transfer or consume the item. These are German drafts, not an implementation contract.

The Act II letter, plant/maintenance keys and sealed record are not exposed by this search.

### I-04 — The lift has a missing service key (lower corridor)

**New working puzzle:** the lift is in maintenance mode, and its removable service key has slipped behind a small metal grille/maintenance opening. It is visibly there but out of reach; no inaccessible door is arbitrarily dependent on a memory or unrelated item.

- Inspect lift panel and grille. Pip hints something small and magnetic might help, with progressively explicit optional hints, not an immediate full solution.
- Get the existing `lodestone` (Magnetstein) from the Cabinet search. Carry it onto the grille to draw out the service key. The magnet is a non-consuming tool (retained; never silently respawns). The service key is granted once.
- Use the recovered key at the lift's labeled control. It remains physically installed (leaves the case). The lift is now available in both directions. The visual panel status persists; preserve trapped/carried/installed states even on revisit. Applying the magnet directly without first inspecting the grille is legal. Pip has optional progressive hints and a specific reaction when shown the magnet after inspection.

The key is a new quest object/overlay in the corridor; do not repurpose the existing `music-box-key` in the Cabinet in a way that creates a duplicate or changes the unrelated keepsake. A minimal placeholder suffices to test the logic. If the magnet retrieval is more complexity than needed, the smaller fallback is an ordinary service key held by Register after its cataloguing search. Recommendation: test magnet because it makes a useful intermediate inventory action, rather than a key simply appearing.

**Critical:** the visitor may unlock the lift immediately after the Cabinet search, before calibrating the Klangkonsole. The upper repair path and lower tone path are not a strict sequence. The mandatory tutorial gates only the start, not the following act's room order.

### I-05 — Sound path: calibrate the Klangkonsole (Core)

The ship's greeting needs a clean reference tone. Core is a cluttered personal space; the existing console cover is blocked by objects from the ship's preparation/keepsakes. A small contextual Wimmelbild search uses the existing compact preview's `prototype-wing`, `folded-map`, `origami-star` and clears the work area. These are a draft first pass, not a production reduction in item count. This is a perfectly reasonable mandatory room search, provided the picture and dialogue support the obstruction. Pip directs the player to help clear it, not to click arbitrary unrelated distant items for a magic reward.

> **Schiff:** „Irgendetwas stimmt heute mit dem Klang meiner Begrüßung nicht. Ich würde gern mit einem sauberen Referenzton anfangen. Im Kabinett müsste die passende Stimmgabel liegen.“

Use the fork on the cleared console. It stays installed. Keep the existing wave/three-slider calibration puzzle (pitch, warmth, loudness), partial progression and optional assistance. Use the German objective „Klang einstellen“ rather than „Lied stimmen“. This solves only the sound path; use the conditional completed dialogue if the sender has already been repaired. An optional short conversation includes questions about the ship's humming and keepsakes plus a joke about drinking water; the questions return to the menu. The small voice comments quietly on the finished sound, without explaining its significance.

An optional existing pairing with Pip's monocle can reveal the fork's engraving; not mandatory if the player already knows where it belongs. After calibration, Pip reports that Register noticed a rattling object in the Cabinet. On a voluntary return, the optional vibrating `music-box-key` is available as a single contextual find (not a repeat of the catalogue list). It cues the unrelated `shard.name` anecdote about the overly loud greeting two hundred years ago and origin of the ship's name. Register retains the key; no new inventory dependency. Prior finds remain removed and the moment can be replayed. The lift, sender and Act II do not depend on the detour. **Optional richer revisit:** resonance unlatches a movable sorting shelf, drawers open and remaining curiosities slide into a collecting tray. Register asks for help with a fresh themed Wimmelbild including the winding key. A second artwork/target layout could show the shifted shelf, newly visible objects and changed positions. Keep the same logical room and prior removals/loans; no new gates or repeated rewards. The current compact echo is the fallback. See the `stillgrund.expansion.cabinet-resonance` opportunity in the [script draft](stillgrund-script/act-i.de.json) and #21. Not authorized for asset generation.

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
- Use it at the plant/care target; bloom lights up and can be collected once Ranke agrees, or Ranke can explicitly hand over a bloom during the following dialogue (optional alternative, #20). Do not grant both. No unnecessary fill-the-can subtask for the first experiment. Other search objects go to care, not to the player's case.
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
  Start[Pip in arrival vestibule]
  Start --> Tutorial[Mini search: kit / cell]
  Tutorial --> Activate[Use cell on Pip]
  Activate --> Corridor[Enter lower corridor; ship welcomes]
  Corridor --> Cabinet[Register: cataloguing search]
  Corridor --> Core[Core: clear console]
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
| Arrival vestibule | Four targets: Pip's scattered kit, mini tutorial | Cell revealed and installed on Pip; scanner ready; hatch opens |
| Lower corridor | No mandatory search | Ship welcomes and establishes both goals |
| Cabinet | 5–7 missing objects in Register's catalogue | Fork, monocle, magnet loaned; lookup/clues |
| Core | Short meaningful clearing of the console area | Access to reference slot and calibration |
| Lift | Direct targeted action, no obligatory Wimmelbild here | Magnet retrieves key, key unlocks passage |
| Arboretum | Several misplaced garden/care items | Watering can and use; portable bloom |
| Observation Deck | Optional or small contextual search after local illumination | Prism uncovered |
| Workshop | Themed hats/tools or clearing actual physical working area | Hint from Flick and accessible sender |

Numbers are experimental active-list sizes, not a lowering of the 10–12 painted-item production requirement. Production artwork needs coherent grouping at both scales, meaningful search variety, and preserved finds; do not count inactive painted clutter as the sole answer to the Wimmelbild pacing question. Aim for more than merely finding one key per room. Exact target lists and whether some rewards appear on individual find vs. upon a completed motivated search are review topics.

**Legal path examples:** after tutorial, Cabinet-first or Core-first. Obtain fork and magnet through the Cabinet search. (a) Clear Core and calibrate → unlock lift → garden/deck/workshop → send. (b) Unlock lift first → garden/deck/workshop → return to Core and calibrate → return to Workshop and send. (c) Explore upper rooms in any order; make an additional lower-deck trip for the monocle/fork only if necessary. No story/room gate depends on the unrelated winding key or arbitrary failure to inspect the prism. Previously solved minigames and installations persist.

## 5. A6 — owner-approved reply

**„Schön, dass du wieder da bist. Jetzt sind wir so weit.“**

Owner selected alternative 1 on 2026-12-18. Keep the delivery brief and cryptic; do not identify Tamu. The line and short surprised reactions are in [the German script draft](stillgrund-script/act-i.de.json). Do not explain the old pact yet.

## 6. Production and sequencing review

- Creative next work: Review the drafted German intro and tutorial; then establish actual German dialogue and exact search/item lists for the lower deck and upper path. Keep future scripts in [the structured draft](stillgrund-script/README.md) until migration into the shared game/workbench source. Check motivations, physical placement, allowed alternative orders and clue quality. Draft the two corridor layouts and review a single provisional arrival concept before additional generation. Reserve all B2/B4/B5 evidence for Act II.
- The first technical slice specific to this revision should be **small**: tutorial search with one item-on-target action plus the existing lower room entrances, or test a simple isolated magnet/lift puzzle using placeholder markers. Do not combine a wholesale new Act I, all character dialogue and new art into one initial dispatch. Existing choice prototype can be reviewed independently first. #18 remains blocked and its original technical scope is not silently replaced.
- Once interaction and layout are demonstrated, validate both repair orders and deliberately motivated Wimmelbild lists, then integrate consent/explicit send and the chosen reply. Owner review before widening into Act II. Existing release item-count/layout/replay requirements remain binding until explicitly renegotiated; no uncontrolled scope increase.
- Reuse the initial P5.2 geometry as reference, existing room sprites, fork/monocle/lodestone, watering can, bloom, prism and panels. No new portrait or planet level needed. Plan separate lower/upper corridor final art, existing room variations and new target masks only after the layout and puzzles are approved. Artwork quality is not inferred from placeholder positions.

**Verification:** this is a paper design based on the referenced prototype, not an implementation. The exact tutorial and lift props, active lists, geometry, target bounds, remaining dialogue and artwork still require review. No new game tests, media generation, localisation or code performed; no production/other branch change.
