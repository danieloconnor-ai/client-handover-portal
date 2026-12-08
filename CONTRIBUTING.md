# Reviewing a change

Run python3 -m unittest -v and node --check app.mjs. Serve locally with python3 -m http.server 8000 --bind 127.0.0.1.

Open the tour with fictional data. Switch between staff and client views and inspect a handover. The SQLite checks exercise site scoping and revision history. Browser role selection is a demonstration; production authentication is outside the exhibit.

## Handover
Explain the user-visible change and any compatibility impact. Include the tested revision, commands, expected and actual result, and untested paths in the pull request. Use synthetic fixtures. Have a second reviewer reproduce the main outcome before marking independent review complete.
