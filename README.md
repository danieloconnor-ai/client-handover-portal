# The end-of-day handover

[Open the interactive client portal](https://danieloconnor-ai.github.io/client-handover-portal/)

A facilities manager wants to know which areas can reopen. A supervisor needs to record the answer before leaving site. This fictional walkthrough shows both sides of the same update.

1. In **Supervisor**, mark Reception and East meeting room complete. Leave West stairwell outstanding and add a note.
2. **Publish client update** opens the Alder House client view. Check the areas, timestamp and note.
3. Switch to Wren Court to see its own empty state. Return to Supervisor to amend the report.

## What is demonstrated

The browser tour uses fictional records held in the current tab. Its account switcher lets a visitor explore both roles. Separately, the SQLite reference implementation demonstrates an access boundary with a trusted caller-provided principal, site-scoped queries, write permissions and append-only revisions. The static tour has no login, customer records or connection to a production service.

## Run and check

Run `python3 -m http.server 8000` from this directory and open localhost:8000. Run `python3 -m unittest -v` for the data-access tests. They check both directions of client isolation, refused writes and preserved revision history.

[Daniel on LinkedIn](https://www.linkedin.com/in/daniel-pristinecarpet/) · [Discuss a project with HELIX](https://helixlondon.co.uk/contact/)

In the SQLite reference, a supervisor editing a previously read report can pass `expected_revision` to `publish` (zero for a new day). A stale save raises `StaleRevision` and preserves the latest copy. Run `python3 -m unittest -v` to check the retry and site boundaries.

### When a room closes before the handover goes out

[Try the inspection-change demo](https://danieloconnor-ai.github.io/client-handover-portal/inspection.html). Check the operator’s draft, receive the later inspection and try to publish. Switch to the client view before and after fixing the wording.

This static exercise includes a local copy of the [reviewer’s reopening language rules](https://github.com/danieloconnor-ai/ai-handover-reviewer/blob/9a0dc688f762ee6e1fbf1a6e1a019b8242ac718f/docs/claim-language.js). The portal adds a closed-room rule and binds each check to the exact draft and inspection ID. Publication rechecks both. The demo runs in one browser tab with fictional data. Run `node --test inspection.test.mjs` for the publication regression.
