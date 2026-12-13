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
