# Stillgrund — Act I adventure revision

**Review proposal · 2026-12-18 · no implementation dispatch**

References: [agreed direction #17](https://github.com/mcguenther/Glimmer/issues/17), [existing story flow and backstory](STILLGRUND-STORY-FLOW.md), [character cards](STILLGRUND-CHARACTERS.md), P5.2 [fixture](../tools/playtest-p1/fixture.json) and [owner requirements](REQUIREMENTS.md). This proposes a revised first act for owner review. It does **not** supersede the existing technical ticket #18 or authorize implementation, paid production, deployment or any change to main. The currently running minimal choice-dialogue experiment stays independent.

## 1. What changes and why

The present P5.2 route works as a technical prototype, but is largely one chain: clear searches → tune → find winding key → unlock lift → carry bloom → obtain prism → unlock workshop → combine → solve circuit → reply. Some gates exist primarily to demonstrate new mechanics. The new first act should feel like the first chapter of an actual point-and-click adventure, not a series of room-completion tasks.

Keep the five illustrated rooms, corridors, case, fork/console, tuning, lantern bloom/dark corner/prism, lens combination, transmitter/conduit puzzle, optional hints and the surprise at the end. Change the reasons the player encounters them:

| Current P5.2 | Revised proposal | Why |
| --- | --- | --- |
| Intro and ordered objectives | Open musical invitation from Stillgrund, ship eager but inexplicably nervous, Pip volunteers the available visitor | Establish the new backstory without revealing it. |
| Core-first or Cabinet-first, then remaining gates | Two concurrent objectives: tune the greeting and prepare the transmitter; both decks and Workshop accessible from the outset | A real choice of where to investigate and opportunities to apply earlier discoveries. |
| Clear the whole Cabinet/Core lists to get access or reward | Inspect meaningful targets, collect a needed object when found; leave incidental finds optional, or use compact purposeful searches | Wimmelbild remains part of the adventure, but unrelated finds are not a toll to progress. |
| Winding key unlocks lift | Resonant keepsake remains a short optional detour revealing the ship's earlier, unrelated embarrassment; lift is already available | Keep the worthwhile room change and story without an unexplained access condition. |
| Bloom unlocked by full garden list | Ranke's local activity, a small plant-care/use puzzle, transport the light to the Observation Deck | Characters have agency and objects have causal uses. |
| Prism unlocks Workshop | Prism has a workshop mark; visit Flick with or without the prism, show it to Flick if useful | The mark is a lead, not a magical key for the hatch. |
| Clear bench, combine, install, wire; success directly completes mission | Inspect transmitter and use case items, wire power; both repair tracks converge. Ship admits dismantling lens, consents, visitor sends greeting. New reply is the cliffhanger. | Meaningful final act of player agency and setup for the mystery. |

**Hidden-object identity:** keep carefully concealed painted items, named searches, incidental discoveries, hints and disappearing finds. This proposal changes when a search starts and why a quest reward is granted; it does not authorize reducing the release requirement of 10–12 painted items per room, changing the layout or abolishing the finds shelf. Use short context-specific lists in isolated tests only, and review whether optional finds vs. completion gates feel right before changing production requirements. A crucial inventory item should be obtainable individually, not magically appear only because three unrelated objects were clicked. Preserve previously collected items (and their removal patches) on revisits. Never reveal inactive Act II evidence early.

## 2. Revised plot and example route

### I-01 — An intriguing invitation (main corridor)

The ship has picked up an independent open beacon from Stillgrund. The Stillsänger are inviting a response with music: a recurring motif features an odd whistle from the Windturm, not identified by name until the later mystery. If the run is unvoiced, describe the motif on a small receiver display; an audible sample is optional, not needed to solve anything and not a new generation task. The ship feels familiar unease but expects to contact an unfamiliar society. No scene claims that they have never met *anyone* before.

**Opening sample (DE draft):**

> **Schiff:** „Wir haben ein Signal von einem Planeten namens Stillgrund empfangen. Normalerweise stellen sich die Leute vor, bevor sie anfangen zu musizieren, aber die Stillsänger haben das offenbar andersherum gemacht. Sie laden uns ein, zu antworten. Ich würde ihnen gern mein eigenes Lied vorspielen.“
>
> **Pip:** „Eine ausgezeichnete Idee. Nur fehlt uns seit heute Morgen ein ziemlich wichtiges Teil vom Sender.“
>
> **Schiff:** „Eine kleine Störung, Pip. Nichts, was wir nicht beheben könnten.“
>
> **Pip:** „Ich untersuche das schon. Hat sich sonst niemand gemeldet?“
>
> **Schiff:** „Ich habe herumgefragt. Register ist mit seinem Kabinett beschäftigt, Flick arbeitet an irgendeiner Kollektion. Und irgendwo strickt jemand etwas von bemerkenswerten Ausmaßen. Du hast nicht zufällig ein bisschen Zeit?“

No visitor utterance until a choice is explicitly selected. Options (examples) can introduce topics and harmless jokes:

1. „Was genau fehlt am Sender?“ — gives one useful objective, lens repair.
2. „Und was hat es mit dem Lied auf sich?“ — gives other objective, tuning in Core.
3. „Was strickt denn jemand?“ — ship mentions a moon-shaped project, then returns to options.
4. „Na gut, dann sehen wir mal nach.“ — closes conversation; both objectives displayed or inferable from a compact cue.

The initial exchange must not require exhaustive options: player can leave immediately and obtain information from the physical targets. Pip theorizes sabotage, suspects harmless things; never knowingly identifies the historical culprit. The ship is slightly evasive about the *current* disassembly, not lying about its erased past.

**Access:** Both deck corridors are navigable in the proposed arrival state, including Core, Cabinet, Arboretum, Observation Deck and Workshop. If the owner prefers more guidance, present the two objectives clearly and guide one route, but avoid the earlier winding-key/lift and prism/hatch dependencies unless there is an honest causal explanation. Schwelle opens normally in Act I, with optional brief personality (“Nicht im Durchgang stehen bleiben, bitte. Ich bin eine Tür, kein Wartebereich.”); her pivotal conversation remains for Act II. The existing Core internal exit/interaction is not this corridor door.

### I-02 — The first track: tune the ship (Core ↔ Cabinet)

The player can inspect the song console, or independently explore the Cabinet. The console displays an out-of-tune reference indicator and an empty reference slot, not a whole-room completion screen. Click/examine it and the ship explains the missing small instrument. If physical objects genuinely obstruct the console, offer a tiny contextual clearing action; do not make a distant map, wing and paper star mandatory solely because they are on the search list. Actual scene positions and masks must be checked before declaring something physically in the way.

> **Schiff:** „Es geht um diesen Referenzton. Meine Stimme ist heute irgendwie ... nicht ganz auf der Höhe. Im Kabinett müsste eine Stimmgabel liegen, mit der wir das kalibrieren können.“

In the Cabinet meet Register at its archive reader. The archivist has organized items by provenance, not item type, with amusing results. A small choice conversation can ask where the fork is, discuss the curious method, or joke about filing. A search becomes available from inspecting the console or directly investigating the Cabinet; locating the fork grants it immediately. Monocle and quill can already be discovered if the player sees them. The monocle is retained, since Pip's hobby gadget has a useful detachable brass rim. The ship may have stored it or Register may have been cataloguing it; choose the explanation fitting actual art. No obligation to find every incidental item before carrying the fork.

An optional observation is existing monocle + fork pairing in the case (non-consuming): its engraving helps identify its purpose if the player found it before the console. It is a useful alternate clue, not a forced step after the player understands the slot.

Return to Core; carry or select-and-tap fork directly on the song console. It is **installed** once and stays visibly in place. The existing wave/three-slider tuning puzzle is a practical adjustment, not a new minigame. The player can leave and return with the same state and request assistance. When tuned, the ship's song is ready to transmit, but the transmitter may still be missing its lens. Keep the existing cue about imperfect performance without spelling out the eventual moral.

> **Eine leise Stimme:** „Ist das jetzt wirklich laut genug? Oder zu laut? Ich kann das hier drin schlecht beurteilen.“
>
> **Schiff:** „Die Anzeigen sehen gut aus. Jedenfalls deutlich besser als vorhin.“

### I-03 — An optional resonance and return (Cabinet)

Tuning produces a small resonance that wakes an unrelated old keepsake in the Cabinet. On a subsequent visit Register is working at a different shelf and the previously inactive `music-box-key` is now relevant. The existing optional key search and `shard.name` replay can be reached without blocking repairs.

Register's agenda is ordinary curatorship, not concealing the past. It notes that one object is humming and invites the visitor to inspect. Finding the winding key gives the established unrelated story of the ship's overly loud greeting two hundred years ago. A short humorous memory makes anxiety relatable, but **this is not Stillgrund**. It must not be presented as the first proof of old contact. This scene rewards curiosity and a return visit; no necessary inventory part or lift availability depends on it. If it is skipped, I-07 still establishes the ship's anxiety and readiness. No respawning previous finds.

### I-04 — The second track: inspect the transmitter (Workshop and Observation Deck)

Visit the Workshop whenever convenient. Flick is designing absurdly tiny hats and has put regular maintenance aside. It is available for a short conversation and object interaction; it need not fix the transmitter for the player.

Inspection of the transmitter gives a physical problem: the mount is empty and needs a focusing prism in a supporting ring. A thin text/shape cue visibly marks the empty mount. A case item that does not fit remains safe; Flick offers a context-appropriate reaction.

> **Flick:** „Heute mache ich eigentlich nur Zylinder. Aber die Fassung kenne ich. Da kommt das Prisma rein, und das braucht außen noch einen Ring, sonst bekommst du es gar nicht richtig fest. Wenn du mir zeigst, was du findest, kann ich dir sagen, ob es passt.“

If the player visits earlier, Flick suggests checking the Observation Deck, where the ship last worked on the prism; if the player already has it, show it now or directly infer its purpose. No required conversation only to enable a known action.

On the Observation Deck: the ship has lowered shutters (already compatible with the earlier emotional story). A faint reflection in a genuinely dark part of the scene is visible; it is not collectable until illuminated. The ship prefers the overhead light off for now, makes a mundane excuse, and agrees that a small lamp would be fine. If asked, it explains that the Arboretum has a portable glow. This is the existing physical dark-corner puzzle, but its context is the ship's genuine unease while looking at the world. The player need not search a black, uninformative picture by trial and error.

### I-05 — Obtain a light (Arboretum)

Ranke is tending plants and is available for dialogue at the visible care device. It offers a mature detachable lantern bloom as a portable light; the plant is drooping and needs water first. This makes its local activity and the repair goal intersect, rather than requiring an arbitrary favour in exchange for an item.

> **Ranke:** „Ich habe ein paar sehr schöne Laternenblüten. Bei der hier müsste ich allerdings noch ein bisschen nachhelfen, bevor sie dir draußen nützt. Die Erde ist in der neuen Ecke ziemlich trocken geworden. Wenn du irgendwo meine Gießkanne siehst, darfst du sie gerne gleich mitnehmen; ich stecke hier gerade mitten in der Bewässerungsanlage.“

Possible choice responses: ask whether the flower can light the deck; ask where the watering can is; ask whether the goat has been helping with cultivation (short humorous reply and same menu); offer to water. A player who has the watering can and identifies the plant should be able to act without first correctly choosing a dialogue answer.

**Concrete mini-chain:**
1. Locate `watering-can` painted in the Arboretum; it now becomes a carryable tool (existing art, proposed behavior).
2. Select/carry it onto the plant/care target. A temporary watering/glow cue suffices for prototype; Ranke explains the now-mature bloom can be removed. No additional filling puzzle unless a later playtest indicates this is too simple. Treat watering as tool use without consuming the can; retain it or return it to a care hook through explicit player action. It must not reappear silently.
3. Locate/take `lantern-bloom` once available. Ranke agrees to loan it. The plant is unharmed; no forced removal from a sentient character. Incidental painted items, including `garden-gnome` reserved for Act II, cannot gate the bloom; keep quest evidence inactive until the appropriate beat.
4. Return to Observation Deck, take the bloom out of the case and use it in the dark target. Bloom is placed (not destroyed); its light persists, and the `focusing-prism` becomes visible/collectable. The removed bloom/prism patches and new glow remain on future visits. Its workshop stamp is an optional meaningful inspection clue.

**Production risk:** The actual bloom art already exists, not a new flowering animation. Use its existing position/mask, distinguish dim/inactive from collectable with a simple target state, align light and removal patches. Do not generate interim assets. If testing shows watering is repetitive, let Ranke invite taking the bloom immediately and retain the strong light-to-prism cross-room chain. This is a proposed new quest behavior, not available in the original fixture.

### I-06 — A creative repair (Workshop)

Carry the prism to Flick or inspect the empty mount if not done. Showing the item to Flick is a **non-consuming inventory-on-character interaction**, separate from selecting dialogue choices. Its response clarifies the physical issue but does not automatically solve the recipe.

> **Flick:** „Ja, genau das ist es. Ich habe die Fassung damals so gebaut, dass man sie abnehmen konnte. Ich fürchte nur, die ist nirgends zu sehen. Wenn du etwas Ringförmiges findest, könnte es trotzdem gehen. Der Durchmesser ist nämlich gar nicht so ungewöhnlich.“
 

Pip recognizing his monocle as a matching ring is a hint, not an automatic dialogue after showing the prism. The player can combine the existing monocle and focusing prism in the case (either order), producing the familiar illustrated resonance lens. This is an improvisation using Pip's ring, not an unexplained magical assembly or an extra fetch for the original missing frame; the old ring was separated/discarded during the present disassembly. Pip consents to lending his gadget for the greeting. If the player has not found the monocle, Flick identifies a ring as the need and the Cabinet is a clear lead. If the player has already combined or installed the lens, no duplicate requirement to show a now-spent prism or find the monocle again. Wrong options and wrong items give informative feedback, never destroy evidence.

Use the lens from the case on the empty transmitter mount. Keep the existing conduit puzzle to restore power; make its purpose clear as reconnecting the transmitter. Do not require clicking every hat and tool on the workshop list unless they are demonstrably in the way; optional search/inspect for the hat collection remains a source of humour. Once complete, the transmitter and lens stay visibly ready. If the song is not tuned yet, the ship names that remaining task. If the song is ready, proceed to I-07. Conduit success itself does not send anything.

### I-07 — The ship's choice and the reply (Workshop)

When **both** the tuned song and the restored transmitter are ready, the ship hesitates. Pip's initial “sabotage” theory comes up; the ship admits it took its lens apart to postpone the greeting. It does not understand why this particular welcome felt so anxiety-provoking; the reader will later discover the emotional echo. This is the small first-act personal mystery resolved, before the larger historical mystery arrives.

> **Pip:** „Das ist mir alles etwas unheimlich. Die Stimmgabel war im Kabinett, das Prisma in der dunklen Ecke auf dem Aussichtsdeck, und vom Rahmen fehlt jede Spur. Ich glaube, irgendjemand wollte ganz bewusst verhindern, dass wir dieses Lied senden.“
>
> **Schiff:** „Pip, ich habe die Linse auseinandergebaut. Ich hatte mir vorgenommen, sie noch einmal ordentlich zu prüfen, und dann habe ich das Prüfen irgendwie immer weiter aufgeschoben. Wenn sie nicht fertig war, konnte ich den Gruß auch nicht senden. Warum mir das ausgerechnet heute so schwerfällt, weiß ich selbst nicht.“
>
> **Pip:** „Dann kann ich zumindest die Ziege von meiner Liste streichen. Es war eine ziemlich schlechte Liste, wenn ich ehrlich bin.“

Give the visitor a brief choice at this moment, if it improves the scene:

1. „Dann lass uns das Lied noch einmal anhören.“ — replay tuned sample, ship chooses readiness.
2. „Der Sender ist bereit. Sag uns Bescheid, wenn du es auch bist.“ — ship agrees.
3. „Soll ich vielleicht die Ziege als Sachverständige hinzuziehen?“ — Pip's delighted reaction, then same choice.
4. „Wir können uns auch Zeit lassen.“ — ship takes a breath/reflects, then decides voluntarily it wants to send.

Avoid a lecture about imperfect problem-solving or making this another lengthy supportive encounter before Schwelle's Act II dialogue. Progress is a deliberate action on the physical transmitter **Send**, after ship consent; no automatic sending when circuit or tuning completes. Existing song or a text indication can play without requiring audio. A new received-signal indicator, then Tamu's cryptic, unidentified reply:

> **Stillsänger:** „Schön, dass du wieder da bist. Diesmal waren wir dran.“

> **Pip:** „Warte mal. Wieder?“
>
> **Schiff:** „Das ... dürfte eigentlich nicht möglich sein.“

End Act I here; no immediate explanation, Windturm, Tamu name, protests, diary or deletion. The following objective asks why the Stillsänger recognize the ship. Later #18 covers the corridor door, letter and first corroborating evidence, not the complete Act II.

## 3. Quest graph and order

```mermaid
flowchart TD
  Start[Musical invitation; both objectives]
  Start --> C[Core: inspect reference slot]
  Start --> KF[Cabinet: find fork]
  Start --> KM[Cabinet: find monocle]
  Start --> W[Workshop: inspect transmitter / ask Flick]
  Start --> D[Observation Deck: inspect dark corner]
  Start --> G[Ranke: water plant; take bloom]
  C --> T[Use fork; tune song]
  KF --> T
  T --> E[Optional cabinet echo and unrelated memory]
  D -. clue only .-> G
  G --> L[Light dark corner; take prism]
  W -. clue only .-> L
  L --> S[Optional: show prism to Flick]
  S -. clue only .-> X[Combine prism and monocle]
  L --> X
  KM --> X
  X --> P[Mount lens; restore power]
  T --> R[Both tracks ready]
  P --> R
  R --> V[Current sabotage admission; ship consents]
  V --> Send[Player sends the song]
  Send --> A6[Cryptic reply; end Act I]
```

The graph is a dependency graph, not an enforced room order. The fork prerequisite can be acquired before console inspection. The bloom/can can be found before the dark corner is inspected. Showing the prism is a clue, not an artificial gate if its use has been understood. All rooms can be inspected without inventory; only real prerequisites (fork installed, light placed, ring + prism, lens installed, power and tuning) gate their specific actions. Incidental humour, a keepsake memory and optional finds do not gate the final reply.

Example legal paths for paper review:

- **Tone-first:** Cabinet → Core tuning → (optional echo Cabinet) → Workshop inspection → Observation Deck → Arboretum → Observation Deck → Workshop → send.
- **Lens-first:** Observation Deck → Arboretum → Observation Deck → Cabinet (monocle and fork) → Workshop lens/circuit → Core tuning → Workshop → send.
- **Mixed:** visit both stations early, gather the fork and monocle together, tune or repair in either order. If the player finishes tuning last in the Core, objective indicates the remaining task; no artificial return to a cleared room.

Async scene changes must be milestone-based, not real elapsed time. The old coil, seed crystal, five-part lens and production `core-door`/shim dependencies are not added back.

## 4. Changes visible during play

| Room | Change | Payoff / reuse |
| --- | --- | --- |
| Cabinet | Register changes its sorting work; after tuning, an old key resonates | Optional old memory and visible reason to revisit, still unrelated to Stillgrund |
| Core | Reference slot empty → fork installed → tuned indicator; later quest evidence remains inactive | Physical progression, not list reset |
| Arboretum | Care station active, watering can removed/retained; wilted lantern glow restored; bloom removed/loaned | Character activity and targeted use; existing can and bloom; small state overlays only |
| Observation Deck | Shutters dark → portable glow reveals the prism; lens part removed | Existing corner and prism, persistent visual change |
| Workshop | Hat project continues; transmitter empty → lens mounted → connected → send status | Existing scene, mounted lens and circuit; Flick has his own hobby throughout |
| Corridor(s) | Free passage in Act I; optional dry door greeting | Contrast with Schwelle's later self-imposed pause, no premature Act II encounter |

Character interactions use an identifiable in-scene target; a bare click talks or inspects, selected inventory item is tried on the target. No global cumbersome verb menu is required for the MVP. Numbered multiple-choice options via mouse/touch/keyboard as in approved design, and safe incorrect item feedback. No actor, asset or stage repeats on reentry just to refill a search list. The owner should review whether bringing both decks into the initial free exploration creates too much cognitive load; the two clear local objective cues, inventory hints and optional help are the first remedy, before adding arbitrary locks.

## 5. Production and small increments

This revision is **not ready for implementation**. First agree the overall shape and the changes to Act I. Do not distract the existing minimal dialogue prototype; #18 remains blocked on owner review and can be adapted later if appropriate.

Recommended order after feedback:

1. Confirm or revise the concurrent two-track structure. Paper-check both complete routes and which objects genuinely need to be removed or newly retained. Inspect art geometry without generating media. Preserve a legal P5.2 reference.
2. Prototype at most one Act I-specific improvement after the choice experiment: either the initial free two-track navigation and explicit send gate (using existing interaction actions and no new room art), **or** the Ranke water/bloom chain if the owner chiefly wants to test additional point-and-click gameplay. Avoid both in one unreviewable change. Keep the remaining existing route and feature isolation.
3. Add the other approved character/quest interactions incrementally using the same show-not-consume logic as #18. No duplicate dialogue or inventory frameworks. Play human sessions to judge clarity, humour, overlap with search and pacing.
4. Replace the old finale by the agreed first-act reply once both tracks and consent are actually working; check that a direct normal start reaches the cliffhanger in either order. Review before widening Act II.

Existing assets: all five rooms, corridor geometry, fork and monocle sprites, watering-can, lantern-bloom, prism, tuning/console, lens and circuit panels, removal patches, winding key. Proposed low-cost additions: a few labeled character and physical hotspot overlays, watering/glow and signal-state cues, bilingual unvoiced dialogue and necessary data transitions; no new background, portrait or sound generation. Exact target locations, mask overlaps and inventory handling require inspection. No production requirement is waived by this proposal.

## 6. Review decisions for Johannes

- **Navigation:** Both decks open and repair tracks pursueable in either order, or retain guided progression for the first playtest? Recommendation: both open, with two concrete goals rather than a full mission checklist.
- **Search vs. adventure:** Do we want any mandatory full-room search before a quest item, or only contextually purposeful searches with individual inventory rewards? Recommendation: the latter, keep optional painted finds and existing production count until separately agreed.
- **Ranke:** Does the watering-can → lantern-bloom interaction feel satisfyingly causal, or like an extra errand? Recommendation: test the smallest version; keep the lamp/prism application in either case.
- **Memory/echo:** Keep the unrelated two-hundred-year anecdote as optional return exploration rather than gating the lift? Recommendation: yes. It humanizes the ship while reserving actual evidence for Act II.
- **Flick and revelation pacing:** Allow the prism to be shown for a clue but accept direct case assembly by a clever player? Recommendation: yes. Keep the ship's present disassembly confession just before sending, not hidden until the historical diary.
- **Opening/finale wording:** The draft lines demonstrate function and voice, not final script. Review aloud in German, then localize in EN; the already agreed cryptic reply stays the key milestone.

**Verification:** paper adaptation of the referenced P5.2 fixture and story, not a playable prototype. No assets generated, no code, runtime dialogue, production requirements, tests or existing implementation updated. No visual inspection or new game QA performed. Open questions and the technical impact of free deck access, individual rewards, non-consuming show and explicit send remain visible for the owner and eventual implementation agent.
