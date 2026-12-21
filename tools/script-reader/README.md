# Glimmer script reader

Run `npm run dev:reader` and open <http://localhost:4402/>. German opens by default.
Use **EN** to read the English page and **DE** to switch back. Scroll through the example
run or jump to **Other dialogue**. Browser Find covers both sections of the open language.
Open **ID and source** under a line for its ID, locale-specific text file and JSON pointer.
The disclosure also lists the files and references that bind the line to gameplay.

The reader joins the [validated example run](../playtest-p1/validatedPlaythrough.json)
to the [shared dialogue catalogue](../playtest-p1/loadFixture.js) also used by the adventure.
The run retains its recorded order and repetitions. Adjacent finds and puzzle moves are
condensed into stage directions. Other dialogue shows the remaining catalogue IDs once each
with their triggers, including the isolated speaker examples and their player replies. A placeholder such as `{item}` in an unused line denotes a value supplied
when that line is triggered. Edit the referenced game source and reload the development
page to see the new wording. Missing trace IDs produce a build error with the trace location.

## Review and verification

Run `npm run build:reader` from the exact candidate revision and serve only
`tools/script-reader/dist/` on a separate, access-controlled origin for remote review.
The footer shows the build revision and marks local changes. Use `npm run preview:reader`
to inspect the static output locally. The documents need no client scripts, media from the game,
browser storage or service worker. The normal Astro build uses a separate output directory.

Run `npm test -- tests/content/scriptReader.test.js`, then build the normal site
with `npm run build` and run `npm run test:e2e -- tests/e2e/script-reader.spec.js`.
Browser tests exercise the standalone build, both languages, the complete document,
native find, source details, storage sentinels and production exclusion.

For the writer review, record the footer revision, language, the unclear transition and
the ID/source of the line to revise. See the [Workbench feedback template](../../docs/DESIGN-WORKBENCH.md#feedback-and-later-tools).
