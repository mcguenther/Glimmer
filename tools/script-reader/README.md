# Glimmer script reader

Run `npm ci` once for a fresh checkout. Run `npm run dev:reader` and open
<http://localhost:4402/>. German opens by default. The command also starts the game preview at
<http://localhost:4401/> for the entries below, or uses the one that already runs there.
Use **EN** to read the English page and **DE** to switch back. Scroll through the example
run or jump to **Other dialogue**. Browser Find covers both sections of the open language.
Open **ID and source** (ⓘ) beside a line for its ID, text file and JSON pointer. Mission lines live in
`public/missions/<mission>/text/<room>.json` or `story.json`, with both languages in one entry.
The disclosure also lists the files and references that bind the line to gameplay.

The reader joins the [validated example run](../playtest-p1/validatedPlaythrough.json)
to the [shared dialogue catalogue](../playtest-p1/loadFixture.js) also used by the adventure.
The run retains its recorded order and repetitions. Adjacent finds and puzzle moves are
condensed into stage directions. Other dialogue shows the remaining catalogue IDs once each
with their triggers, including isolated speaker examples and player replies. Missing line IDs
or translations produce a diagnostic with the source location.

## Filter the script (#11)

The search field, **Speaker**, **Room** and **Section** narrow the script to matching passages.
They combine, so Pip in the Cabinet during the run is three choices. Matches keep their order
and stay under the heading of their visit. Later visits to a room are numbered. The run and
**Other dialogue** are counted separately. Lines which can occur anywhere, such as
help and tool case remarks, are listed under **No fixed room**. A room or section alone also keeps
the stage directions of its visits.

**In context** opens a match in the whole script. **Back to the matches** restores the filtered
list at the same place. Filters last in the tab, also across a language change or a reload.
The draft page keeps its plain search.

## Play from a line (#15)

▶ at the end of a line opens the game shortly before it. The bar at the top names the line and the
steps left to do, such as taking the tuning fork and using it. Without steps the line follows
by itself. **Restart here** repeats the entry. **To the script** returns to the same
place with the same filters. The steps are also listed under **ID and source**. A pale ▷ marks
a line without an entry and says why.

- An entry repeats the recorded run up to that point through the game's own guarded actions
  ([passages.js](../playtest-p1/passages.js)). The speaker examples open at their existing checkpoint.
- The link carries a passage number and a version made from the catalogue, the game data and the run.
  The game rejects a link from any other version. Reload the script and select the line again.
- The session stays in memory. A reload starts at the entry again. Normal saves, settings and the
  preview's own saved run are neither read nor changed.
- Static builds contain the same links. They need the game preview on the reader's own computer,
  built from the same content. **To the script** always opens <http://localhost:4402/>. Use the
  browser's Back button to return to a reader hosted elsewhere.

`npm run test:e2e -- tests/e2e/passages.spec.js` plays a sample of the entries in both languages. After
changes to the run, the dialogue or the preview, set `GLIMMER_ALL_PASSAGES=1` to play every one
(about two minutes).

## Read and revise the planned draft (#35)

The header switches between **Im Spiel** (the implemented game, described above) and
**Entwurf Akt I** at <http://localhost:4402/draft.html>. The draft page is German only and reads
the [editorial draft](../../docs/stillgrund-script/act-i.de.json). It is planning content, not a
validated playthrough. Scene order is a reading order. Conditions, outcomes and staging notes are
shown in their authored English. Lines which the game already has are marked, with the game's
wording where the two differ. Unknown fields and references without a target are listed at the top.

**Nur #28** narrows the page to Cabinet, lift, Core and upper corridor (also `draft.html?scope=28`).
The scope, its short orientation and owner decisions which the draft text does not yet reflect live
in [reviewNotes.json](reviewNotes.json). Remove a pending note once the draft has been revised.

Editing works as on the game page, for German only, with its own tab drafts. **Lokal speichern**
writes to the draft file and leaves the game unchanged. An export carries `"source": "act-i-draft"`,
and the same apply script validates it against the draft. The download is named
`glimmer-draft-REVISION.json`.

Approval is explicit. Under **Freigabe #28** choose a verdict, add notes, copy the text and post it
on the issue. Reading, editing or saving records no approval.

## Review the reading layout (#34)

Compare the German opening at 1280 × 720 with dev base `785809c7cb15ea3fae740a1b699b3aee508ece45`.
At default zoom the first screen in Chromium fits six complete dialogue passages instead
of one. Jump to the second visit to the core using the numbered scene links. Search for
Pip and press Enter to cycle. Repeated catalogue contexts appear once per adjacent group.
Check individual triggers and recording warnings with ⓘ. On narrow screens the tools
move above the script. Static builds support export only.

## Review item handovers

In **Other dialogue**, search for `cabinet.fork-loan` or `arboretum.bloom-loan`.
Each handover names the giver and item on the line that transfers it. **ID and source**
shows the event ID, the line ID and the location of `itemGrant` in the example data.

Run `npm run dev:p1` and open its existing speaker examples
[Register](http://localhost:4401/?encounter=register-handover&lang=en) and
[Ranke](http://localhost:4401/?encounter=ranke-handover&lang=en). Either link accepts `lang=de`
for German. Register becomes available after the Cabinet search. Ranke's example offers a
reply as soon as the Arboretum is open. The latter is a mechanic check for a handover with
no search prerequisite. The [Act I watering event](../../docs/stillgrund-script/act-i.de.json)
remains an authoring reference.

The examples share the preview's room, dialogue and inventory controls. Replaying a
handover conversation keeps its tool case and room progress, including spent items.

## Edit and export dialogue

1. Click dialogue directly or select **Edit dialogue** and use a pencil button.
   Press Enter to continue to the next line or Shift+Enter for a line break.
   **Next change** cycles through edited occurrences in the current language.
   The editor shows the original source template and the draft in the current
   language. Preserve placeholders such as `{item}` and `{name}`. The example run substitutes
   the example's values in the displayed dialogue as you edit.
2. Switch between **DE** and **EN** to edit both versions. Every appearance of an ID in the
   same language shares its draft. Use **Discard change** to restore the original throughout
   the reader. Drafts are stored in the reader tab and survive navigation and reload there.
3. Use **Save locally** in the local development reader, or open **Export changes** to
   download or copy the JSON. The export contains the version, full Git
   revision and only changed entries. Each entry contains `id`, `language`, `original` and
   `revised`. Keep the export outside the checkout if it is only for local review.

## Save directly in the local reader

Run `npm run dev:reader` and open <http://localhost:4402/> in the project's checkout.
**Save locally** (**Lokal speichern** in German) sends the drafts in both languages to the
local development server. The server runs the same Python 3.10+ validation and application
as the export workflow below. The reader refreshes after a successful save, and applied
drafts become the new originals. You can review the local edits with `git diff`.

If a save is rejected, the reader displays the error and keeps the drafts in the tab.
Reload to pick up source changes. The reader keeps drafts that no longer match their source
under **Older drafts**. Copy their text into the current line after review. One save can
run at a time, and the server accepts save requests from the same localhost origin.

## Review the diff and apply locally

Open **Export changes** for copyable commands with the corresponding Git revision and
download filename. Use that checkout and install dependencies with `npm ci` once if it
is fresh. The apply command needs Python 3.10 or later, Git and the project's Node.js setup.
Run the following from the repository root with the path to your export.

```bash
python3 tools/script-reader/apply_dialogue_edits.py ~/Downloads/glimmer-dialogue-REVISION.json
python3 tools/script-reader/apply_dialogue_edits.py ~/Downloads/glimmer-dialogue-REVISION.json --apply
```

The first command validates the batch and prints a unified diff. The second explicitly
applies that batch after validating it again. The script looks up IDs in the shared preview
catalogue and changes the exact JSON string tokens in their authoring files. Unrelated local
edits and formatting are preserved. A different HEAD, a changed original, an unknown or
ambiguous ID, a conflicting entry or invalid text rejects the batch before any source writes.
For stale exports, open a reader built from the current checkout and review the wording again.

Reload the page in `npm run dev:reader` or rebuild with `npm run build:reader` to check the applied text.
The regenerated reader marks language changes relative to the build's Git revision and flags
the other language when only one changed. Lines whose file
does not exist in that revision are not marked. After applying an export, the tab retires drafts
that already match the refreshed source. Open `npm run dev:p1` at <http://localhost:4401/>
to check the updated wording in the isolated adventure preview. If a recorded line differs
from its timing transcript, the reader flags it and the preview shows the written line without
playing its old take. The workflow ends with the local source edits and review.

## Serve and verify

Run `npm run build:reader` from the exact candidate revision and serve only
`tools/script-reader/dist/` on a separate, access-controlled origin for remote review.
The footer shows the build revision and marks local changes. Use `npm run preview:reader`
to inspect the static output locally. Both the hosted build and the preview use the
export workflow. Reading and Browser Find work with JavaScript disabled.
Editing uses browser JavaScript and tab-scoped storage on the reader's separate origin.
The reader has no service worker, and the normal Astro build uses a separate output directory.

Run `npm test -- tests/content/scriptReader.test.js tests/content/scriptDraft.test.js tests/content/dialogueEdits.test.js`, then
build the normal site with `npm run build` and run `npm run test:e2e -- tests/e2e/script-reader.spec.js`.
The tests cover repeat and placeholder handling, bilingual drafts, discard and export,
dry run and application, local browser saves and failures in a temporary checkout, and
isolation from the normal game site.

For the writer review, record the footer revision, language, the unclear transition and
the ID/source of the line to revise. See the [Workbench feedback template](../../docs/DESIGN-WORKBENCH.md#feedback-and-later-tools).
