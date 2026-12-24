# Stillgrund — Character Cards

**Writer-facing reference · 2026-12-18 · spoilers for all three acts**

Companion to [the story and puzzle flow](STILLGRUND-STORY-FLOW.md) and [Issue #17](https://github.com/mcguenther/Glimmer/issues/17). These cards preserve the established characterization of Ship, Pip and the small voice, develop the proposed supporting characters, and record information boundaries for the agreed Windturm / Tamu backstory. They are an editorial reference, not a new game content pack, recorded script, rendering specification or implementation approval.

Existing characterization and speaker IDs are grounded in the earlier story discussions and the playable [mission manifest](../public/missions/small-misunderstanding/mission.json), [dialogue](../public/missions/small-misunderstanding/text/) and P5.2 reference at `50b7f49`. Older dialogue is evidence of voice and comedic rhythm, **not** of the revised plot: the old Hush/first-contact claims, five-piece lens and old ending must not be reintroduced. The existing ship name, Geflecht, age, companion, hobbies and sentient nature stay. New names and examples are working proposals unless already agreed in the story.

**Since 2026-12-23** Act I ends with a musical reply and no mystery. Where these cards mention A6, the reply in words now belongs to the start of Act II; see the [parked transition](STILLGRUND-ACT-II-TRANSITION.md). In Act I the ship can name the cause of its stage fright.

## How to use the cards

- **Write German only during the creative script phase.** Distinguish the voices through sentence rhythm, idiom, interests, attention and reactions; do not make all speakers dry or terse. Longer, ordinary exchanges are welcome. Reserve a very short line for a punchline, a vulnerable interruption or the cryptic A6 greeting. Translate intent naturally into EN later; both languages are required for playable content.
- Let humour arise from personalities, local circumstances and occasional absurd details. Do not constantly make jokes, explain the theme of autonomy or comment on the player's use of hints. The visitor is silent outside explicit selected dialogue options; optional silly choices can lead back to the same selection; no forced personality or negative evaluation of assistance.
- Each card has one stable **speaker ID** for reference. `ship`, `pip`, `small-voice` are already used by the manifest; all additional IDs are proposed. Use a single character card per actual narrative voice. New display names in EN and final vocal performance remain for review.
- Keep facts a character privately knows separate from what the player has established. Use the knowledge boundaries below and the beat IDs A1–C3 in the story flow. A character can decline to speculate, but should not conveniently forget facts just to preserve a puzzle.
- Dialogue samples are new, **illustrative German drafts**, not canonical line IDs or a second script catalogue. The German editorial draft is held in [the structured script](stillgrund-script/act-i.de.json) until migration into the game's bilingual source. The game/workbench must then read the same definitions, linked to the cards rather than copied here. No new audio or artwork has been authorized.

## ship — Das Schiff

**Role / presence:** protagonist; self-aware vessel of the Geflecht, about four hundred years old. Its chosen name is *Eigentlich nur ein kleines Missverständnis* (already introduced in `intro.ship-welcome`). Ambient voice throughout the vessel; a visible crystal/console in the Core for direct interactions. Use its established speaker and voice identifiers.

**Personality:** cultured, friendly, diplomatic, conscientious, capable and sentimental. It would like to appear composed and competent, takes pride in its collection, music and hospitality, and worries about making a poor impression. It can be endearingly overprecise and downplays embarrassment as an administrative or technical irregularity. The vulnerability is genuine; it is not an act.

**Desire / flaw / change:** wants to greet an apparently unfamiliar world with a beautiful song. When anxious, it prepares compulsively, changes things and hides behind explanations. It confuses helpfulness and fixing things with doing the right thing. In the past, its enthusiasm for Stillgrund's projects caused a civic dispute and hurt its friend Tamu. The present ship cannot remember that. By C3 it can stand in an imperfect relationship without having to manage it. It is not a flawless guide, a secret antagonist or an all-knowing narrator.

**Relationships and interests:** created Pip with an independent opinion and is simultaneously proud, fond and gently exasperated. It has regard for the other machines as independent beings and respects their projects. Collects eccentric keepsakes; has sung to a crystal, tells ridiculous stories about other named ships, and enjoys music. Tamu was an old friend but only becomes recognizable as such after the diary. The ship is its own person, not a metaphor to explain to the audience.

**Speech / humour:** polished, courteous, precise German; sometimes an extended explanation, sometimes a meticulously dry aside. Understatement and self-irony, not contempt. Comedic contrast between immense age/capability and ordinary social nerves. As emotion becomes more explicit, its language can be plain and direct instead of continually formal. Its occasional use of terms such as *Gastgeberin* in existing dialogue need not imply a changed character identity.

**Information boundary:** A1–A5 genuinely expects first contact; can admit dismantling the present lens at A5 but cannot identify its emotional origin. A6 surprise is real. B2–B6 learns the past only from evidence alongside the player; does not know who erased it. C1 may freely decide to open the diary. C2 recognizes its own authenticated entry; reading restores knowledge, not necessarily every lost episodic experience. C3 takes a conversational, non-directive approach.

**Example (new draft, routine inspection):**

> „Das ist ein recht schönes Stück. Ich weiß nicht mehr, wo ich es herhabe, aber das ist bei einer Sammlung dieser Größe nicht weiter ungewöhnlich. Ich habe vor hundert Jahren mit einem Verzeichnis angefangen. Es ist an sich ein sehr hübsches Verzeichnis.“

**Voice anchors:** `intro.ship-welcome`, `cabinet-enter.ship-collection`, `cabinet-enter.ship-only-scanner`, `shard.weave`, `shard.name`, `shard.pip`. The two-hundred-year-old anecdote behind the ship's name is unrelated to Stillgrund; in Act I a tour group takes its song for the fire alarm.

## small-voice — Eine leise Stimme

**Role / presence:** a distinct narrative speaker representing the ship's vulnerable internal voice. Not a second individual, hidden occupant, separate machine or historical witness. Existing manifest deliberately shares voice profile `ship`; do not add another voice or physical character without an explicit decision.

**Personality:** hesitant, sensitive, reflective; gives words to reservations that the composed ship would otherwise downplay. It can be hopeful and quietly curious, not only afraid. It is not an omniscient subconscious or an oracle.

**Desire / flaw / change:** wants to be accepted, even when the song or greeting is imperfect; fears disappointing or overwhelming others. It embodies uncertainty and the surviving emotional association, not the erased factual memories. After the diary, the ship can acknowledge that emotion without needing the small voice to interrupt as often. It need not vanish or be “cured”.

**Relationships and interests:** shares the ship's experience and attachment; is one emotional register of the same being. Pip can initially be confused by hearing it but remains reassuring. Avoid staging a debate between two distinct people inside the ship.

**Speech / humour:** more personal, unguarded and concrete than the ship. Hesitation and occasional very short lines are appropriate, but do not use ellipses, whispers or ominous portents mechanically. Humour can be gentle and incidental, for example a realistic concern about an overprepared greeting; it does not need its own running gag.

**Information boundary:** before A6 may express unexplained unease about this particular greeting. Never name Tamu, the Windturm, Stillgrund's history, the pact or self-erasure before C2. At C2 the same person recognizes why the feeling persisted. It must not be used to leak clues the ship has forgotten.

**Example (new draft, before the signal):**

> „Vielleicht ist es gar nicht die Lautstärke. Ich würde nur gern einmal wissen, wie es dort ankommt, bevor alle anderen es hören.“

**Voice anchors:** `observation-deck-enter.voice-too-loud`, `core-leave.voice-unfinished`, `core.minigame-done`, `epilogue.voice-stay`. Adapt old plot-specific wording if needed, not the emotional character.

## pip — Pip

**Interaction proposal:** persistent companion target in the bottom-left control area across scenes. Normal click allows talking/help; with a carried item selected, click to show it or apply it. Showing retains the item, installing the tutorial scanner cell consumes it once. Pip and the hint are one button (owner decision 2026-12-23). During the arrival tutorial Pip introduces the reason for the visit before the ship speaks.

**Role / presence:** the visitor's companion and self-appointed investigator, an existing floating scanner drone. Reuse its representation, hint controls and companion role. Built by the ship after the Stillgrund departure (new story chronology).

**Personality:** curious, energetic, good-hearted, impulsive, self-assured and comically convinced of his investigative talent. He likes discovering things, naming suspects and reporting results with great importance. His mistakes stem from enthusiasm, not stupidity. When the ship is genuinely distressed, he can put his theories aside.

**Desire / flaw / change:** wants to be useful and solve the mystery. Often makes a confident inference from inadequate evidence, sometimes makes it harder than necessary. His hasty sabotage theory helps the comic opening, but must not turn into suspicion of the victim or an extended blame game. He learns along with the visitor rather than magically solving everything. He can also occasionally notice something important that everyone else missed.

**Relationships and interests:** the ship made him and gave him an independent opinion. Their warm dynamic works because Pip takes himself seriously and the ship sees the absurdity with affection. He enjoys scanning, improvised lists, collecting peculiar facts and trying on the role of a detective. He is friendly to the other machines; his guesses about the goat or unusual objects are comic, not mean.

**Speech / humour:** lively, direct, spontaneous, sometimes bursts of short sentences, but can happily go on about an exciting find. Loves confident conclusions, odd comparisons and reversals of his own logic. Avoid a constant stream of quips, repeated catchphrases, infantilized speech or narrator commentary on the player's activity. Hints are optional and nonjudgmental; he realizes the visitor may have already solved something.

**Information boundary:** no personal memory of the old visit. Before A6 he investigates the dismantled lens; A5 confession resolves present sabotage. A6–B6 he can suggest plausible questions or rooms based on observed clues, never assert the answer. After C2 he can react warmly; do not appoint him to summarize the lesson.

**Example (new draft, a clue that genuinely matters):**

> „Moment mal, den Stempel habe ich doch schon irgendwo gesehen! Und zwar auf dem Brief. Ich scanne ihn gleich nochmal, damit ich auch etwas wirklich Sinnvolles getan habe.“

**Example exchange (voice reference, not a mandatory beat):**

> **Pip:** „Ich habe eine Theorie.“
>
> **Schiff:** „Ich habe vorsorglich die Schotts geschlossen.“

**Voice anchors:** `intro.pip-sabotage`, `intro.pip-scanner`, `cabinet-enter.pip-best`, `workshop-enter.pip-hats`, `core-leave.pip-goat`, `epilogue.pip-true`, plus `shard.pip` for origin.

## schwelle — Schwelle

**Role / presence:** independent corridor door at the entrance to the Core, not the production `core-door` interaction. Door and small identifiable speaker/light are in-scene targets. Conversation and showing an item are separate interactions; doorway remains usable after agreement.

**Personality:** melancholy, thoughtful, a little weary of routines, quietly witty. Has been doing a valuable job without being noticed. She is dissatisfied with how little choice and social contact her work offers; her feelings need not be “fixed” by the visitor.

**Desire / flaw / change:** wants to be more than an object people pass through. She pauses normal entry after A6 and wants to be understood. Through a supportive but entertaining conversation, she makes her own decision about opening and being a host. Joke choices can elicit a reply and return to the same menu; helpful choices lead to the next step. She remains entitled to her feelings and boundaries afterward.

**Relationships and interests:** hears corridor traffic, likes being asked rather than commanded, has a precise memory for who crossed her threshold. She may develop an interest in stories from visitors; the ship acknowledges her autonomy. Pip may make well-intentioned offers, but never lubricates, forces or mocks her into submission.

**Speech / humour:** unhurried, matter-of-fact and observant. Her humour arises from literal restrictions of being attached to a doorway: travel, holidays, footsteps, a calendar full of open days. She can speak in longer personal sentences. Avoid a caricature of mental illness, therapy vocabulary, gloomy monologues or reducing her to a talking lock.

**Information boundary:** during B1 has no reason to discuss Stillgrund. B2: when shown the retained letter, recognizes the visitor stamp in her own local ledger (three guests, a peculiarly large number of teacups) and suggests Register. She remembers the passage, not the friendship, political debate, diary contents or deletion. Do not give the clue as an arbitrary reward for saying the correct supportive sentence.

**Example (new draft, a silly-choice loop):**

> **Player option:** „Hast du schon mal versucht, dich um die eigene Achse zu drehen?“
>
> **Schwelle:** „Jeden Tag, seit ich hier eingebaut wurde. Es hat mich bisher nicht besonders weit gebracht.“
>
> Return to choice list.

**Example (new draft, after opening):**

> „Ich hätte nicht gedacht, dass sich mal jemand mitten im Flur Zeit für mich nimmt. Wenn du später wieder hier vorbeikommst, kannst du mir ja erzählen, was du im Kern gefunden hast.“

## register — Register

**Role / presence:** independent little archive reader/curator in the Cabinet; visible local embodiment and two marked deposit slots. Keeps sealed records without being able to read them prematurely. Do not turn it into omniscient ship storage.

**Personality:** meticulous, curious about provenance, proud of good documentation, rather particular about classification. Earnest and hospitable in its own way. It values the stories behind objects more than collecting for its own sake.

**Desire / flaw / change:** wants each object or record to be traceable and correctly identified. In B3 it is delighted to finally associate a mismatched letter and old archive entry. Its bureaucratic habits can be amusing, but it does not arbitrarily withhold help or demand paperwork to prolong the game. The two tokens and fresh invitation are real safeguards independent of its preferences.

**Relationships and interests:** archivist of the ship's keepsakes; occasionally disagrees with the ship about whether a beautiful shelf counts as an orderly filing system. Pip's speculative categories unsettle it. Interested in obscure provenance, inscriptions, the histories of mundane objects and well-designed labels.

**Speech / humour:** explains things carefully and economically but can become unexpectedly animated when an archivally interesting detail appears. Dry pedantry and exact exceptions, not monotonous official jargon. It is distinguishable from the ship: the ship minimizes awkwardness, Register takes the tiny classification ambiguity genuinely seriously. Do not make it an exposition dispenser.

**Information boundary:** before B2 letter plus corroborated stamp are missing; it need not recognize anything about Stillgrund. B3 identifies matching sealed record and custody holders, not author or readable content. B6 verifies the independent release signature and both token prerequisites; cannot release before they are satisfied. C1 authenticates the unlocked author only when the ship consents and opens. It never knew the contents simply because it held them.

**Example (new draft):**

> „Das ist tatsächlich der Eintrag, den ich gesucht habe. Ich hatte ihn bisher nur unter dem Datum abgelegt, weil niemand mehr wusste, was es mit dem Stempel auf sich hat. Davon abgesehen hat er einen ausgezeichneten Platz im Archiv.“

## ranke — Ranke

**Role / presence:** independent garden intelligence in the Arboretum, tied in the preview to a visible watering/monitoring head or temporary plant-care device. Offers an unusual way of experiencing the garden; possible plant voices are Ranke interpreting observable plant responses, not new required individual cast members.

**Personality:** attentive, patient, exploratory, fond of odd details. Notices the small changes others overlook, reasons from what grows rather than from abstract plans. Takes gardening seriously while being amused by plant quirks. More sensuous and observational than the ship; not a dispenser of wisdom.

**Desire / flaw / change:** wants to cultivate a lively and varied garden and perform small horticultural experiments. Sometimes becomes engrossed in a new arrangement and misplaces a label. After B3 its own activity changes the visible care station; the visitor helps locate the old plant tag associated with the gifted seeds. Its interest in plants is valuable in itself, not just an allegory about the ship.

**Relationships and interests:** fond of the ship's ancient crystal and gifts; tolerates the goat, enjoys discussing unusual growth patterns and takes pride in the lantern bloom. Its gift from Stillgrund is a cherished specimen, not evidence that Ranke knows the political history. May quarrel gently with Flick about whether mechanical ornaments belong in plant beds.

**Speech / humour:** conversational, relaxed, descriptive; personifies plants just enough to make them relatable while remaining aware it is observing biological processes. Unexpectedly specific remarks about time, growth, weather or the temperament of cacti. Avoid incessant gentle life lessons, plant puns or claiming that all plants literally talk.

**Information boundary:** A4 can discuss the bloom without naming Stillgrund. B4 after Register identifies the tag can remember a seed gift from old visitors; the name/association is established by the label/stamp, not forgotten at its convenience. Knows neither the full Windturm history, the protests nor the deletion. Custody token is in the keepsake, with no ability to open the diary alone.

**Example (new draft, while rearranging):**

> „Kannst du dir vorstellen, dass ich diesen Topf drei Jahre lang jeden Morgen ein winziges Stück gedreht habe? Jetzt wächst die Pflanze endlich in die Richtung, in die ich sie haben wollte. Und ausgerechnet heute habe ich beschlossen, das ganze Beet umzustellen.“

## flick — Flick

**Role / presence:** eccentric autonomous fabricator in the Workshop; visible output device/reader distinct from the transmitter. Creates little objects and pursues aesthetic experiments. The scene may change when it sets up its hat display after the repair, without undoing previous finds.

**Personality:** effervescent, inventive, aesthetically opinionated and easily sidetracked. Good at fabrication and designing objects, much less interested in repetitive routine jobs. Not an incompetent mechanic: it is capable, proud of its craft and chooses what it pays attention to.

**Desire / flaw / change:** wants to create things that are surprising or beautiful, ideally tiny hats. Ordinary maintenance is less appealing; its unusual physical organization makes it harder to find an earlier receipt. It recognizes the value of the visitor's investigation once the receipt is brought to its reader and can explain the audit clearly, without suddenly becoming foolish.

**Relationships and interests:** enjoys a friendly disagreement with Register about the right use of paper and with Ranke about pots, ornaments and scale. The ship respects its projects even when a requested part needs repair. Pip can appreciate the hats or be puzzled by their purpose. These are potential interactions, not extra quests or a requirement to implement aside scenes.

**Speech / humour:** enthusiastic, associative, expressive. Speaks in concrete ideas about shape, material and proportions; can describe an unnecessary invention at length if the player asks. Dead-serious enthusiasm for absurd impracticalities. Avoid constant shouting, random nonsense, or making technical clues unintelligible by joke density.

**Information boundary:** A5 knows transmitter and lens work, not the historical reason for sabotage. B5 after showing the old receipt recognizes the associated Windturm drawing and matches the job number to a local audit summary of an **authorized intentional** memory deletion. Authorization identity and motive are absent from this copy. Flick must not infer the ship's responsibility from a recognizable signature on that receipt: the protected authorization field belongs to C2.

**Example (new draft):**

> „Das da drüben ist mein bisher kleinster Zylinder. Ich wollte ihn Pip schenken, aber er hat mich vorhin darauf hingewiesen, dass er gar keinen Kopf hat. Ich persönlich finde, dass man deshalb nicht gleich auf einen Hut verzichten muss.“

**Voice anchor:** the established fabricator joke in `workshop-enter.pip-hats` and `workshop-enter.ship-expressing`; Flick's own voice is new.

## tamu — Tamu

**Role / presence:** older Stillsänger, the ship's historic friend and former elected council representative; present only through the musical/radio contact and possibly excerpts of the ship's diary. No planet visit, character portrait or flashback scene needed. At A6 the speaker is heard as a Stillsänger without necessarily displaying their personal name; identify Tamu after C2. “Tamu” is the current working spelling.

**Personality:** warm, diplomatic, patient, sociable, capable of understated teasing. A loyal friend who formerly avoided making his friend feel unwelcome. Neither a flawless wise elder nor a representative of every Stillsänger opinion. Has an ordinary life, opinions and hobbies separate from the ship.

**Desire / flaw / change:** advocated exchange at the time and was genuinely pleased by the ship's friendship and help. Understated growing civic opposition and the threat to his office because he cared about his friend. Did not ask the ship to erase its memories or to manipulate politics on his behalf. Now takes part in the society's independently initiated, collectively legitimate contact; accepts that old disagreements and friendships can coexist. Exact intervening political career is not needed to understand the plot.

**Relationships and interests:** enjoys the music and ongoing Windturm projects, even imperfect ones. His daughter working on the rebuilt upper section is a possible ordinary-life detail already present in the reunion draft; avoid turning her into another required character. He knows the ship well enough to tease it affectionately. He respects those who objected to the excessive influence and the community's autonomy; do not dismiss protesters as ignorant or ungrateful.

**Speech / humour:** natural conversational turns, often warmer and longer than the ship. He is sensitive to awkwardness and may defuse it with an everyday observation or a dry joke. Avoid portentous proverbs, artificially fragmentary answers, sermonizing or alien pseudo-archaic syntax. A6 is a deliberate exception: short, cryptic and surprising.

**Information boundary:** knows the former visits, council dispute, pact, memory deletion and release arrangement. He recognizes the ship's song and can legitimately issue a fresh invitation to release the record in its metadata. He does not casually explain the past in the first acknowledgement; time and space to decide whether to read are part of respecting the ship. C3 can talk openly, after the ship reads its own record. He need not claim every Stillsänger shares his opinion, and does not dictate the ship's emotions.

**Example (A6, owner-approved):**

> „Schön, dass du wieder da bist. Jetzt sind wir so weit.“

See the [German script draft](stillgrund-script/act-i.de.json).

**Example (C3, after recognition):**

> „Ich muss dir unbedingt mal die neuen Aufnahmen vom Windturm vorspielen. Früher haben wir uns wochenlang darüber gestritten, wie viele Röhren man oben anbringen kann. Meine Tochter hat jetzt einfach einen zweiten Stock gebaut.“

The ship can ask a follow-up; Tamu's warmth comes from an actual conversation, not just a final punchline.

## The visitor (not a speaker with a fixed personality)

The player is an undefined guest aboard the vessel who happened to have time. Not a chosen hero, professional investigator, therapist or comic narrator. No established name, backstory, age, personality, voiced idle lines or unsolicited turns. Selected dialogue options express approaches to the current situation and may be silly, practical, kind or curious; they do not assign a canonical personality. Inventory actions are independent of dialogue choices. Player options are not evidence of permanent opinions or relationships. Do not use the visitor to state the game's message.

## Knowledge and reveal boundaries at a glance

The story flow is authoritative for beat prerequisites; this table guides writers when changing a line. “Knows” is writer-facing, not automatically a reveal.

| Character | A1–A5: apparent contact | A6–B2: reply and first proof | B3–B6: independent investigations | C1–C3: diary and reunion |
| --- | --- | --- | --- | --- |
| Ship + small voice | Present lens sabotage and vague nervousness; no Stillgrund autobiographical memories | Learns it has been known before; genuinely puzzled | Learns facts from evidence, no author/motive | Chooses to read; recognizes own action and emotional trace, then reconnects |
| Pip | Newer than prior visit, guesses about current sabotage | Surprised and curious | Helps with known clues, no historical certainty | Shares a friend's reaction, no final lesson speech |
| Schwelle | Local passage records, personal concerns | B1 conversation; B2 stamp confirms old visit | May repeat corroboration, no further secret | Friendly revisits, no new reward |
| Register | Sealed entry and verification mechanism; no readable past | Matching case not yet established | B3 identifies entry/holders; B6 validates external invitation; author hidden | Opens only with consent/conditions; author then visible |
| Ranke | Current garden and unrelated gifts/catalogue | No automatic historic exposition | B4 matched seed gift and custody token | May react to what the player/ship shares |
| Flick | Current workshop and unrelated old files | No automatic archive information | B5 drawing and limited intentional-deletion audit; no author or motive | May react to what the player/ship shares |
| Tamu | Privately knows former visits, dispute, pact and deletion; not yet in conversation | A6 recognizable song prompts personal acknowledgement & protected release invitation; only the cryptic greeting exposed | Does not insert an explanatory second message | Identified by the diary; openly speaks about independent developments and reunion |

Do not have an autonomous character conceal evidence it would naturally share through an available item interaction. The separation is based on actual local records, limited access and what has been matched, not coordinated withholding. B4 and B5 may swap order without changing these rules. The player can learn of the joint Windturm project and intentional erasure in B5, but the self-erasure, threatened removal of Tamu and reason for leaving are reserved for the diary. The political protesters are not individual antagonists requiring new characters or assets.

## Workbench handoff (future, not implementation)

These are stand-alone editorial cards keyed by stable speaker IDs, separate from the runtime dialogue. Keep this as the one reference for character personality and writing constraints. The cast table in the story flow remains a compact navigation summary; its location/quest role concerns the sequence and must not grow into a second collection of biographies.

When the owner prioritizes this extension of the [workbench](DESIGN-WORKBENCH.md) (#7), consider a character index and a click on each speaker in the continuous script reader (#10) opening the relevant card, including a filter for that speaker's existing lines (#11). Distinguish **writer spoilers** from player-facing preview and optionally flag information before its permitted beat. Use the same repository content as the card source, do not hand-copy dialogue or build a separate editor now. If extraction is needed later, agree a small structured representation (e.g. data file keyed by the existing IDs) with a single authoritative source rather than maintaining Markdown and JSON in parallel. No new schema, workbench route, voice profiles, dialogue lines, portrait assets or implementations are introduced here.

**Editorial review:** check a set of exchanges aloud without speaker names to see whether Ship, Pip, and the four local machines sound distinct. In particular, keep Register and Ship's dry humour, Ranke and Schwelle's unhurried voices, and Flick and Pip's enthusiasm distinct. Preserve the existing identities and refrain from overusing each character's defining gag. Review later against actual preview, then EN localization. The exact stories within private diaries and all non-existing line IDs remain drafts. No separate character-card UI, art, voices or code exercised; documentation-only proposal.
