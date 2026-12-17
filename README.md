# The end-of-day handover

[Try the published handover](https://juniper-handover.danieloconnor1778.workers.dev/)

## Automatic handovers

Open the published handover above. Choose a fictional job and start the automatic handover. This simulates an inspection record arriving. Open the client view on a phone or in another tab. Keep the supervisor tab open.

| Record | Client portal | Staff action |
|---|---|---|
| Work complete, inspection passed and floor dry | Reopening notice appears automatically | None |
| Missing signature or conflicting floor report | Keep the room closed pending checks | Duty supervisor verifies the room. Simulate the signed dry or wet result to publish automatically. |
| Second inspection confirms a wet floor after reopening | The closure replaces the earlier notice and asks for confirmation | Call if no confirmation arrives within 60 seconds of withdrawal. The prompt clears on acknowledgement. |

The example buttons simulate new records. The server chooses the wording and publishes it in the same database write as the decision. Only the operator can simulate a new record. The client link can acknowledge a correction. The one-minute timer is for the demo. This build has no live inspection feed, external messaging or automatic calls. Reopening conditions are fictional assumptions. Confirm actual operating rules with the service owner before using real records.

For local development use Node 24, Chrome and Wrangler. Run `npm ci`, then `node --test inspection.test.mjs store.test.mjs cloud/*.test.mjs`, `python3 -m unittest` and `node cloud/local-check.mjs`. From cloud/ initialise an empty local D1 database with `wrangler d1 execute juniper-demo --local --file schema.sql`, then run `wrangler dev --local`. Existing databases with correction receipts need upgrade-automation.sql once before switching Workers. The column is nullable so previous sessions retain manual behaviour.

## Manual comparison

Select **Compare with the manual walkthrough** for the original flow. Start a session on a laptop. Copy the client link to a phone and keep the operator tab open. Check the draft, simulate the second inspection, correct the room status and publish. The phone displays the published correction. Use fictional details only. Anyone with the client link can read that session. End the session to revoke future reads. Sessions expire after one hour. A previously loaded message may stay visible until the next refresh.

## When the client has already seen the first update

Check the initial draft unchanged and choose **Publish the reopening notice**. Open the client link on your phone or in a second tab and wait for the clearance. Simulate the second inspection. The phone withdraws permission on its next refresh, even while the operator is editing. Check and publish “The atrium is closed.” Tap the acknowledgement on the phone and check the operator log.

The duty supervisor owns follow-up. After 60 seconds from withdrawal without a receipt, the open desk prompts a call. This fictional timer is for demonstration only. No alerts are sent outside the portal. Anyone with the link can acknowledge R2. This records a tap, without verifying identity or comprehension. The log expires with the session. Keep the desk open, since reloading loses operator access. Offline devices may retain stale instructions.

Use Node 24, Chrome and npm ci. Run node --test cloud/correction.test.mjs and node cloud/local-check.mjs for SQLite and local browser coverage. The browser check advances the withdrawal timestamp to exercise escalation. For fresh databases use cloud/schema.sql. Existing original tables require cloud/upgrade.sql once before Worker rollout. Verify migration and both clients in staging before release. Allow old sessions to expire and reload both clients for the new flow.

The live version uses a Cloudflare Worker and D1. The GitHub Pages examples below run in one browser tab. To exercise the cloud version with Chrome installed, run `npm ci` then `node cloud/check.cjs https://juniper-handover.danieloconnor1778.workers.dev`. This creates fictional test sessions.

[Open the interactive client portal](https://danieloconnor-ai.github.io/client-handover-portal/)

A facilities manager wants to know which areas can reopen. A supervisor needs to record the answer before leaving site. This fictional walkthrough shows both sides of the same update.

1. In **Supervisor**, mark Reception and East meeting room complete. Leave West stairwell outstanding and add a note.
2. **Publish client update** opens the Alder House client view. Check the areas, timestamp and note.
3. Switch to Wren Court to see its own empty state. Return to Supervisor to amend the report.

## What is demonstrated

The browser tour uses fictional records held in the current tab. Its account switcher lets a visitor explore both roles. Separately, the SQLite reference implementation demonstrates an access boundary with a trusted caller-provided principal, site-scoped queries, write permissions and append-only revisions. The static tour has no login, customer records or connection to a production service.

## Run and check

Run `python3 -m http.server 8000` from this directory and open localhost:8000. Run `python3 -m unittest -v` for the data-access tests. They check both directions of client isolation, refused writes and preserved revision history.

[Daniel on LinkedIn](https://www.linkedin.com/in/danieloconnor-ai/) · [Discuss a project with HELIX](https://helixlondon.co.uk/contact/)

In the SQLite reference, a supervisor editing a previously read report can pass `expected_revision` to `publish` (zero for a new day). A stale save raises `StaleRevision` and preserves the latest copy. Run `python3 -m unittest -v` to check the retry and site boundaries.

### When a room closes before the handover goes out

[Try the inspection-change demo](https://danieloconnor-ai.github.io/client-handover-portal/inspection.html). Check the operator’s draft, receive the later inspection and try to publish. Switch to the client view before and after fixing the wording.

This static exercise includes a local copy of the [reviewer’s reopening language rules](https://github.com/danieloconnor-ai/ai-handover-reviewer/blob/9a0dc688f762ee6e1fbf1a6e1a019b8242ac718f/docs/claim-language.js). The portal adds a closed-room rule and binds each check to the exact draft and inspection ID. Publication rechecks both. The demo runs in one browser tab with fictional data. Run `node --test inspection.test.mjs` for the publication regression.

### Try the closure on a phone

[Check the Juniper House draft](https://danieloconnor-ai.github.io/client-handover-portal/inspection.html). Get the second inspection and try publishing the earlier draft. Check the empty client preview. Return to the operator, correct the room status, check it and publish. Only the checked correction should appear.

Daniel O’Connor maintains the browser walkthrough and a separate Node 24 SQLite example. Both import the same JavaScript closure reviewer. It accepts a single recognised atrium status and holds unfamiliar wording, extra promises and other rooms. Pages keeps each walkthrough in its own tab. The SQLite example takes a trusted principal, checks job membership and the latest inspection in the write statement, and permits one publication per inspection. It has no hosted API or login.

Run `node --test inspection.test.mjs store.test.mjs` and `node performance.mjs` with Node 24. For the touch test, install Chrome and run `npm ci`, serve this directory with `python3 -m http.server 18743 --bind 127.0.0.1` and run `node journey.cjs`. Pass a full inspection URL to test a deployed copy.

## Reproduce the visitor journey

[Choose one screen or two](https://danieloconnor-ai.github.io/client-handover-portal/live.html). On one screen, check the draft and change the inspection before publishing. The original wording must stay blocked. Use the suggested correction, check it again and publish. The client should see the closure.

Daniel O’Connor maintains the public demo. Plain browser JavaScript keeps the practice route independent of the hosted service. Use fictional records only. With Python 3.12, Node 24 and Chrome installed, run the following in this directory.

    npm ci --ignore-scripts
    python3 -m unittest -v
    node --test inspection.test.mjs store.test.mjs cloud/correction.test.mjs cloud/automation.test.mjs
    python3 -m http.server 18743 --bind 127.0.0.1

In another terminal run `node journey.cjs` in the same directory. It checks the practice flow at three widths. It does not publish to the live client service.
