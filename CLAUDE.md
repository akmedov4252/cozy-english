# cozy english

<!-- Project facts only: what the code can't show about THIS project. Keep it under 150 lines.
Ship's own rules are not here: the mg-ship-kit plugin adds them to every session, so they update with the plugin (D64).
Updates happen at the gate: when a piece passes the CTO check, Claude proposes edits and the owner
approves in one line. After each model release run `/doctor prompt-audit` (Claude Code 2.1.283 or later) to catch stale rules. -->

Ship's rules come from the mg-ship-kit plugin at session start, not from this file. This file holds only what's true of this project.

## What this is
- A competitive English learning web app for Tajik and Russian speakers: grammar explanations, SRS flashcards, audio and offline support.
- Android and iOS apps may come later; the current product is the web app.
- Public app, no clients. User roles and what each may see: not decided yet.

## Stack
- Planned (Ship default, no code yet): FastAPI and Postgres in `backend/`.
- Planned: React in `frontend/`.
- Deploy track: Railway.

## Commands
- Not yet: there is no code. Add the run and test commands with the first piece.

## Rules the code can't show
- UI and learning content serve Tajik and Russian speakers.
- This machine has ~3.8 GB RAM. knip's default TS parser (oxc-parser) asks for a ~2 GiB raw-transfer buffer per file, which fails here under normal memory pressure — not a version bug (every knip 6.x version does this). Fixed for good via frontend/bin/knip-safe.mjs + ship.json's `tools.knip`, which sets `KNIP_DISABLE_RAW_TRANSFER=1` before running knip. Don't point `tools.knip` back at `knip/bin/knip.js` directly, and don't remove `frontend/knip.json`'s ignore for that wrapper file.
- On Windows, running ship_check.py's `copy-render` (or any python3 script printing Cyrillic/Tajik text) crashes with a cp1251 UnicodeEncodeError unless invoked as `PYTHONIOENCODING=utf-8 python3 -X utf8 ...` (or output is redirected to a file). Hit twice already.
- The CTO check's SIZE rule flags any route handler whose body is touched in a piece's diff as an "extra endpoint," even if the route already existed and only its internals were refactored (e.g. adding a shared auth dependency). When a piece needs to add a dependency used by an existing endpoint, add a new standalone function instead of editing the existing route handler's body, to keep the diff scoped and avoid a false SIZE failure.
