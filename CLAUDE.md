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
- Don't bump `knip` past 6.5x (or its `oxc-parser` past ~0.160.x) on Windows: newer oxc-parser crashes with "Array buffer allocation failed" during the CTO leftovers check. Pinned in frontend/package.json.
