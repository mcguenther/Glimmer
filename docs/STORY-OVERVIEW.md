# Story overview

Spoilers. An entry point only: **if anything differs, the data files win**.

## A. Shipped mission: Merely A Small Misunderstanding

Data: [mission.json](../public/missions/small-misunderstanding/mission.json),
[rooms](../public/missions/small-misunderstanding/rooms/), [text](../public/missions/small-misunderstanding/text/).

**Plot.** A starship has four hours until first contact with the Quiet-Singers of Hush, and its gift, the
Resonance Lens, is in pieces around the ship. Pip hunts a saboteur. Solution: there is none. The ship's small
voice, afraid its wobbly song would be wrong, took the lens apart. The ship admits it, plays the song anyway,
and the Singers answer just as nervously.

**Cast**
- `ship`: the host; polite, precise, explains embarrassments away.
- `pip`: scanner drone; loud, boastful, keeps suspects.
- `small-voice`: the ship's doubts; short, hesitant sentences.

**Running gags:** the ship's excuses, the goat, Pip's one and "best" scanner and suspect list, tiny hats and
sorry cards, the wobble, the speech drafts.

| Room (items) | Starts: open / carried / known | Ends: gained, used, changed |
| --- | --- | --- |
| **Mission starts with** | `cabinet` only / nothing / lens scattered, Pip suspects sabotage | — |
| `cabinet` (12) | `cabinet` / nothing / as above | finds `brass-bezel`; gains `lodestone`, `tuning-fork`; opens `arboretum` |
| `arboretum` (11) | `lodestone`, `tuning-fork` / crystal is here | `lodestone` used on `floating-cluster`, freeing `seed-crystal`; gains `lantern-bloom`; opens `workshop` |
| `workshop` (12, conduits) | `tuning-fork`, `lantern-bloom` / coil is locked in the fabricator | gains `door-shim`; puzzle releases the coil (no item id); order bears the ship's signature; opens `observation-deck` |
| `observation-deck` (12) | `tuning-fork`, `lantern-bloom`, `door-shim` / Pip doubts the ship | `lantern-bloom` used on `dark-corner`, freeing `focusing-prism`; finds `speech-draft`; small voice heard; opens `core` |
| `core` (10, tuning) | `tuning-fork`, `door-shim` / Pip has guessed the culprit | `door-shim` on `core-door` frees `mounting-ring`; `tuning-fork` on `song-console`; confession |
| **Mission ends with** | all five rooms done | inventory empty, lens whole, epilogue, rooms replayable |

**Pip's suspect list** (`*.clue-suspects`, one entry per room, in the scenes before or after a search, never during
it): someone with a moustache, the goat, the cleaning swarm, the player (crossed out), the unnamed last one.
The other `*.clue-*` lines, `shard.*` and `*.minigame-*` exist in the text and audio, but the shipped game never
plays them.

## B. Stillgrund adventure (in development)

Sources, newest first: [Act I revision](STILLGRUND-ACT-I-REVISION.md#3-revised-quest-beats) (wins for Act I),
[German script](stillgrund-script/act-i.de.json), [story flow](STILLGRUND-STORY-FLOW.md#4-beat-by-beat-playable-story),
[characters](STILLGRUND-CHARACTERS.md#knowledge-and-reveal-boundaries-at-a-glance),
[reactions to shown and combined items](ITEM-REACTIONS.md).
Preview: [tools/playtest-p1](../tools/playtest-p1/fixture.json), `npm run dev:p1`.

**Act I comes first and stands alone** (owner decision 2026-12-23). It will replace mission A. Acts II and III are postponed,
and Act I does not hint at them. The earlier cliffhanger is kept in the [parked transition](STILLGRUND-ACT-II-TRANSITION.md).

**Plot of Act I.** The ship wants to answer a musical signal from the planet Stillgrund. The visitor repairs its sound
and transmitter. The ship admits it dismantled the lens out of stage fright and sends its greeting; Stillgrund answers with
an equally nervous chord.

**Plot of Acts II and III (postponed).** A message says they have met before. Solution: decades ago the ship befriended Tamu there,
took over too much of the planet's own building work, withdrew to protect them and Tamu, and erased its own
memory, agreeing that Stillgrund would make the next contact. Two tokens plus Tamu's fresh permission open the
sealed diary; the ship reads it by choice and reconnects.

**Cast** (the visitor speaks only chosen replies)
- Ship: formal, dry, anxious host. Small voice: plain, unsure.
- Pip: quick, self-important, warm.
- Schwelle: melancholy door; literal, weary wit.
- Register: archivist; exact, pedantically hospitable.
- Ranke: gardener; patient, translates plants.
- Flick: fabricator; effusive, makes tiny hats.
- Tamu: old friend on Stillgrund; warm, diplomatic, teasing.

**Running gags:** Pip's theories and the goat, hobbies keeping everyone busy, Flick's hats, door jokes.

| Beat | Starts | Ends | Preview today |
| --- | --- | --- | --- |
| **Mission starts with** | `arrival-vestibule` only, nothing carried, a call for help | — | yes |
| I-01/02 arrival | Pip's `scanner-cell` missing | ten `tutorial-*` things in the painted airlock; cell found and used on Pip; `lower-corridor` opens; both repair goals; `cabinet`, `core` open | yes |
| I-03 `cabinet` | nothing carried | six finds; Register lends `lodestone`, and `tuning-fork` once the console in `core` has been inspected; `monocle` stays missing | yes |
| I-04 lift | `lodestone`; key behind grille | `lodestone` (kept) gets `lift-service-key`, used on panel; upper deck open | yes |
| I-05 `core` | console covered | eight finds; `tuning-fork` on `song-console`; tuned | yes |
| I-05 `cabinet` again | tuned; index cards on the floor | five newly visible finds, `music-box-key` anecdote; Register hands over `monocle` | yes, [#42](https://github.com/mcguenther/Glimmer/issues/42); artwork later |
| I-06/07 `arboretum`, `observation-deck` | upper deck open | five finds; `watering-can` (kept) waters the pot, Ranke lends `lantern-bloom`; used on `dark-corner`; `focusing-prism` | three finds give the bloom; no watering |
| I-08 `workshop` | `monocle`, prism | seven finds; `resonance-lens` combined and fitted; circuit solved | three finds, then as planned |
| I-09 send | both repairs | confession, consent, Send; shutters open; the answer is music only; epilogue ([#77](https://github.com/mcguenther/Glimmer/issues/77)) | no: old Hush reply until [#29](https://github.com/mcguenther/Glimmer/issues/29) |
| **Act I ends with** | reply heard | greeting answered, story complete | no |
| [B1](STILLGRUND-STORY-FLOW.md#act-ii--the-forgotten-past) door (postponed) | message in words received | Schwelle opens `core` again | only the isolated `?encounter=door` talk |
| B2 `core` | door open | `thank-you-letter` found, shown to Schwelle: visitors were here | no |
| B3 `cabinet` | letter | shown to Register: sealed record, two token holders | no |
| B4 `arboretum` | B3; order with B5 free | `garden-gnome` hides the plant token | no |
| B5 `workshop` | B3 | `blueprint-roll`, shown to Flick: maintenance token; deletion was deliberate | no |
| B6 `cabinet` | both tokens, reply | permission in the reply verified | no |
| [C1/C2](STILLGRUND-STORY-FLOW.md#act-iii--remembering-without-taking-over) diary | two tokens | tokens used; ship opens and reads the [diary](STILLGRUND-STORY-FLOW.md#6-the-sealed-diary-causality-access-and-revelation) | no |
| C3 `observation-deck` | diary read | hear Tamu first, then reply | no |
| **Act III ends with** | — | contact resumed, voluntary on both sides | no |

## Unclear

- The lens now needs the calibrated sound. The drafted lines for a sender repaired before the sound cannot play
  (`stillgrund.core.ship-tuned-sender-ready`, `stillgrund.workshop.ship-need-sound`). #29 has to decide on them.
- Lens: the owner decided on five pieces (arc, crystal, coil, prism, ring). The keynote belongs with the lens but
  is not a piece of it. `epilogue.ship-keynote` still says "the last part". Change its text and both recordings
  together. German, chosen by the owner for now: "Dann nehmen wir die. Die Linse ist fertig, sie braucht nur noch
  einen Ton. Meinen Grundton. Ich hatte ihn ganz nah am Herzen. Im wörtlichen Sinn." English proposal: "Then it will
  do. The lens is finished, it only needs a note. My keynote. I kept it close to my heart. Quite literally."
- Act I draft: `stillgrund.workshop.pip-goat` crosses the goat off a list that the draft never sets up. #77 adds the setup.
- The preview opens with Stillgrund but still ends with the shipped Hush finale (#29).
- `mission.json` calls the ship "she"; the character cards use "it".
